import { approvalDraft } from '../approvals.js';
import { pageData } from './pages.js';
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
    assign(data, id, departmentId, n <= 30 ? jobTitle(data, n) : undefined);
    if (n === 1) Object.assign(data.values, { userId: id, departmentId });
  }
  pageData(data);
  approvalDraft(data, 'perf');
  for (let n = 1; n <= 50000; n++) inbox(data, data.admin, n);
}
