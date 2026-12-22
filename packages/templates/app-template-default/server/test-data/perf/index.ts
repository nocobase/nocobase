import { dates, type Fixtures } from '../fixtures.js';

import { inbox } from '../inbox.js';
export function performanceData(data: Fixtures) {
  let seed = 1367;
  for (let n = 1; n <= 100; n++) {
    const id = String(700000 + n);
    data.add(
      'departments',
      { id, name: 'Department ' + n, sort: n, ...dates },
      { id },
    );
  }
  for (let n = 1; n <= 10000; n++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const departmentId = String(700001 + (seed % 100));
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
    if (n === 1) Object.assign(data.values, { userId: id, departmentId });
  }
  for (let n = 1; n <= 50000; n++) inbox(data, data.admin, n);
  data.values.page = 'members';
  data.missing.jobTitleId = 'No job title is assigned in this baseline.';
  data.missing.actionKey = 'Choose an installed department action.';
  data.missing.agentId = 'Register a runnable agent to open its settings.';
  data.missing.skillId = 'Install a versioned skill first.';
}
