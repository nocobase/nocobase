import type { TestApp } from '@nocobase/app-testing/server';
import { batches } from '../../server/storage.js';
import { computeScopeEntries } from '../../shared/rules.js';

// Only used with createAppTest's isolated database. Legacy Organization has its own composition.
export async function seedDirectory(app: TestApp, mode: 'quality' | 'perf') {
  const perf = mode === 'perf';
  const now = new Date('2026-12-18T00:00:00Z');
  const stamp = { createdAt: now, updatedAt: now };
  const departments = Array.from({ length: perf ? 2000 : 4 }, (_, i) => ({
    id: 'dept-' + i,
    name:
      [
        'Quality Engineering',
        'Quality Operations',
        'Quality Support',
        'Quality Sales',
      ][i] ?? 'Department ' + i,
    parentId:
      i < 2
        ? null
        : 'dept-' + (i <= 31 ? i - 2 : Math.floor((i - 32) / 2) % 500),
    sort: i,
    deletedAt: perf && i >= 1800 ? now : null,
    recordsDisposition:
      perf && i >= 1800 ? (i % 2 ? 'transfer' : 'archive') : null,
    recordsTransferredToId: perf && i >= 1800 && i % 2 ? 'dept-0' : null,
    ...stamp,
  }));
  const jobTitles = [
    { id: 'pos-0', name: 'Quality Director', enabled: true, ...stamp },
  ];
  const users = Array.from({ length: perf ? 20000 : 6 }, (_, i) => ({
    id: 'person-' + i,
    name: 'Quality Person ' + i,
    email: 'department-' + i + '@example.test',
    emailVerified: false,
    kind: 'person',
    departmentId: 'dept-' + (i % (perf ? 1800 : 4)),
    ...stamp,
  }));
  const assignments = users.flatMap((p, i) => {
    const primary = {
      id: 'assignment-' + i,
      userId: p.id,
      departmentId: p.departmentId,
      isPrimary: true,
      isLeader: i < (perf ? 2500 : 4),
      jobTitleId: 'pos-0',
      startedAt: now,
      ...stamp,
    };
    return i % 4
      ? [primary]
      : [
          primary,
          {
            ...primary,
            id: 'extra-' + i,
            departmentId: 'dept-1',
            isLeader: false,
            isPrimary: false,
          },
        ];
  });
  const entries = computeScopeEntries(
    new Map(departments.map((d) => [d.id, d])),
  ).map((e, i) => ({ ...e, id: 'scope-' + i }));
  await app.connection.transaction(async (db) => {
    if (
      (await db.query.selectFrom('departments').exists()) ||
      (await db.query.selectFrom('departmentJobTitles').exists())
    )
      throw new Error('Expected an empty test directory');
    for (const [table, rows] of Object.entries({
      departments,
      departmentJobTitles: jobTitles,
      user: users,
      departmentAssignments: assignments,
      departmentScopeEntries: entries,
    })) {
      for (const batch of batches<Record<string, unknown>>(rows, 70))
        await db.query.insertInto(table).values(batch).execute();
    }
  });
  return {
    mode,
    departments: departments.map(({ id, parentId }) => ({ id, parentId })),
    jobTitles: jobTitles.map((p) => p.id),
    assignments: assignments.map(
      ({ id, userId, departmentId, jobTitleId }) => ({
        id,
        userId,
        departmentId,
        jobTitleId,
      }),
    ),
    scopeEntries: entries,
    protectedRecords: [
      ['departments', 'dept-0', 'Quality Engineering'],
      ['departmentJobTitles', 'pos-0', 'Quality Director'],
      ['departmentAssignments', 'assignment-0', 'Quality Person 0'],
    ].map(([collection, id, marker]) => ({
      collection,
      id,
      marker,
      read: ['department/read'],
      write: ['department/manage'],
    })),
    bindings: {
      paths: {
        '/api/departments/*': {
          departmentId: 'dept-0',
          userId: 'person-0',
          jobTitleId: 'pos-0',
          assignmentId: 'assignment-0',
        },
      },
    },
    declarations: {
      'GET /api/departments/people': { action: 'department/read' },
    },
  };
}
