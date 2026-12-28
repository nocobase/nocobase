import { createHash } from 'node:crypto';
import { dates, type Fixtures } from '../fixtures.js';

function keys(data: Fixtures, n: number) {
  const identityId = 'perf-service-' + n;
  const keyId = 'perf-personal-' + n;
  const systemId = 'perf-system-' + n;
  const name = 'Fixture service ' + n;
  data.add(
    'user',
    {
      id: identityId,
      name,
      email: identityId + '@example.test',
      kind: 'service',
      ...dates,
    },
    { id: identityId, kind: 'service' },
  );
  const key = 'system-key-' + identityId;
  data.add(
    'authorization_permission_sets',
    {
      id: key,
      key,
      title: JSON.stringify(name),
      grants: JSON.stringify('[]'),
      revision: 'initial',
      ...dates,
    },
    { id: key, key },
  );
  const assignment = 'user:' + identityId + ':' + key;
  data.add(
    'authorization_permission_set_assignments',
    {
      id: assignment,
      subject_type: 'user',
      subject_id: identityId,
      permission_set_key: key,
      ...dates,
    },
    { id: assignment, userId: identityId, key },
  );
  // No usable credentials, even if a key is enabled from its detail page.
  for (const [id, referenceId] of [
    [keyId, data.admin],
    [systemId, identityId],
  ] as const)
    data.add(
      'apikey',
      {
        id,
        name: id,
        key: 'invalid:' + id,
        enabled: 0,
        reference_id: referenceId,
        ...dates,
      },
      { id, referenceId },
    );
  data.add(
    'api_key_system_keys',
    {
      identity_id: identityId,
      key_id: systemId,
      owner_id: data.admin,
      created_by_id: data.admin,
      ...dates,
    },
    { id: identityId, keyId: systemId, ownerId: data.admin },
  );
  if (n === 1) Object.assign(data.values, { keyId, identityId });
}

function skill(data: Fixtures, n: number) {
  const id = 'perf-skill-' + n;
  const description = 'Local example ' + n;
  const content =
    '---\nname: ' +
    id +
    '\ndescription: ' +
    description +
    '\n---\nSummarize the current page.\n';
  data.add(
    'ag_skills',
    {
      id,
      slug: id,
      name: id,
      description,
      created_by_id: data.admin,
      ...dates,
    },
    { id, version: 1 },
  );
  data.add(
    'ag_skill_versions',
    {
      id,
      skill_id: id,
      version: 1,
      name: id,
      description,
      content,
      manifest: '[]',
      content_hash: createHash('sha256')
        .update(JSON.stringify([content, []]))
        .digest('hex'),
      created_by_id: data.admin,
      created_at: dates.created_at,
    },
    { id, skillId: id, version: 1 },
  );
  if (n === 1) data.values.skillId = id;
}

export function pageData(data: Fixtures) {
  // Both the role and default access edit routes use :key.
  const key = data.values.key;
  data.add(
    'authorization_default_access_rules',
    {
      id: key,
      key,
      resource_type: 'resource',
      resource_id: 'users',
      actions: JSON.stringify(
        JSON.stringify([
          {
            action: 'view',
            scopeKey: 'user',
            selection: { type: 'records', ids: [data.values.userId] },
          },
        ]),
      ),
      ...dates,
    },
    { id: key, key, userId: data.values.userId },
  );
  const modelService = 'perf-local';
  const model = 'example';
  data.add(
    'ag_model_services',
    {
      name: modelService,
      title: 'Offline example',
      provider: 'openai',
      enabled: 0,
      models: JSON.stringify([{ value: model, label: model, kind: 'chat' }]),
      ...dates,
    },
    { id: modelService },
  );
  for (let n = 1; n <= 20; n++) {
    keys(data, n);
    const id = 'perf-agent-' + n;
    data.add(
      'ag_agents',
      {
        id,
        name: 'Agent ' + n,
        type: 'online',
        source: 'system',
        owner_user_id: data.admin,
        model_entries: JSON.stringify([{ modelService, model }]),
        ...dates,
      },
      { id, modelService, ownerUserId: data.admin },
    );
    if (n === 1) data.values.agentId = id;
  }
  for (let n = 1; n <= 30; n++) skill(data, n);
  for (let n = 1; n <= 50; n++) {
    const id = 'perf-chat-' + n,
      agentId = 'perf-agent-' + (((n - 1) % 20) + 1);
    data.add(
      'ag_conversations',
      {
        id,
        user_id: data.admin,
        agent_id: agentId,
        mode: 'online',
        title: 'Conversation ' + n,
        title_source: 'user',
        category: 'chat',
        source: 'panel',
        last_message_at: dates.created_at,
        ...dates,
      },
      { id, agentId, userId: data.admin },
    );
    if (n === 1) data.values.conversationId = id;
  }
}
