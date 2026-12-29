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
    if (mode === 'quality')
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
