import { pageData } from '../pages.js';
import { hashPassword } from 'better-auth/crypto';
import type { Application } from '@nocobase/app-server/application';
import serverPlugins from '../../plugins.js';
import { dates, type Fixtures } from '../fixtures.js';
import { department, assign, jobTitle } from '../departments.js';
import { inbox } from '../inbox.js';
import { optionalModules } from './modules.js';

export async function quality(
  data: Fixtures,
  password: string,
  app: Application,
) {
  Object.assign(data.missing, {
    '/settings/default-access/:key/edit':
      'Create a default access rule and use its key instead of the role key.',
  });
  const mail = serverPlugins.plugins.some(
    (plugin) => plugin.packageName === '@nocobase/app-plugin-mail',
  );
  const id = 'quality-record';
  const name = 'Protected directory example';
  const departmentId = department(data, 1);
  Object.assign(data.values, { userId: id, departmentId });
  data.add(
    'user',
    {
      id,
      name,
      email: 'record@example.test',
      kind: 'person',
      username: 'qrecord',
      department_id: departmentId,
      ...dates,
    },
    { id, departmentId },
  );
  assign(data, id, departmentId, jobTitle(data, 1));
  data.protected.push({
    entity: 'user',
    id,
    markers: [name],
    read: ['admin', 'reader', 'writer'],
    write: ['admin', 'writer'],
    readBack: '/api/users/' + id,
    boundary: 'record-action',
  });
  for (const key of ['reader', 'writer', 'outsider']) {
    const userId = 'quality-' + key;
    const email = key + '@example.test';
    const user = {
      id: userId,
      name: 'Fixture ' + key,
      kind: 'person',
      email,
      username: 'q' + key,
      department_id: null,
      ...dates,
    };
    data.add('user', user, { id: userId });
    data.add('account', {
      id: userId,
      account_id: userId,
      user_id: userId,
      provider_id: 'credential',
      password: await hashPassword(password),
      ...dates,
    });
    const actions =
      key === 'outsider' ? [] : key === 'reader' ? ['view'] : ['view', 'edit'];
    if (actions.length) {
      const grants = [
        ...(key === 'writer' && mail
          ? [
              {
                resource: { type: 'resource', id: 'mail.workspace' },
                actions: [{ action: 'use' }],
              },
            ]
          : []),
        {
          resource: { type: 'resource', id: 'users' },
          actions: actions.map((action) => ({
            action,
            policy: {
              type: 'composite',
              scopes: { user: { type: 'records', ids: [id] } },
            },
          })),
        },
      ];
      data.add('authorization_permission_sets', {
        id: userId,
        key: userId,
        grants: JSON.stringify(JSON.stringify(grants)),
        revision: 'initial',
        ...dates,
      });
      data.add('authorization_permission_set_assignments', {
        id: 'user:' + userId + ':' + userId,
        subject_type: 'user',
        subject_id: userId,
        permission_set_key: userId,
        ...dates,
      });
    }
    data.identities.push({
      key,
      id: userId,
      signIn: { email },
      grants: [
        ...actions.map((action) => 'users/' + action + '.related'),
        ...(key === 'writer' && mail ? ['mail.workspace/use'] : []),
      ],
      purpose:
        key === 'outsider' ? 'No directory access' : 'Scoped directory ' + key,
    });
  }
  const message = inbox(data, 'quality-reader', 1);
  data.values.messageId = message.id;
  data.protected.push({
    entity: 'notification_in_app_items',
    id: message.id,
    markers: [message.title],
    read: ['reader'],
    write: ['reader'],
    readBack: '/api/notificationInApp/messages',
    boundary: 'personal',
  });
  pageData(data, 'quality');
  Object.assign(data.values, {
    connection: 'main',
    collection: 'user',
    business: 'users',
    group: 'users',
    subjectId: data.admin,
    scopeId: data.admin,
    kindId: 'users.invitation',
    logId: 'notice-1',
    deliveryId: 'delivery-1',
  });
  data.assets();
  await optionalModules(data, app, mail);
  const v = data.values;
  for (const [entity, recordId, readBack] of [
    ['apikey', v.keyId, '/api/apiKeys/' + v.keyId],
    ['api_key_system_keys', v.identityId, '/api/systemApiKeys/' + v.identityId],
    [
      'ag_conversations',
      v.conversationId,
      '/api/agents/conversations/' + v.conversationId,
    ],
    [
      'ag_chat_attachments',
      v.attachmentId,
      '/api/agents/chatAttachments/' + v.attachmentId + '/content',
    ],
    [
      'approval_flow_attachments',
      v.fileId,
      '/api/approvalFlows/documents/' + v.documentId + '/files/' + v.fileId,
    ],
  ] as const) {
    if (recordId)
      data.protected.push({
        entity,
        id: recordId,
        markers: [String(recordId)],
        read: ['admin'],
        write: ['admin'],
        readBack,
        boundary: 'personal',
      });
  }
}
