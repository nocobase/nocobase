import serverPlugins from '../../plugins.js';
import { approvalDraft } from '../approvals.js';
import { pageData } from '../pages.js';
import { dates, type Fixtures } from '../fixtures.js';

import { department, assign, jobTitle } from '../departments.js';
import { inbox } from '../inbox.js';
export function performanceData(data: Fixtures) {
  let seed = 1367;
  const departments = Array.from({ length: 100 }, (_, index) =>
    department(data, index + 1),
  );
  for (let n = 1; n <= 10000; n++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const departmentId = departments[seed % departments.length];
    const id = 'perf-' + n;
    data.add(
      'user',
      {
        id,
        name: 'Directory member ' + n,
        email: id + '@example.test',
        username: 'perf' + n,
        department_id: departmentId,
        ...dates,
      },
      { id, departmentId },
    );
    data.add(
      'authorization_permission_set_assignments',
      {
        id: 'user:' + id + ':member',
        subject_type: 'user',
        subject_id: id,
        permission_set_key: 'member',
        ...dates,
      },
      { id: 'user:' + id + ':member', userId: id, key: 'member' },
    );
    assign(data, id, departmentId, n <= 30 ? jobTitle(data, n) : undefined);
    if (n === 1) Object.assign(data.values, { userId: id, departmentId });
  }
  pageData(data, 'perf');
  runs(data);
  rules(data);
  if (
    serverPlugins.plugins.some(
      (p) => p.packageName === '@nocobase/app-plugin-mail',
    )
  )
    mail(data);
  else data.missing.accountId = 'Register Mail to seed messages.';
  approvalDraft(data, 'perf');
  for (let n = 1; n <= 50000; n++) inbox(data, data.admin, n);
}

function runs(data: Fixtures) {
  const at = data.initializedAt;
  for (let n = 0; n < 5000; n++) {
    const id = 'perf-run-' + (n + 1),
      agentId = 'perf-agent-' + ((n % 20) + 1),
      conversationId = 'perf-chat-' + ((n % 50) + 1);
    const model = {
      tool: 'online',
      model_service: 'perf-local',
      model: 'example',
    };
    data.add(
      'ag_runs',
      {
        id,
        agent_id: agentId,
        agent_type: 'online',
        ...model,
        status: 'completed',
        attempt: 1,
        subject_kind: 'conversation',
        subject_id: conversationId,
        thread_scope: 'default',
        actor_user_id: data.admin,
        owner_user_id: data.admin,
        started_at: at,
        finished_at: at,
        created_at: at,
        updated_at: at,
      },
      { id, agentId, conversationId },
    );
    for (let i = 1; i <= 2; i++)
      data.add(
        'ag_run_usage',
        {
          id: id + '-' + i,
          run_id: id,
          ...model,
          input_tokens: 100 + (n % 100),
          output_tokens: 25,
          created_at: at,
          day: at.slice(0, 10),
        },
        { id: id + '-' + i, runId: id },
      );
  }
}
function rules(data: Fixtures) {
  for (const kind of ['restriction', 'sharing']) {
    for (let n = 1; n <= 20; n++) {
      const key = 'perf-' + kind + '-' + n,
        userId = 'perf-' + n;
      if (n === 1) data.values[kind + 'RuleKey'] = key;
      data.add(
        'authorization_' + kind + '_rules',
        {
          id: key,
          key,
          title: JSON.stringify('Fixture ' + kind + ' ' + n),
          resource_type: 'resource',
          resource_id: 'users',
          actions: JSON.stringify(
            JSON.stringify([
              {
                action: 'view',
                scopeKey: 'user',
                selection: { type: 'records', ids: [userId] },
              },
            ]),
          ),
          ...dates,
        },
        { id: key, key, userId },
      );
      data.add(
        'authorization_' + kind + '_rule_assignments',
        {
          id: key,
          [kind + '_rule_id']: key,
          subject_type: 'user',
          subject_id: userId,
          created_at: dates.created_at,
        },
        { id: key, userId },
      );
    }
  }
}
function mail(data: Fixtures) {
  const accountId = '00000000-0000-4000-8000-000000001367',
    address = 'perf@example.test';
  data.values.accountId = accountId;
  data.add(
    'mail_accounts',
    {
      id: accountId,
      user_id: data.admin,
      provider_type: 'imap-smtp',
      provider_name: 'fixture',
      address,
      credential_reference: 'unconfigured',
      scopes: '[]',
      status: 'reauthorizationRequired',
      ...dates,
    },
    { id: accountId, userId: data.admin },
  );
  const folderId = '00000000-0000-4000-8000-000000001368';
  data.add(
    'mail_folders',
    {
      id: folderId,
      account_id: accountId,
      provider_folder_id: 'INBOX',
      type: 'inbox',
      kind: 'folder',
      name: 'Inbox',
      unread_count: 5000,
    },
    { id: folderId, accountId },
  );
  for (let n = 1; n <= 5000; n++) {
    const id = '10000000-0000-4000-8000-' + String(n).padStart(12, '0');
    data.add(
      'mail_messages',
      {
        id,
        account_id: accountId,
        provider_message_id: 'fixture-' + n,
        sender: JSON.stringify({ address: 'sender@example.test' }),
        recipients: JSON.stringify({ to: [{ address }], cc: [], bcc: [] }),
        reply_to: '[]',
        references: '[]',
        subject: 'Fixture message ' + n,
        text: 'Example inbox message ' + n,
        sort_at: dates.created_at,
        received_at: dates.created_at,
        attachments: '[]',
        ...dates,
      },
      { id, accountId },
    );
    data.add('mail_message_folders', {
      message_id: id,
      account_id: accountId,
      provider_folder_id: 'INBOX',
    });
  }
}
