import { createHash } from 'node:crypto';
import serverPlugins from '../plugins.js';
import { dates, type Fixtures } from './fixtures.js';
export function approvalDraft(data: Fixtures, mode: 'quality' | 'perf') {
  if (
    serverPlugins.plugins.some(
      (plugin) => plugin.packageName === '@nocobase/app-plugin-approvals',
    )
  ) {
    const id = mode === 'quality' ? 1425 : 1367,
      key = mode + '-request-' + id,
      applicantId = data.admin;
    data.values.documentId = id;
    const title = 'Fixture request';
    if (mode === 'quality')
      data.protectPersonal(
        'approval_flow_documents',
        id,
        title,
        '/api/approvalFlows/documents/' + id,
      );
    const fileId = '00000000-0000-4000-8000-000000000146';
    const text =
      mode === 'quality'
        ? 'Protected approval attachment'
        : 'Example attachment ' + fileId;
    const attachment = data.attachment(fileId, text);
    version(data, key, id);

    data.add(
      'approval_flow_documents',
      {
        id,
        approval_key: key,
        applicant_id: applicantId,
        status: 'draft',
        lifecycle: 'approvalFlows:document:v1',
        title,
        // A draft shows the title its fields render, not the stored one, and a download needs a visible field to hold
        // the file.
        data: JSON.stringify(
          mode === 'quality'
            ? {
                title,
                attachments: [
                  {
                    fileId,
                    filename: attachment.filename,
                    mimeType: attachment.mime_type,
                    size: attachment.size,
                  },
                ],
              }
            : { title },
        ),
        ...dates,
      },
      { id, key, applicantId },
    );
    if (mode === 'perf') documents(data, key, id);
    if (mode === 'quality') {
      data.values.fileId = fileId;
      data.protectPersonal(
        'approval_flow_attachments',
        fileId,
        text,
        '/api/approvalFlows/documents/' + id + '/files/' + fileId,
      );
      data.add(
        'approval_flow_attachments',
        {
          ...attachment,
          document_id: id,
          uploaded_by_id: data.admin,
        },
        { id: fileId, documentId: id },
      );
    }
  } else data.missing.documentId = 'Register Approvals to seed the draft.';
}

function version(data: Fixtures, key: string, id: number) {
  const files: Record<string, string> = {
    'approval.json': JSON.stringify({ name: 'Request', title: '{{title}}' }),
    'model.json': JSON.stringify({
      fields: [
        { name: 'title', type: 'string' },
        { name: 'owner', type: 'belongsTo', target: 'users' },
        { name: 'attachments', type: 'hasMany', target: 'files' },
      ],
    }),
    'flow.json': JSON.stringify({
      start: {
        draft: true,
        initiators: [{ type: 'role', params: { roles: ['member'] } }],
      },
      settings: { withdraw: 'beforeFirstAction', onApplicant: 'normal' },
      nodes: [
        {
          key: 'review',
          type: 'approve',
          name: 'Review',
          assignee: { type: 'applicant' },
        },
        { key: 'copy', type: 'cc', name: 'Copy', to: [{ type: 'applicant' }] },
      ],
    }),
    'permissions.json': JSON.stringify({
      fields: {
        owner: { start: 'edit', review: 'read', copy: 'read' },
        title: { start: 'edit', review: 'read', copy: 'read' },
        attachments: { start: 'edit', review: 'read', copy: 'read' },
      },
    }),
  };
  const hash = createHash('sha256');
  for (const path of Object.keys(files).sort())
    hash.update(path + '\0' + files[path] + '\0');
  data.add(
    'approval_flows',
    { id, key, current_version_id: id, last_version_no: 1, ...dates },
    { id, key },
  );
  data.add(
    'approval_flow_versions',
    {
      id,
      key,
      no: 1,
      files: JSON.stringify(files),
      hash: hash.digest('hex'),
      env_hash: createHash('sha256').update('{}').digest('hex'),
      source: 'import',
      state: 'ready',
      ...dates,
    },
    { id, key, version: 1 },
  );
  data.add(
    'approval_flow_settings',
    { id, key, enabled: 1, updated_at: dates.updated_at },
    { id, key },
  );
  Object.assign(data.values, {
    id,
    approvalKey: key,
    version: 1,
    versionNo: 1,
    tab: 'flow',
  });
  data.samples['GET /api/approvalFlows/{key}/relationOptions'] = {
    parameters: { key, field: 'owner' },
  };
  for (const suffix of [
    'startForm',
    'overview',
    'fields',
    'deliveries',
    'settings',
    'initiators',
    'versions',
    'versions/{versionNo}',
  ]) {
    data.samples['GET /api/approvalFlows/{key}/' + suffix] = {
      parameters: { key },
    };
  }
  Object.assign(data.paths, {
    '/api/approvalFlows/documents/*': { id },
    '/api/approvalFlows/{key}/*': { key },
    '/approvals/new/:key': { key },
    '/settings/approvals/flows/:key': { key },
    '/settings/approvals/flows/:key/:version': { key, version: 1 },
    '/settings/approvals/flows/:key/:version/:tab': {
      key,
      version: 1,
      tab: 'flow',
    },
  });
}

function documents(data: Fixtures, key: string, versionId: number) {
  const user = data.admin,
    at = dates.created_at;
  for (let n = 1; n <= 450; n++) {
    const id = versionId + n,
      title = 'Fixture request ' + n,
      body = JSON.stringify({ title });
    const done = n <= 120,
      draft = n > 360,
      status = draft ? 'draft' : done ? 'approved' : 'running';
    data.add(
      'approval_flow_documents',
      {
        id,
        approval_key: key,
        applicant_id: user,
        status,
        lifecycle: 'approvalFlows:document:v1',
        title,
        data: body,
        version_id: draft ? null : versionId,
        run_id: draft ? null : id,
        ...dates,
      },
      { id, key, applicantId: user, status },
    );
    if (draft) continue;
    data.add(
      'approval_flow_runs',
      {
        id,
        approval_key: key,
        version_id: versionId,
        document_id: id,
        record_version: 0,
        seq: 1,
        latest: 1,
        initiator_id: user,
        status,
        cursor: done ? '[]' : '["review"]',
        current_node_key: done ? null : 'review',
        title,
        initial_data: body,
        started_at: at,
        ended_at: done ? at : null,
      },
      { id, documentId: id, versionId },
    );
    for (const copy of done ? [false, true] : [false]) {
      const nodeId = 2 * id + Number(copy),
        node = copy ? 'copy' : 'review';
      data.add(
        'approval_flow_node_runs',
        {
          id: nodeId,
          run_id: id,
          node_key: node,
          node_type: copy ? 'cc' : 'approve',
          attempt: 1,
          status: done ? 'completed' : 'active',
          started_at: at,
          ended_at: done ? at : null,
        },
        { id: nodeId, runId: id },
      );
      const taskStatus = copy ? 'unread' : done ? 'approved' : 'pending';
      data.add(
        'approval_flow_tasks',
        {
          id: nodeId,
          run_id: id,
          node_run_id: nodeId,
          approval_key: key,
          node_key: node,
          kind: copy ? 'cc' : 'main',
          assignee_id: user,
          status: taskStatus,
          acted_at: done && !copy ? at : null,
          ...dates,
        },
        { id: nodeId, runId: id, status: taskStatus },
      );
    }
  }
}
