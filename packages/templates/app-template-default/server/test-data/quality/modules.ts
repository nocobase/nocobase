import type { Application } from '@nocobase/app-server/application';
import type * as Knowledge from '@nocobase/app-plugin-knowledge/server';
import serverPlugins from '../../plugins.js';
import { dates, type Fixtures } from '../fixtures.js';

export async function optionalModules(
  data: Fixtures,
  app: Application,
  mail: boolean,
) {
  // Preinstalled plugins enter the deployment only when the application registers them.
  const knowledge = serverPlugins.plugins.find(
    (plugin) => plugin.packageName === '@nocobase/app-plugin-knowledge',
  );
  if (knowledge) {
    const { knowledgeAccessToken, knowledgeToken } = (await import(
      knowledge.packageName + '/server'
    )) as typeof Knowledge;
    if (app.container.has(knowledgeAccessToken))
      throw new Error(
        'Test knowledge spaces require an unbound access resolver',
      );
    app.container.instance(knowledgeAccessToken, {
      space: (ref) => (ref.scope === 'default' && !ref.scopeId ? ref : null),
      inherits: () => [],
      names: async () => new Map(),
      title: async () => 'Fixture library',
      forReader: ({ userId }) => ({
        access: async () => {
          const manage = userId === data.admin;
          const edit = manage || userId === 'quality-writer';
          return {
            read: edit || userId === 'quality-reader',
            propose: edit,
            edit,
            manage,
          };
        },
      }),
    });
    const subjects = data.identities.map(({ id, key }) => ({
      type: 'user',
      id,
      label: key,
    }));
    app.container.resolve(knowledgeToken).registerSubjectProvider({
      type: 'user',
      title: 'People',
      icon: 'user',
      search: async (q, { limit }) =>
        subjects.filter((s) => s.label.includes(q)).slice(0, limit),
      describe: async (ids) => subjects.filter((s) => ids.includes(s.id)),
      subjectsOf: async ({ kind, id }) => (kind === 'user' ? [id] : []),
    });
    const spaceId = 'quality-space',
      docId = 'quality-doc',
      generationId = 'quality-generation';
    const title = 'Protected handbook';
    Object.assign(data.values, {
      spaceId,
      docId,
      scope: 'default',
      generationId,
    });
    data.add(
      'kb_spaces',
      { id: spaceId, scope: 'default', scope_id: '', ...dates },
      { id: spaceId, scope: 'default', scopeId: '' },
    );
    data.add(
      'kb_docs',
      {
        id: docId,
        space_id: spaceId,
        slug: 'handbook',
        title,
        current_version: 1,
        content_hash: 'fixture',
        updated_by_kind: 'user',
        updated_by_id: data.admin,
        created_by_id: data.admin,
        access_mode: 'custom',
        acl_key: docId,
        ...dates,
      },
      { id: docId, spaceId, version: 1 },
    );
    data.add(
      'kb_doc_versions',
      {
        id: 'quality-version',
        doc_id: docId,
        version: 1,
        title,
        content: 'Local handbook',
        content_hash: 'fixture',
        author_kind: 'user',
        author_id: data.admin,
        created_at: dates.created_at,
      },
      { id: 'quality-version', docId, version: 1 },
    );
    for (const key of ['reader', 'writer']) {
      const userId = 'quality-' + key,
        level = key === 'reader' ? 'read' : 'edit';
      data.add(
        'kb_doc_access',
        {
          id: userId,
          doc_id: docId,
          space_id: spaceId,
          subject_type: 'user',
          subject_id: userId,
          level,
          created_at: dates.created_at,
        },
        { id: userId, docId, spaceId, userId, level },
      );
    }
    data.add(
      'kb_index_generations',
      {
        id: generationId,
        config_revision: 1,
        instance_key: 'fixture',
        type: 'sqlite-vec',
        contract_version: 1,
        config: '{}',
        config_hash: 'fixture',
        resource_hash: 'fixture',
        target: '{}',
        state: 'failed',
        scan_complete: 1,
        ...dates,
      },
      { id: generationId, state: 'failed' },
    );
    data.add(
      'kb_index_work',
      {
        id: 'quality-work',
        generation_id: generationId,
        doc_id: docId,
        wanted_revision: 1,
        state: 'failed',
        error_reason: 'fixture',
        ...dates,
      },
      { id: 'quality-work', generationId, docId },
    );
    data.protected.push({
      entity: 'kb_docs',
      id: docId,
      markers: [title],
      read: ['admin', 'reader', 'writer'],
      write: ['admin', 'writer'],
      readBack: '/api/knowledge/docs/' + docId,
      boundary: 'container',
    });
  } else
    data.missing.docId =
      'Register Knowledge to seed its space, permissions and index work.';
  data.missing.embedding =
    'Configure an embedding service and index backend to rebuild.';
  if (mail) {
    const accountId = '00000000-0000-4000-8000-000000000142',
      userId = 'quality-writer',
      address = 'mailbox@example.test';
    data.values.accountId = accountId;
    data.add(
      'mail_accounts',
      {
        id: accountId,
        user_id: userId,
        provider_type: 'imap-smtp',
        provider_name: 'fixture',
        address,
        credential_reference: 'unconfigured',
        scopes: '[]',
        status: 'suspended',
        ...dates,
      },
      { id: accountId, userId },
    );
    const id = '00000000-0000-4000-8000-000000000143';
    data.values.submissionId = id;
    data.add(
      'mail_submissions',
      {
        id,
        account_id: accountId,
        idempotency_key: id,
        request_fingerprint: id,
        status: 'accepted',
        provider_message_id: 'fixture-message',
        requested_by: userId,
        // Mail prunes old submissions. Anchor retention to this installation.
        created_at: data.initializedAt,
        updated_at: data.initializedAt,
      },
      { id, accountId, userId },
    );
    data.protected.push({
      entity: 'mail_accounts',
      id: accountId,
      markers: [address],
      read: ['writer'],
      write: ['writer'],
      readBack: '/api/me/mail/accounts',
      boundary: 'personal',
    });
  } else data.missing.accountId = 'Register Mail and its mailConfig section.';
  data.missing.smtp =
    'Live delivery needs a configured provider and an authorized mailbox.';
  if (
    serverPlugins.plugins.some(
      (plugin) => plugin.packageName === '@nocobase/app-plugin-approvals',
    )
  ) {
    const id = 1425,
      key = 'quality-request-1425',
      applicantId = data.admin;
    data.values.documentId = id;
    data.protected.push({
      entity: 'approval_flow_documents',
      id,
      markers: [key],
      read: ['admin'],
      write: ['admin'],
      readBack: '/api/approvalFlows/documents/' + id,
      boundary: 'personal',
    });
    data.add('approval_flows', { id, key, ...dates }, { id, key });
    data.add(
      'approval_flow_documents',
      {
        id,
        approval_key: key,
        applicant_id: applicantId,
        status: 'draft',
        lifecycle: 'approvalFlows:document:v1',
        title: 'Fixture request',
        data: '{}',
        ...dates,
      },
      { id, key, applicantId },
    );
  } else data.missing.documentId = 'Register Approvals to seed the draft.';
}
