import type { TestApp } from '@nocobase/app-testing/server';
import { organizationServiceToken } from '../../server/tokens.js';
import type { OrganizationModel } from '../../shared/index.js';

export const person = (userId: string, disabled = false) => ({
  userId,
  disabled,
});
const root = { departmentId: 'root', people: [person('director')] };
const team = { departmentId: 'team', people: [person('lead', true)] };
const other = { departmentId: 'other', people: [person('deputy')] };

// Run against either edition. For cases with explicit targets, the community
// suite supplies a test management line and an extension can set reportsToId.
export const queryCases: {
  rule: string;
  user: string;
  departmentId?: string;
  overrides?: Record<string, string>;
  expected: (typeof root)[];
}[] = [
  { rule: 'primary', user: 'member', expected: [team, root] },
  {
    rule: 'explicit department',
    user: 'member',
    departmentId: 'other',
    expected: [other, root],
  },
  {
    rule: 'absent membership',
    user: 'member',
    departmentId: 'root',
    expected: [],
  },
  { rule: 'vacancy', user: 'junior', expected: [team, root] },
  {
    rule: 'missing head position',
    user: 'assistant',
    expected: [other, root],
  },
  {
    rule: 'disabled head also heads parent',
    user: 'lead',
    expected: [root],
  },
  {
    rule: 'same head at two levels',
    user: 'member',
    departmentId: 'team',
    expected: [team, root],
  },
  { rule: 'root head', user: 'director', expected: [] },
  {
    rule: 'prefer the head over an earlier assignment',
    user: 'lead',
    departmentId: 'team',
    overrides: { 'team-member': 'other-head' },
    expected: [root],
  },
  {
    rule: 'earliest non-head assignment',
    user: 'first',
    departmentId: 'other',
    overrides: { 'other-member': 'team-head' },
    expected: [other, root],
  },
  {
    rule: 'deleted and service heads are vacancies',
    user: 'intern',
    expected: [root],
  },
  { rule: 'revoked position', user: 'former', expected: [] },
  { rule: 'revoked department', user: 'retired', expected: [] },
  {
    rule: 'start date, creation time, then id',
    user: 'member',
    overrides: { 'team-member': 'reviewers' },
    expected: [
      {
        departmentId: 'other',
        people: ['first', 'second', 'third', 'last'].map((id) => person(id)),
      },
      other,
      root,
    ],
  },
  {
    rule: 'repeated position',
    user: 'member',
    overrides: { 'division-head': 'team-head' },
    expected: [team],
  },
];

export const memberCases = [
  {
    rule: 'heads and members appear once across active descendants',
    id: 'division',
    includeDescendants: true,
    expected: ['junior', 'lead', 'member'],
  },
  {
    rule: 'direct members include the head',
    id: 'division',
    expected: ['lead'],
  },
  { rule: 'account status is not read', id: 'automated', expected: ['bot'] },
  {
    rule: 'unprocessed account deletion',
    id: 'formerTeam',
    expected: ['deleted', 'intern'],
  },
  {
    rule: 'revoked department has no current members',
    id: 'old',
    expected: [],
  },
  { rule: 'unknown department', id: 'absent', expected: [] },
];

export function queryModel(): OrganizationModel {
  const tree = [
    ['root', null],
    ['division', 'root'],
    ['team', 'division'],
    ['vacant', 'team'],
    ['other', 'root'],
    ['automated', 'root'],
    ['formerTeam', 'automated'],
    ['old', 'root'],
    ['branch', 'other'],
  ] as const;
  const departments = tree.map(([id, parentId], sort) => ({
    id,
    name: id,
    parentId,
    sort,
    status: id === 'old' ? ('revoked' as const) : ('active' as const),
  }));
  const positions = departments.flatMap(({ id: departmentId }) =>
    ['head', 'member'].map((name, sort) => ({
      id: `${departmentId}-${name}`,
      departmentId,
      name,
      isDefault: true,
      isHead: name === 'head',
      sort,
      status: 'active' as const,
    })),
  );
  const model: OrganizationModel = {
    departments,
    positions: positions.filter((row) => row.id !== 'branch-head'),
    assignments: [],
  };
  model.positions.push(
    { ...positions[1]!, id: 'retired-role', status: 'revoked' },
    {
      ...positions[1]!,
      id: 'reviewers',
      departmentId: 'other',
      name: 'Reviewers',
      isDefault: false,
    },
  );
  function assign(
    userId: string,
    positionId: string,
    isPrimary = true,
    startDate = '2026-01-01',
    hour = '12',
  ) {
    model.assignments.push({
      id: `a-${userId}-${positionId}`,
      userId,
      positionId,
      isPrimary,
      startDate,
      endDate: null,
      status: 'active',
      createdAt: `2026-01-01T${hour}:00:00.000Z`,
    });
  }
  assign('director', 'root-head');
  assign('lead', 'division-head', false);
  assign('lead', 'team-member', false, '2025-01-01');
  assign('lead', 'team-head');
  assign('member', 'other-member', false);
  assign('member', 'team-member');
  assign('junior', 'vacant-member');
  assign('assistant', 'branch-member');
  assign('deputy', 'other-head');
  assign('bot', 'automated-head');
  assign('deleted', 'formerTeam-head');
  assign('intern', 'formerTeam-member');
  assign('former', 'retired-role');
  assign('retired', 'old-member');
  assign('last', 'reviewers', true, '2026-01-02');
  assign('third', 'reviewers', true, '2026-01-01', '13');
  assign('second', 'reviewers');
  assign('first', 'other-member', false, '2026-01-02');
  assign('first', 'reviewers');
  model.assignments.push({
    ...model.assignments[0]!,
    id: 'previous-head',
    positionId: 'vacant-head',
    status: 'ended',
    endDate: '2026-02-01',
  });
  return model;
}

export async function seedQueryCases(app: TestApp): Promise<void> {
  const model = queryModel();
  const ids = [...new Set(model.assignments.map((row) => row.userId))];
  const now = new Date();
  await app.connection.query
    .insertInto('user')
    .values(
      ids.map((id) => ({
        id,
        name: id,
        email: `${id}@example.test`,
        emailVerified: false,
        kind: id === 'bot' ? 'service' : 'person',
        disabledAt: id === 'lead' ? now : null,
        deletedAt: id === 'deleted' ? now : null,
        createdAt: now,
        updatedAt: now,
      })),
    )
    .execute();
  // Validation allows an old snapshot with inconsistent references to be restored.
  await app.application.container
    .resolve(organizationServiceToken)
    .mutate(
      { actorId: null, summary: 'Install organization query cases' },
      (target) => Object.assign(target, model),
      { force: true },
    );
}
