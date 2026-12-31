import { authorizationToken } from '@nocobase/app-plugin-authorization/server';
import { createAppTest } from '@nocobase/app-testing/server';
import { ONLINE_AGENT_CREDENTIAL } from '@nocobase/app-plugin-agents/server/tokens';
import { createClaimedRun } from '../../app-plugin-agents/tests/helpers/claimed-run.js';
import { expect, vi } from 'vitest';
import { createStandaloneServer } from './fixtures/indexing-app/server/standalone.js';
import { knowledgeAgentFixture } from './helpers/online-agent.js';

const test = createAppTest({
  scope: 'test',
  createServer: createStandaloneServer,
  config: {
    agents: { cli: { enabled: true } },
  },
});

test('ticket redemption stays ahead of the production session guard and passes only its bearer credential', async ({
  app,
  fetch,
  request,
}) => {
  const f = await knowledgeAgentFixture(app, fetch);
  const session = vi
    .spyOn(f.auth, 'getSession')
    .mockRejectedValue(
      new Error('Ticket redemption must not read session authentication.'),
    );
  const check = vi.spyOn(f.knowledge.proposals, 'checkTicket');
  const redeem = vi.spyOn(f.knowledge.proposals, 'redeem');
  const response = await request('/knowledge/tickets/missing-ticket/redeem', {
    method: 'POST',
    headers: {
      authorization: 'Bearer fixture-ticket',
      'content-type': 'application/octet-stream',
    },
    body: 'fixture bytes',
  });
  expect(response.status).toBe(401);
  expect(JSON.stringify(await response.json())).toContain('INVALID_TICKET');
  expect(session).not.toHaveBeenCalled();
  expect(check).toHaveBeenCalledWith('missing-ticket', 'fixture-ticket');
  expect(redeem).not.toHaveBeenCalled();
});
test('production required/guard admits only native execution reads and preserves personal ACL', async ({
  app,
  fetch,
  request,
}) => {
  const f = await knowledgeAgentFixture(app, fetch);
  expect((await request('/knowledge/search?q=Release')).status).toBe(401);
  expect(
    (
      await request(`/knowledge/docs/${f.hidden.id}`, {
        headers: { cookie: f.cookie },
      })
    ).status,
  ).toBe(404);
  expect(
    (
      await request(`/knowledge/docs/${f.documents[0]!.id}`, {
        headers: { cookie: f.cookie },
      })
    ).status,
  ).toBe(200);
  const session = f.context.credentials;
  if (!session) throw new Error('Missing fixture session');
  const getSession = vi.spyOn(f.auth, 'getSession');
  const reader = vi.spyOn(f.knowledge.docs, 'searchAll');
  const document = await app.container
    .resolve((await import('@nocobase/app-server/router')).apiDocsToken)
    .getDocument();
  const operations = Object.values(document.paths ?? {}).flatMap((path) =>
    Object.values(path ?? {}).filter(
      (value) => value && typeof value === 'object' && 'operationId' in value,
    ),
  );
  expect(
    operations
      .filter(
        (operation) =>
          'security' in operation &&
          JSON.stringify(operation.security).includes('runToken'),
      )
      .filter((operation) =>
        String(operation.operationId).startsWith('knowledge'),
      )
      .map((operation) => operation.operationId)
      .sort(),
  ).toEqual([
    // Two reads for any online agent, and what an agent may be ticked for: editing, managing and the index settings.
    'knowledgeAcceptProposal',
    'knowledgeArchiveDoc',
    'knowledgeCreateDoc',
    'knowledgeGetDoc',
    'knowledgeGetDocPermissions',
    'knowledgeGetIndexingSettings',
    'knowledgeGetIndexingStatus',
    'knowledgeListEmbeddingModels',
    'knowledgeListIndexingInstances',
    'knowledgeListSubjects',
    'knowledgeMoveDoc',
    'knowledgeRebuildIndexing',
    'knowledgeReindexDoc',
    'knowledgeRejectProposal',
    'knowledgeReparseDoc',
    'knowledgeReplaceDocFile',
    'knowledgeReplaceDocPermissions',
    'knowledgeReplaceIndexingSettings',
    'knowledgeRestoreDoc',
    'knowledgeRetryIndexing',
    'knowledgeSearchDocs',
    'knowledgeUpdateChunking',
    'knowledgeUpdateDoc',
    'knowledgeUploadDoc',
    'knowledgeVerifyDoc',
  ]);
  expect(
    document.paths?.['/api/knowledge/search']?.get?.['x-cli'],
  ).toMatchObject({ command: 'kb search', identities: ['person'] });
  for (const operation of [
    document.paths?.['/api/knowledge/search']?.get,
    document.paths?.['/api/knowledge/docs/{docId}']?.get,
  ]) {
    expect(operation?.security).toEqual([
      { cookieAuth: [] },
      { apiKeyAuth: [] },
      { runToken: [] },
    ]);
    expect(operation?.['x-cli']).not.toHaveProperty('action');
    expect(operation?.['x-cli']).toMatchObject({ identities: ['person'] });
  }
  const native = {
    ...session,
    credential: {
      type: ONLINE_AGENT_CREDENTIAL,
      scheme: 'runToken',
      id: 'execution-fixture',
      userId: f.user.id,
    },
  };
  try {
    getSession.mockResolvedValue(native);
    const response = await request(
      '/knowledge/search?q=Release&userId=admin&actor=admin',
    );
    expect(response.status).toBe(200);
    expect(reader).toHaveBeenLastCalledWith(
      {
        userId: f.user.id,
        actor: { kind: 'online-agent', id: 'execution-fixture' },
      },
      'Release',
      expect.any(Object),
    );
    for (const [method, path] of [
      ['GET', '/knowledge/spaces?scope=project&scopeId=one'],
      ['POST', '/knowledge/docs'],
      ['PATCH', `/knowledge/docs/${f.documents[0]!.id}`],
      ['POST', `/knowledge/docs/${f.documents[0]!.id}/archive`],
      ...['permissions', 'index', 'file', 'versions', 'access'].map(
        (suffix) => ['GET', `/knowledge/docs/${f.documents[0]!.id}/${suffix}`],
      ),
      ['POST', `/knowledge/docs/${f.documents[0]!.id}/reindex`],
      ['GET', '/knowledge/indexingSettings'],
      ['GET', '/knowledge/proposals?scope=project&scopeId=one'],
    ])
      expect(
        (
          await request(path!, {
            method,
            headers: { 'content-type': 'application/json' },
          })
        ).status,
        `${method} ${path}`,
      ).toBe(403);
    // Only declared endpoints register authentication middleware. Unsupported methods have no route.
    expect(
      (
        await request(`/knowledge/docs/${f.documents[0]!.id}`, {
          method: 'DELETE',
        })
      ).status,
    ).toBe(404);
    for (const type of ['run', 'other-issued']) {
      getSession.mockResolvedValue({
        ...native,
        credential: { ...native.credential, type },
      });
      expect((await request('/knowledge/search?q=Release')).status).toBe(403);
      expect(
        (await request(`/knowledge/docs/${f.documents[0]!.id}`)).status,
      ).toBe(403);
    }
    getSession.mockResolvedValue({
      ...session,
      user: { ...session.user, kind: 'service' },
    });
    expect((await request('/knowledge/search?q=Release')).status).toBe(403);
    getSession.mockResolvedValue(session);
    const stop = f.auth.addScopedCredentialCheck(() => true);
    try {
      expect((await request('/knowledge/search?q=Release')).status).toBe(403);
    } finally {
      stop();
    }
    expect((await request('/knowledge/search?q=Release')).status).toBe(200);
  } finally {
    getSession.mockRestore();
  }
});

test('a genuinely claimed fgr Run authenticates but cannot discover or read Knowledge', async ({
  app,
  fetch,
  request,
}) => {
  const f = await knowledgeAgentFixture(app, fetch);
  const { payload } = await createClaimedRun(f.agents, f.user.id);
  const token = payload.cli.credential.content.token;
  if (typeof token !== 'string') throw new Error('Missing fixture Run token.');
  expect(token.startsWith('fgr_')).toBe(true);
  const headers = { 'x-nocobase-run-token': token };
  const session = await f.auth.getSession(new Headers(headers));
  expect(session).toMatchObject({
    user: { id: f.user.id },
    credential: { type: 'run', scheme: 'runToken' },
  });
  const manifest = await request('/cli/manifest', { headers });
  expect(manifest.status).toBe(200);
  const data = (await manifest.json()).data;
  expect(data.identity.kind).toBe('run');
  expect(
    data.commands.some((command: { id: string }) =>
      command.id.startsWith('kb:'),
    ),
  ).toBe(false);
  for (const path of [
    '/knowledge/search?q=Release',
    `/knowledge/docs/${f.documents[0]!.id}`,
  ]) {
    expect((await request(path, { headers })).status).toBe(403);
  }
  const sets = app.container.resolve(authorizationToken).permissionSets;
  await sets.create({
    key: 'knowledge-cli-user',
    grants: [
      {
        resource: { type: 'resource', id: 'agents.cli' },
        actions: [{ action: 'use' }],
      },
    ],
  });
  await sets.assign({
    permissionSet: 'knowledge-cli-user',
    subject: { type: 'user', id: f.user.id },
  });
  const person = await request('/cli/manifest', {
    headers: { cookie: f.cookie },
  });
  expect(person.status).toBe(200);
  expect(
    (await person.json()).data.commands.map(
      (command: { id: string }) => command.id,
    ),
  ).toEqual(expect.arrayContaining(['kb:search', 'kb:read']));
});

test('application-admitted runs retain the executing reader permissions and hidden-document boundary', async ({
  app,
  fetch,
  request,
}) => {
  const f = await knowledgeAgentFixture(app, fetch);
  const { payload } = await createClaimedRun(f.agents, f.user.id);
  const token = payload.cli.credential.content.token;
  if (typeof token !== 'string') throw new Error('Missing fixture Run token.');
  const headers = { 'x-nocobase-run-token': token };
  const stop = f.auth.addCredentialRoutePolicy((_context, credential) =>
    credential.type === 'run' ? true : undefined,
  );
  try {
    const visible = `/knowledge/docs/${f.documents[0]!.id}`;
    expect((await request(visible, { headers })).status).toBe(200);
    expect(
      (await request(`/knowledge/docs/${f.hidden.id}`, { headers })).status,
    ).toBe(404);
    const denied = await request(visible, {
      method: 'PATCH',
      headers: { ...headers, 'content-type': 'application/json' },
      body: JSON.stringify({
        expectedVersion: 1,
        content: 'Unauthorized change',
      }),
    });
    expect(denied.status).toBe(403);
    expect(
      (await f.knowledge.docs.get({ userId: f.user.id }, f.documents[0]!.id))
        .content,
    ).toBe('Release procedure for one.');
  } finally {
    stop();
  }
  expect(
    (await request(`/knowledge/docs/${f.documents[0]!.id}`, { headers }))
      .status,
  ).toBe(403);
});

test('a run whose agent was ticked for editing or managing does so where its person may', async ({
  app,
  fetch,
  request,
}) => {
  const f = await knowledgeAgentFixture(app, fetch);
  const sets = app.container.resolve(authorizationToken).permissionSets;
  await sets.create({
    key: 'editors',
    grants: [
      {
        resource: { type: 'resource', id: 'kb.knowledge' },
        actions: [{ action: 'edit.all' }, { action: 'manage.all' }],
      },
    ],
  });
  await sets.assign({
    subject: { type: 'user', id: f.user.id },
    permissionSet: 'editors',
  });
  f.managed.add('one');
  const [mine, other] = f.documents;
  const headersOf = async (actions: string[]) => {
    const { payload } = await createClaimedRun(f.agents, f.user.id, actions);
    return {
      'x-nocobase-run-token': String(payload.cli.credential.content.token),
      'content-type': 'application/json',
    };
  };
  const update = (id: string, headers: Record<string, string>) =>
    request(`/knowledge/docs/${id}`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({ expectedVersion: 1, content: 'By the agent.' }),
    });
  const permissions = (id: string, headers: Record<string, string>) =>
    request(`/knowledge/docs/${id}/permissions`, { headers });

  const none = await headersOf([]);
  expect((await update(mine!.id, none)).status).toBe(403);

  const editor = await headersOf(['kb.knowledge/edit.all']);
  expect((await update(mine!.id, editor)).status).toBe(200);
  // The person may not edit this one, so neither may the agent.
  expect((await update(other!.id, editor)).status).toBe(403);
  expect((await permissions(mine!.id, editor)).status).toBe(403);

  const manager = await headersOf(['kb.knowledge/manage.all']);
  expect((await permissions(mine!.id, manager)).status).toBe(200);
  expect((await permissions(other!.id, manager)).status).toBe(403);

  // Following the person's business permissions is not being given editing.
  const list = vi
    .spyOn(f.agents.gate, 'allowed')
    .mockResolvedValue(new Set(['kb.knowledge/edit.all']));
  const session = await f.auth.getSession(new Headers(editor));
  const credential = session!.credential!;
  const data = credential.data as { agent: { actionScope?: string } };
  const getSession = vi.spyOn(f.auth, 'getSession').mockResolvedValue({
    ...session!,
    credential: {
      ...credential,
      data: {
        ...data,
        agent: { ...data.agent, actionScope: 'caller_business' },
      },
    },
  });
  try {
    expect((await update(mine!.id, editor)).status).toBe(403);
  } finally {
    getSession.mockRestore();
    list.mockRestore();
  }
});
