import { createHash } from 'node:crypto';
import { dates, type Fixtures } from './fixtures.js';

function keys(data: Fixtures, n: number, mode: string) {
  const identityId = mode + '-service-' + n;
  const keyId = mode + '-personal-' + n;
  const systemId = mode + '-system-' + n;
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
  const systemName = mode === 'quality' ? 'Protected system API key' : systemId;
  const personalName =
    mode === 'quality' ? 'Protected personal API key' : keyId;
  if (mode === 'quality') {
    data.protectPersonal(
      'apikey',
      keyId,
      personalName,
      '/api/apiKeys/' + keyId,
    );
    data.protectPersonal(
      'api_key_system_keys',
      identityId,
      systemName,
      '/api/systemApiKeys/' + identityId,
    );
  }
  // No usable credentials, even if a key is enabled from its detail page.
  for (const [id, referenceId] of [
    [keyId, data.admin],
    [systemId, identityId],
  ] as const)
    data.add(
      'apikey',
      {
        id,
        name: id === keyId ? personalName : systemName,
        key: 'invalid:' + id,
        enabled: 0,
        permissions:
          id === systemId ? JSON.stringify({ $v: '2', grants: [] }) : null,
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

function skill(data: Fixtures, n: number, mode: string) {
  const id = mode + '-skill-' + n;
  const description = 'Local example ' + n;
  const content =
    '---\nname: ' +
    id +
    '\ndescription: ' +
    description +
    '\n---\nSummarize the current page.\n';
  const manifest = mode === 'quality' ? [data.skillFile()] : [];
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
      manifest: JSON.stringify(manifest),
      content_hash: createHash('sha256')
        .update(
          JSON.stringify([
            content,
            manifest.map((f) => [f.path, f.blobHash, f.executable]),
          ]),
        )
        .digest('hex'),
      created_by_id: data.admin,
      created_at: dates.created_at,
    },
    { id, skillId: id, version: 1 },
  );
  if (n === 1) data.values.skillId = id;
}

export function pageData(data: Fixtures, mode: 'quality' | 'perf') {
  const perf = mode === 'perf';
  // Both the role and default access edit routes use :key.
  const key = data.values.key;
  if (perf)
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
  const modelService = mode + '-local';
  const model = 'example';
  data.values.modelService = modelService;
  data.values.version = 1;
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
  for (let n = 1; n <= (perf ? 20 : 1); n++) keys(data, n, mode);
  // Settings lists service agents and omits system agents. Keep all original system IDs.
  const serviceNumber = perf ? 21 : 1;
  for (let n = 1; n <= serviceNumber; n++) {
    const service = n === serviceNumber;
    const id = mode + '-agent-' + n;
    data.add(
      'ag_agents',
      {
        id,
        name: 'Agent ' + n,
        type: 'online',
        source: service ? 'service' : 'system',
        model: service ? model : null,
        owner_user_id: data.admin,
        model_entries: JSON.stringify([{ modelService, model }]),
        ...dates,
      },
      { id, modelService, ownerUserId: data.admin },
    );
    if (service) data.values.chatAgentId = id;
    if (n === 1) data.values.agentId = id;
  }
  for (let n = 1; n <= (perf ? 30 : 1); n++) skill(data, n, mode);
  for (let n = 1; n <= (perf ? 50 : 1); n++) {
    const id = mode + '-chat-' + n,
      agentId = mode + '-agent-' + (((n - 1) % 20) + 1);
    const title = 'Conversation ' + n;
    if (!perf)
      data.protectPersonal(
        'ag_conversations',
        id,
        title,
        '/api/agents/conversations/' + id,
      );
    data.add(
      'ag_conversations',
      {
        id,
        user_id: data.admin,
        agent_id: agentId,
        mode: 'online',
        model_service: modelService,
        model,
        last_seq: 1,
        metadata: JSON.stringify({
          onlineAgent: {
            version: 1,
            kind: 'realtime',
            config: { agentId: 'online', modelService, model },
          },
        }),
        title,
        title_source: 'user',
        category: 'chat',
        source: 'panel',
        last_message_at: dates.created_at,
        ...dates,
      },
      { id, agentId, userId: data.admin },
    );
    const messageId = id + '-welcome',
      content = 'Fixture conversation ' + n;
    data.add(
      'ag_conversation_messages',
      {
        id: messageId,
        conversation_id: id,
        seq: 1,
        role: 'assistant',
        content: JSON.stringify({
          type: 'text',
          content,
          original: {
            id: messageId,
            role: 'assistant',
            parts: [{ type: 'text', text: content }],
            metadata: {
              conversationId: id,
              createdAt: dates.created_at + 'Z',
              seq: 1,
              revision: 1,
            },
          },
        }),
        search_text: content,
        ...dates,
      },
      { id: messageId, conversationId: id },
    );
    if (n === 1) data.values.conversationId = id;
  }
}
