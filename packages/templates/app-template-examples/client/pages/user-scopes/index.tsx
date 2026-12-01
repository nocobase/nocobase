import { useApiClient } from '@nocobase/app-client';
import {
  UserScopePicker,
  UsersClient,
  type UserScopeCondition,
  type UserScopeUser,
} from '@nocobase/app-plugin-users/client';
import { useTranslation } from '@nocobase/i18n/client';
import { useQuery } from '@tanstack/react-query';
import { useMemo, useState, type ReactElement } from 'react';

import { PageContainer } from '#components/page-container';
import { PageHeader } from '#components/page-header';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '#components/ui/select';

import {
  EXAMPLE_DEPARTMENTS,
  EXAMPLE_EMAIL_DOMAIN,
  EXAMPLE_PEOPLE,
  USER_SCOPE_EXAMPLE_TYPES,
  examplePerson,
  type ExampleDepartment,
} from '../../../shared/user-scopes.js';

/** The configuration the page starts with: Jack's leaders two levels up, then everyone in Support. */
const INITIAL: UserScopeCondition[] = [
  { type: USER_SCOPE_EXAMPLE_TYPES.leaders, params: { levels: 2 } },
  {
    type: USER_SCOPE_EXAMPLE_TYPES.department,
    params: { departmentIds: ['support'] },
  },
];

const ME = 'me';

/**
 * The user scope picker from the Users plugin with every way of choosing people this application has: specific users
 * and roles, which Users provides, and two this application registers over a sample department hierarchy
 * (`client/lib/user-scope-types.ts`, `server/providers/user-scope-examples.ts`). Preview resolves the scope for the
 * person chosen in "Preview as", as an approval would for whoever starts it.
 */
export default function UserScopesExamplePage(): ReactElement {
  const { t } = useTranslation();
  const api = useApiClient();
  const client = useMemo(() => new UsersClient(api), [api]);
  const [value, setValue] = useState<UserScopeCondition[]>(INITIAL);
  const [subject, setSubject] = useState<string>('jack');
  const accounts = useQuery({
    queryKey: ['user-scope-example-people'],
    queryFn: () =>
      client.listScopeCandidates({ q: EXAMPLE_EMAIL_DOMAIN, pageSize: 20 }),
    retry: false,
  });
  const byEmail = new Map<string, UserScopeUser>(
    accounts.data?.items.map((user) => [user.email, user]) ?? [],
  );
  const accountOf = (key: string) => {
    const person = examplePerson(key);
    return person ? byEmail.get(person.email) : undefined;
  };
  const missingPeople = accounts.isSuccess && byEmail.size === 0;
  const nameOf = (key: string) =>
    accountOf(key)?.name ?? examplePerson(key)?.name ?? key;
  // Only Me leaves the person out, so the server resolves for the signed-in user. Anyone else is previewed for once
  // their account is known; until then Preview stays off and says why, rather than quietly resolving for Me.
  const subjectId = subject === ME ? undefined : accountOf(subject)?.id;
  const subjectName = subject === ME ? '' : nameOf(subject);
  const previewUnavailable =
    subject === ME || subjectId
      ? undefined
      : accounts.isError
        ? t('userScopeExample.subjectFailed', { name: subjectName })
        : accounts.isSuccess
          ? t('userScopeExample.subjectMissing', { name: subjectName })
          : t('userScopeExample.subjectLoading', { name: subjectName });

  return (
    <PageContainer>
      <PageHeader
        title={t('userScopeExample.title')}
        description={t('userScopeExample.description')}
      />
      <div className='grid min-w-0 gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] lg:items-start'>
        <section
          aria-labelledby='user-scope-example-scope'
          className='flex min-w-0 flex-col gap-4 rounded-xl border bg-card p-4 sm:p-6'
        >
          <div className='flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between'>
            <h2
              id='user-scope-example-scope'
              className='font-heading text-base font-semibold'
            >
              {t('userScopeExample.scope')}
            </h2>
            <label className='flex min-w-0 flex-col gap-1.5 text-sm sm:w-64'>
              <span className='text-muted-foreground'>
                {t('userScopeExample.previewAs')}
              </span>
              <Select
                value={subject}
                onValueChange={(next) => setSubject(String(next))}
              >
                <SelectTrigger
                  className='w-full'
                  aria-label={t('userScopeExample.previewAs')}
                >
                  <SelectValue>
                    {(key: string) =>
                      key === ME ? t('userScopeExample.me') : nameOf(key)
                    }
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {EXAMPLE_PEOPLE.map((person) => (
                    <SelectItem
                      key={person.key}
                      value={person.key}
                      disabled={!accountOf(person.key)}
                    >
                      {nameOf(person.key)}
                    </SelectItem>
                  ))}
                  <SelectItem value={ME}>{t('userScopeExample.me')}</SelectItem>
                </SelectContent>
              </Select>
            </label>
          </div>
          <p className='text-sm text-muted-foreground'>
            {t('userScopeExample.scopeHint')}
          </p>
          <UserScopePicker
            value={value}
            onChange={setValue}
            {...(subjectId ? { previewSubjectId: subjectId } : {})}
            {...(previewUnavailable ? { previewUnavailable } : {})}
          />
          <details className='rounded-lg border bg-muted/40 p-3 text-sm'>
            <summary className='cursor-pointer font-medium'>
              {t('userScopeExample.saved')}
            </summary>
            <pre className='mt-2 overflow-x-auto text-xs whitespace-pre-wrap break-all'>
              {JSON.stringify(value, null, 2)}
            </pre>
          </details>
        </section>
        <section
          aria-labelledby='user-scope-example-organization'
          className='flex min-w-0 flex-col gap-3 rounded-xl border bg-card p-4 sm:p-6'
        >
          <h2
            id='user-scope-example-organization'
            className='font-heading text-base font-semibold'
          >
            {t('userScopeExample.organization')}
          </h2>
          {missingPeople && (
            <p role='status' className='text-sm text-destructive'>
              {t('userScopeExample.noPeople')}
            </p>
          )}
          <DepartmentTree parentId={null} nameOf={nameOf} />
        </section>
      </div>
    </PageContainer>
  );
}

function DepartmentTree({
  parentId,
  nameOf,
}: {
  readonly parentId: string | null;
  readonly nameOf: (key: string) => string;
}): ReactElement | null {
  const { t } = useTranslation();
  const departments = EXAMPLE_DEPARTMENTS.filter(
    (item) => item.parentId === parentId,
  );
  if (!departments.length) return null;
  return (
    <ul
      className={
        parentId
          ? 'ml-3 flex flex-col gap-2 border-l pl-3'
          : 'flex flex-col gap-2'
      }
    >
      {departments.map((department: ExampleDepartment) => (
        <li key={department.id} className='flex flex-col gap-1 text-sm'>
          <span className='font-medium'>
            {t(`userScopeExample.departments.${department.titleKey}`)}
          </span>
          <span className='text-muted-foreground'>
            {t('userScopeExample.leader', { name: nameOf(department.leader) })}
            {department.members.length > 0 &&
              ` · ${department.members.map(nameOf).join(', ')}`}
          </span>
          <DepartmentTree parentId={department.id} nameOf={nameOf} />
        </li>
      ))}
    </ul>
  );
}
