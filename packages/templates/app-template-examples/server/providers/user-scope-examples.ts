import { randomBytes } from 'node:crypto';

import {
  UserScopeError,
  userManagementServiceToken,
  userScopeServiceToken,
} from '@nocobase/app-plugin-users/server';
import type { Application } from '@nocobase/app-server/application';
import { sampleDataToken } from '@nocobase/app-server/sample-data';
import type { DatabaseConnection } from '@nocobase/db';
import { ServiceProvider } from '@nocobase/service-provider';
import { z } from 'zod';

import {
  EXAMPLE_DEPARTMENTS,
  EXAMPLE_PEOPLE,
  MAX_LEADER_LEVELS,
  USER_SCOPE_EXAMPLE_TYPES,
  departmentPeople,
  examplePerson,
  leadersAbove,
} from '../../shared/user-scopes.js';

const DepartmentParams = z
  .strictObject({
    departmentIds: z.array(z.string().min(1)).min(1).max(20),
    multiple: z.boolean().optional(),
  })
  .refine(
    (params) => params.multiple === true || params.departmentIds.length === 1,
    {
      path: ['departmentIds'],
      message: 'Choose one department, or set `multiple` to choose several.',
    },
  );

const LeaderParams = z.strictObject({
  levels: z.number().int().min(1).max(MAX_LEADER_LEVELS),
});

/**
 * Adds two ways of choosing people to the Users plugin's user scopes, over the sample hierarchy in
 * `shared/user-scopes.ts`: the members of one or several departments, and the leaders up to N levels above the person
 * the scope is resolved for (`subjectId`, such as whoever starts an approval). The client side is in
 * `client/lib/user-scope-types.ts`. With sample data, it also creates the hierarchy's people as accounts.
 */
export default class UserScopeExamplesProvider extends ServiceProvider<Application> {
  public readonly name = 'app/user-scope-examples';
  private releases: (() => void)[] = [];

  public override boot(): Promise<void> {
    if (!this.app.container.has(userScopeServiceToken))
      return Promise.resolve();
    const scopes = this.app.container.resolve(userScopeServiceToken);
    this.releases = [
      scopes.register({
        key: USER_SCOPE_EXAMPLE_TYPES.department,
        title: 'Department members (example)',
        titleI18nKey: 'userScopeExample.types.department',
        params: DepartmentParams,
        async resolve({ departmentIds }, { connection }) {
          const missing = departmentIds.findIndex(
            (id) => !EXAMPLE_DEPARTMENTS.some((item) => item.id === id),
          );
          if (missing >= 0)
            throw new UserScopeError(
              'USER_SCOPE_REFERENCE_NOT_FOUND',
              `Department "${departmentIds[missing]}" does not exist.`,
              { field: `params.departmentIds.${missing}` },
            );
          return accountIds(connection, departmentPeople(departmentIds));
        },
      }),
      scopes.register({
        key: USER_SCOPE_EXAMPLE_TYPES.leaders,
        title: 'Leaders above the person (example)',
        titleI18nKey: 'userScopeExample.types.leaders',
        params: LeaderParams,
        async resolve({ levels }, { connection, subjectId }) {
          if (!subjectId)
            throw new UserScopeError(
              'USER_SCOPE_SUBJECT_REQUIRED',
              'Leaders above a person need the person the scope is resolved for.',
            );
          const subject = await personKeyOf(connection, subjectId);
          return subject
            ? accountIds(connection, leadersAbove(subject, levels))
            : [];
        },
      }),
    ];

    if (this.app.container.has(sampleDataToken))
      this.app.container.resolve(sampleDataToken).register({
        name: 'app/user-scope-example-people',
        // The application itself, whose package name a generated application replaces.
        packageName: 'app',
        run: () => this.createPeople(),
      });
    return Promise.resolve();
  }

  public override shutdown(): Promise<void> {
    for (const release of this.releases) release();
    this.releases = [];
    return Promise.resolve();
  }

  /** The hierarchy's people as accounts; each gets a random password, since nobody signs in as them. */
  private async createPeople(): Promise<void> {
    const users = this.app.container.resolve(userManagementServiceToken);
    for (const person of EXAMPLE_PEOPLE) {
      const existing = await users.list({ search: person.email, pageSize: 1 });
      if (existing.items.some((item) => item.email === person.email)) continue;
      await users.create({
        name: person.name,
        email: person.email,
        password: randomBytes(24).toString('base64url'),
      });
    }
  }
}

interface AccountRow {
  readonly id: string;
  readonly email: string;
}

/** The account ids of sample people, in the order given; people without an account are left out. */
async function accountIds(
  connection: DatabaseConnection,
  keys: readonly string[],
): Promise<string[]> {
  const emails = [
    ...new Set(keys.flatMap((key) => examplePerson(key)?.email ?? [])),
  ];
  if (!emails.length) return [];
  const rows = await connection.repository<AccountRow>('user').findMany({
    filter: (f) => f.or(emails.map((email) => f.string('email').eq(email))),
    select: (s) => s.fields('id', 'email'),
  });
  const byEmail = new Map(rows.map((row) => [row.email, String(row.id)]));
  return keys.flatMap((key) => {
    const id = byEmail.get(examplePerson(key)?.email ?? '');
    return id ? [id] : [];
  });
}

/** Which sample person an account is, by its email. */
async function personKeyOf(
  connection: DatabaseConnection,
  userId: string,
): Promise<string | undefined> {
  const row = await connection.repository<AccountRow>('user').findOne({
    filter: (f) => f.string('id').eq(userId),
    select: (s) => s.fields('id', 'email'),
  });
  return EXAMPLE_PEOPLE.find((person) => person.email === row?.email)?.key;
}
