import path from 'node:path';

import {
  describeMigration,
  type MigrationTestContext,
} from '@nocobase/app-testing/server';
import { expect } from 'vitest';

const sources = [
  {
    packageName: '@nocobase/app-plugin-department',
    directory: path.resolve(import.meta.dirname, '../../database/migrations'),
  },
];

const now = new Date('2026-12-01T00:00:00Z');

/** A directory written by the first release: two job titles, one disabled, held by current and ended assignments. */
async function seedDirectory({
  connection,
}: MigrationTestContext): Promise<void> {
  await connection.repository('departments').createOne({
    values: {
      id: 'eng',
      name: 'Engineering',
      sort: 0,
      createdAt: now,
      updatedAt: now,
    },
  });
  for (const [id, name, enabled] of [
    ['engineer', 'Engineer', true],
    ['lead', 'Lead', false],
  ] as const)
    await connection.repository('departmentPositions').createOne({
      values: { id, name, enabled, createdAt: now, updatedAt: now },
    });
  for (const [id, userId, positionId, isLeader, endedAt] of [
    ['a1', 'u1', 'engineer', false, null],
    ['a2', 'u2', 'lead', true, null],
    ['a3', 'u3', 'engineer', false, now],
    ['a4', 'u4', null, false, null],
  ] as const)
    await connection.repository('departmentAssignments').createOne({
      values: {
        id,
        userId,
        departmentId: 'eng',
        positionId,
        isPrimary: true,
        isLeader,
        startedAt: now,
        endedAt,
        createdAt: now,
        updatedAt: now,
      },
    });
}

const HELD = { a1: 'engineer', a2: 'lead', a3: 'engineer', a4: null };

async function expectRenamed({
  connection,
  expectCollection,
}: MigrationTestContext): Promise<void> {
  await expectCollection('departmentPositions').not.toExist();
  await expectCollection('departmentJobTitles').toHaveIndex(['name'], {
    unique: true,
  });
  await expectCollection('departmentAssignments').toHaveField('jobTitleId', {
    nullable: true,
  });
  await expectCollection('departmentAssignments').toHaveIndex(['jobTitleId']);
  await expectCollection('departmentAssignments').not.toHaveField('positionId');
  const titles = await connection.repository('departmentJobTitles').findMany();
  expect(
    titles
      .map(({ id, name, enabled }) => ({ id, name, enabled }))
      .sort((a, b) => String(a.id).localeCompare(String(b.id))),
  ).toEqual([
    { id: 'engineer', name: 'Engineer', enabled: true },
    { id: 'lead', name: 'Lead', enabled: false },
  ]);
  const rows = await connection.repository('departmentAssignments').findMany();
  expect(
    Object.fromEntries(rows.map((row) => [row.id, row.jobTitleId])),
  ).toEqual(HELD);
}

describeMigration('202612200001_department_job_titles', {
  sources,
  before: seedDirectory,
  up: expectRenamed,
  down: async ({ connection, expectCollection }) => {
    await expectCollection('departmentJobTitles').not.toExist();
    await expectCollection('departmentPositions').toHaveIndex(['name'], {
      unique: true,
    });
    const rows = await connection
      .repository('departmentAssignments')
      .findMany();
    expect(
      Object.fromEntries(rows.map((row) => [row.id, row.positionId])),
    ).toEqual(HELD);
  },
});

// A run interrupted after the new table was created and filled and the new column added, as on a database without
// transactional DDL, finishes when it is run again.
describeMigration('202612200001_department_job_titles', {
  sources,
  before: async (context) => {
    await seedDirectory(context);
    const { builder } = context.connection;
    await builder.createCollection('departmentJobTitles', (t) => {
      t.string('id', { length: 64 }).primary();
      t.string('name', { length: 50 }).notNull();
      t.boolean('enabled').notNull().defaultTo(true);
      t.datetimeTz('createdAt', { nullable: false });
      t.datetimeTz('updatedAt', { nullable: false });
      t.unique('name', { name: 'uq_department_job_titles_name' });
    });
    await context.connection.repository('departmentJobTitles').createOne({
      values: {
        id: 'engineer',
        name: 'Engineer',
        enabled: true,
        createdAt: now,
        updatedAt: now,
      },
    });
    await builder.alterCollection('departmentAssignments', (t) => {
      t.string('jobTitleId', { length: 64 }).nullable();
      t.index('jobTitleId', { name: 'idx_department_assignments_job_title' });
    });
  },
  up: expectRenamed,
});
