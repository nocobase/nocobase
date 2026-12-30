import {
  UserSyncSourceError,
  type UserSyncSettings,
  type UserSyncSourceType,
  type UserSyncText,
} from '@nocobase/app-plugin-user-sync/server';

import enUS from './locales/en-US.js';

/** Where the texts in `locales/` are registered. A plugin of its own uses its package name. */
export const HR_NAMESPACE = '@nocobase/app-plugin-user-sync/examples/hr';

const text = (key: keyof typeof enUS): UserSyncText => ({
  ns: HR_NAMESPACE,
  key,
  defaultValue: enUS[key],
});

/** What the HR system answers. Change it to match yours. */
export interface HrData {
  readonly departments: readonly {
    readonly id: string;
    readonly name: string;
    readonly parentId: string | null;
  }[];
  readonly employees: readonly {
    readonly id: string;
    readonly account: string;
    readonly name: string;
    readonly email?: string;
    readonly departmentId?: string;
    /** `false` once the employee has left. */
    readonly active?: boolean;
  }[];
}

async function request(
  { baseUrl, apiKey }: UserSyncSettings,
  signal: AbortSignal,
): Promise<HrData> {
  const response = await fetch(
    `${String(baseUrl).replace(/\/+$/u, '')}/organization`,
    { headers: { authorization: `Bearer ${String(apiKey)}` }, signal },
  ).catch(() => {
    throw new UserSyncSourceError('UNREACHABLE', text('unreachable'));
  });
  if (response.status === 401 || response.status === 403)
    throw new UserSyncSourceError('ACCESS_DENIED', text('denied'));
  if (!response.ok)
    throw new UserSyncSourceError('UNREACHABLE', text('failed'));
  const data = (await response.json().catch(() => undefined)) as
    Partial<HrData> | undefined;
  if (!Array.isArray(data?.departments) || !Array.isArray(data.employees))
    throw new UserSyncSourceError('INVALID_DATA', text('invalidData'));
  return data as HrData;
}

/** An HR system as a sync source. It has no sign-in of its own, so it is always connected separately. */
export const hrSource: UserSyncSourceType = {
  type: 'hr',
  label: text('title'),
  connectionFields: [
    {
      path: 'baseUrl',
      type: 'string',
      label: text('baseUrl'),
      // A full address: only that lets user sync notice another server and ask for the key again.
      description: text('baseUrlHint'),
      required: true,
      validate: (value) =>
        URL.canParse(String(value)) && /^https?:/iu.test(String(value))
          ? null
          : text('invalidUrl'),
    },
    {
      path: 'apiKey',
      type: 'string',
      label: text('apiKey'),
      required: true,
      secret: true,
    },
  ],
  optionFields: [],
  async test(connection, signal) {
    await request(connection, signal);
  },
  async read(connection, { includeUsers, includeDepartments, signal }) {
    // A source with pages has to read all of them before it returns.
    const { departments, employees } = await request(connection, signal);
    return {
      ...(includeDepartments ? { departments } : {}),
      ...(includeUsers
        ? {
            users: employees.map((employee) => ({
              // An ID that never changes, not a name or an email.
              id: employee.id,
              username: employee.account,
              name: employee.name,
              email: employee.email,
              disabled: employee.active === false,
              ...(includeDepartments
                ? {
                    departments: employee.departmentId
                      ? [{ id: employee.departmentId }]
                      : [],
                    primaryDepartmentId: employee.departmentId,
                  }
                : {}),
            })),
          }
        : {}),
      issues: [],
    };
  },
};
