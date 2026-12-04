// The sample organization behind the user scope example: a small department hierarchy kept in code rather than in
// tables, because it only shows how a plugin that owns such data adds ways of choosing people to the Users plugin. The
// people are sample accounts the server creates; they are found by email.

/** The condition types this example registers, on the server and on the client. */
export const USER_SCOPE_EXAMPLE_TYPES = {
  department: 'examples.department',
  leaders: 'examples.leaders',
} as const;

/** How many levels "leaders above" can reach: the hierarchy is at most this deep. */
export const MAX_LEADER_LEVELS = 3;

export interface ExamplePerson {
  readonly key: string;
  readonly name: string;
  readonly email: string;
}

export interface ExampleDepartment {
  readonly id: string;
  /** A key under `userScopeExample.departments` in the client's locales. */
  readonly titleKey: string;
  readonly parentId: string | null;
  /** The person key of the department's leader. */
  readonly leader: string;
  /** The person keys of its other members. */
  readonly members: readonly string[];
}

/** Every sample person's email ends with this, so the page can find them by searching for it. */
export const EXAMPLE_EMAIL_DOMAIN = 'user-scopes.example.com';

const person = (key: string, name: string): ExamplePerson => ({
  key,
  name,
  email: `${key}@${EXAMPLE_EMAIL_DOMAIN}`,
});

export const EXAMPLE_PEOPLE: readonly ExamplePerson[] = [
  person('grace', 'Grace Chen'),
  person('henry', 'Henry Wu'),
  person('iris', 'Iris Park'),
  person('jack', 'Jack Lee'),
  person('kate', 'Kate Moore'),
  person('liam', 'Liam Zhao'),
  person('mia', 'Mia Rossi'),
];

/** Company → Sales → East sales team, and Company → Support. */
export const EXAMPLE_DEPARTMENTS: readonly ExampleDepartment[] = [
  {
    id: 'company',
    titleKey: 'company',
    parentId: null,
    leader: 'grace',
    members: [],
  },
  {
    id: 'sales',
    titleKey: 'sales',
    parentId: 'company',
    leader: 'henry',
    members: [],
  },
  {
    id: 'sales-east',
    titleKey: 'salesEast',
    parentId: 'sales',
    leader: 'iris',
    members: ['jack', 'kate'],
  },
  {
    id: 'support',
    titleKey: 'support',
    parentId: 'company',
    leader: 'liam',
    members: ['mia'],
  },
];

const byId = new Map(EXAMPLE_DEPARTMENTS.map((item) => [item.id, item]));

/** A department and every department below it, parents first. */
export function departmentAndBelow(id: string): ExampleDepartment[] {
  const root = byId.get(id);
  if (!root) return [];
  return [
    root,
    ...EXAMPLE_DEPARTMENTS.filter((item) => item.parentId === id).flatMap(
      (child) => departmentAndBelow(child.id),
    ),
  ];
}

/** The people of the chosen departments and those below them, each department's leader first, in that order. */
export function departmentPeople(ids: readonly string[]): string[] {
  return ids.flatMap((id) =>
    departmentAndBelow(id).flatMap((item) => [item.leader, ...item.members]),
  );
}

/**
 * The leaders above a person, nearest first, `levels` of them at most: the leader of their own department, then of
 * each department above it. A leader's own department counts as already reached, so their first level is the
 * department above. A person outside the hierarchy has no leaders.
 */
export function leadersAbove(personKey: string, levels: number): string[] {
  let department = EXAMPLE_DEPARTMENTS.find(
    (item) => item.leader === personKey || item.members.includes(personKey),
  );
  if (department?.leader === personKey)
    department = department.parentId
      ? byId.get(department.parentId)
      : undefined;
  const leaders: string[] = [];
  while (department && leaders.length < levels) {
    leaders.push(department.leader);
    department = department.parentId
      ? byId.get(department.parentId)
      : undefined;
  }
  return leaders;
}

export function examplePerson(key: string): ExamplePerson | undefined {
  return EXAMPLE_PEOPLE.find((item) => item.key === key);
}
