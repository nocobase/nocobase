/** The parts System settings › Authentication › LDAP / Active Directory is composed of. */
import {
  useApiClient,
  useNavigationSelection,
  usePageBreadcrumb,
} from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import {
  CheckIcon,
  CircleDashedIcon,
  TriangleAlertIcon,
  XIcon,
} from 'lucide-react';
import {
  useState,
  type FormEvent,
  type ReactElement,
  type ReactNode,
} from 'react';
import { useResolvedPath } from 'react-router';

import { AUTHENTICATION_SETTINGS_ROUTE_ID } from '@nocobase/app-plugin-authentication/client';
import { useCan } from '@nocobase/app-plugin-authorization/client';

import type {
  LdapConnectionTestResult,
  LdapSettingsView,
} from '../shared/types.js';
import { Badge } from './components/ui/badge.js';
import { Button } from './components/ui/button.js';
import { Input } from './components/ui/input.js';
import { Label } from './components/ui/label.js';
import { Spinner } from './components/ui/spinner.js';
import { AUTH_LDAP_NAMESPACE } from './namespace.js';
import {
  LDAP_CONNECTION_TEST_PERMISSION,
  useIssueText,
  useLdapSettings,
  useStageText,
} from './settings-hooks.js';

function Section({
  title,
  children,
}: {
  readonly title: ReactNode;
  readonly children: ReactNode;
}): ReactElement {
  return (
    <section className='overflow-hidden rounded-xl border bg-card text-card-foreground'>
      <h2 className='border-b px-4 py-3 text-sm font-semibold'>{title}</h2>
      <dl className='divide-y'>{children}</dl>
    </section>
  );
}

function Row({
  label,
  children,
}: {
  readonly label: ReactNode;
  readonly children: ReactNode;
}): ReactElement {
  return (
    <div className='grid gap-1 px-4 py-3 sm:grid-cols-[14rem_1fr] sm:gap-4'>
      <dt className='text-sm text-muted-foreground'>{label}</dt>
      <dd className='min-w-0 text-sm break-words'>{children}</dd>
    </div>
  );
}

function Code({ children }: { readonly children: ReactNode }): ReactElement {
  return (
    <code className='rounded bg-muted px-1 py-0.5 font-mono text-xs break-all'>
      {children}
    </code>
  );
}

const STATUS_ICONS = {
  ok: <CheckIcon aria-hidden className='size-4 text-emerald-600' />,
  failed: <XIcon aria-hidden className='size-4 text-destructive' />,
  skipped: (
    <CircleDashedIcon aria-hidden className='size-4 text-muted-foreground' />
  ),
} as const;

/**
 * The connection test: an optional user name and a Test button, then each step with its translated outcome. Shown only to
 * people with the `authLdap.directory` `testConnection` permission.
 */
export function LdapConnectionTest({
  permissionSets = [],
}: {
  /** The configured permission sets, to name those the user's groups would give by title. */
  readonly permissionSets?: LdapSettingsView['permissionSets'];
} = {}): ReactElement | null {
  const { t } = useTranslation(AUTH_LDAP_NAMESPACE);
  const api = useApiClient();
  const [username, setUsername] = useState('');
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<LdapConnectionTestResult>();
  const [failed, setFailed] = useState(false);
  const { can } = useCan(LDAP_CONNECTION_TEST_PERMISSION);
  const describe = useStageText();
  if (!can)
    return (
      <p className='rounded-xl border px-4 py-3 text-sm text-muted-foreground'>
        {t('settings.test.noPermission')}
      </p>
    );
  const run = async (event: FormEvent): Promise<void> => {
    event.preventDefault();
    setRunning(true);
    setFailed(false);
    try {
      const response = await api.request<
        { readonly data: LdapConnectionTestResult },
        { username?: string }
      >({
        path: 'authLdap/connection/test',
        method: 'POST',
        json: username.trim() ? { username: username.trim() } : {},
      });
      setResult(response.data);
    } catch {
      setResult(undefined);
      setFailed(true);
    } finally {
      setRunning(false);
    }
  };
  return (
    <section className='overflow-hidden rounded-xl border bg-card text-card-foreground'>
      <div className='border-b px-4 py-3'>
        <h2 className='text-sm font-semibold'>{t('settings.test.title')}</h2>
        <p className='mt-1 text-sm text-muted-foreground'>
          {t('settings.test.description')}
        </p>
      </div>
      <form
        className='flex flex-wrap items-end gap-3 px-4 py-3'
        onSubmit={(event) => void run(event)}
      >
        <div className='grid min-w-56 flex-1 gap-1.5'>
          <Label htmlFor='ldap-test-username'>
            {t('settings.test.username')}
          </Label>
          <Input
            id='ldap-test-username'
            autoComplete='off'
            value={username}
            onChange={(event) => setUsername(event.target.value)}
          />
        </div>
        <Button type='submit' disabled={running}>
          {running ? <Spinner /> : null}
          {running ? t('settings.test.running') : t('settings.test.run')}
        </Button>
      </form>
      {failed ? (
        <p role='alert' className='px-4 pb-3 text-sm text-destructive'>
          {t('settings.test.error')}
        </p>
      ) : null}
      {result ? (
        <div className='border-t px-4 py-3' aria-live='polite'>
          <p
            className={
              result.ok
                ? 'text-sm font-medium text-emerald-700 dark:text-emerald-400'
                : 'text-sm font-medium text-destructive'
            }
          >
            {result.ok ? t('settings.test.ok') : t('settings.test.failed')}
          </p>
          <ol className='mt-2 grid gap-2'>
            {result.stages.map((stage) => (
              <li
                key={`${stage.stage}:${stage.status}:${stage.message}`}
                className='flex items-start gap-2 text-sm'
              >
                <span className='mt-0.5'>{STATUS_ICONS[stage.status]}</span>
                <span className='min-w-0'>
                  <span className='font-medium'>
                    {t(`settings.test.stages.${stage.stage}`)}
                  </span>
                  <span className='sr-only'>
                    {' '}
                    {t(`settings.test.status.${stage.status}`)}
                  </span>
                  <span className='block [overflow-wrap:anywhere] text-muted-foreground'>
                    {describe(stage)}
                  </span>
                </span>
              </li>
            ))}
          </ol>
          {result.groups ? (
            <div className='mt-3 border-t pt-3'>
              <p className='text-sm font-medium'>
                {t('settings.test.groupsTitle')}
              </p>
              {result.groups.length ? (
                <ul className='mt-2 grid gap-1 text-sm'>
                  {result.groups.map((group) => (
                    <li key={group.dn} className='[overflow-wrap:anywhere]'>
                      <Code>{group.dn}</Code> →{' '}
                      {group.permissionSets.length ? (
                        <span className='inline-flex flex-wrap gap-x-2 gap-y-1'>
                          {group.permissionSets.map((key) => (
                            <PermissionSetName
                              key={key}
                              permissionSet={
                                permissionSets.find(
                                  (set) => set.key === key,
                                ) ?? {
                                  key,
                                  title: null,
                                  exists: true,
                                }
                              }
                            />
                          ))}
                        </span>
                      ) : (
                        t('settings.test.noSets')
                      )}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className='mt-1 text-sm text-muted-foreground'>
                  {t('settings.none')}
                </p>
              )}
            </div>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}

/** A permission set as the details page names it: its title, with its key, and whether it exists. */
function PermissionSetName({
  permissionSet,
}: {
  readonly permissionSet: LdapSettingsView['permissionSets'][number];
}): ReactElement {
  const { t } = useTranslation(AUTH_LDAP_NAMESPACE);
  const { t: translate } = useTranslation(
    typeof permissionSet.title === 'object' && permissionSet.title
      ? permissionSet.title.ns
      : AUTH_LDAP_NAMESPACE,
  );
  const title =
    typeof permissionSet.title === 'string'
      ? permissionSet.title
      : permissionSet.title
        ? translate(permissionSet.title.key)
        : undefined;
  return (
    <span>
      {title && title !== permissionSet.key ? `${title} ` : null}
      <Code>{permissionSet.key}</Code>
      {permissionSet.exists ? null : (
        <span className='ml-1 font-medium text-destructive'>
          {t('settings.groups.missingSet')}
        </span>
      )}
    </span>
  );
}

/**
 * System settings › Authentication › LDAP / Active Directory: the effective LDAP settings, the problems to fix and the
 * connection test. Read-only, like the Authentication page: the settings change through configuration.
 */
export function LdapSettingsContent(): ReactElement {
  const { t } = useTranslation(AUTH_LDAP_NAMESPACE);
  // The parent keeps the name the Authentication page has in the settings menu.
  const { t: tAuthentication } = useTranslation(
    '@nocobase/app-plugin-authentication',
  );
  // The route is registered on its own beside Authentication, so only the address says which page it is under.
  const { pathname: parent } = useResolvedPath('..', { relative: 'path' });
  useNavigationSelection(AUTHENTICATION_SETTINGS_ROUTE_ID);
  usePageBreadcrumb([
    {
      label: tAuthentication('settings.title'),
      to: parent,
    },
    { label: t('settings.title') },
  ]);
  const settings = useLdapSettings();
  const issueText = useIssueText();
  const yesNo = (value: boolean): string =>
    value ? t('settings.yes') : t('settings.no');
  const list = (values: readonly string[]): ReactNode =>
    values.length ? (
      <span className='flex flex-wrap gap-1'>
        {values.map((value) => (
          <Code key={value}>{value}</Code>
        ))}
      </span>
    ) : (
      t('settings.none')
    );

  const data = settings.data;
  const hasErrors = Boolean(
    data?.issues.some((issue) => issue.level === 'error'),
  );
  const setList = (keys: readonly string[]): ReactNode =>
    keys.length ? (
      <span className='inline-flex flex-wrap gap-x-2 gap-y-1'>
        {keys.map((key) => (
          <PermissionSetName
            key={key}
            permissionSet={
              data?.permissionSets.find((set) => set.key === key) ?? {
                key,
                title: null,
                exists: true,
              }
            }
          />
        ))}
      </span>
    ) : (
      t('settings.none')
    );
  return (
    <section className='w-full space-y-4 p-4 sm:space-y-6 sm:p-6 md:p-8'>
      <header>
        <div className='flex flex-wrap items-center gap-2'>
          <h1 className='font-heading text-2xl font-semibold tracking-[-0.035em] max-md:py-0.5 max-md:text-xl'>
            {t('settings.title')}
          </h1>
          {data ? (
            <Badge
              variant={
                hasErrors ? 'destructive' : data.enabled ? 'default' : 'outline'
              }
            >
              {data.enabled
                ? hasErrors
                  ? t('settings.enabledWithErrors')
                  : t('settings.enabled')
                : t('settings.disabled')}
            </Badge>
          ) : null}
        </div>
        <p className='mt-1 max-w-3xl text-sm leading-6 text-muted-foreground sm:mt-2'>
          {t('settings.description')}
        </p>
      </header>
      {settings.isPending ? <Spinner /> : null}
      {settings.error ? (
        <div role='alert' className='flex items-center gap-3 text-sm'>
          <span className='text-destructive'>{t('settings.loadError')}</span>
          <Button size='sm' variant='outline' onClick={settings.refetch}>
            {t('settings.retry')}
          </Button>
        </div>
      ) : null}
      {data ? (
        <>
          {data.issues.length ? (
            <div
              role='alert'
              className='rounded-xl border border-amber-500/40 bg-amber-500/5 px-4 py-3 text-sm'
            >
              <p className='flex items-center gap-2 font-medium'>
                <TriangleAlertIcon aria-hidden className='size-4' />
                {data.issues.some((issue) => issue.level === 'error')
                  ? t('settings.issues')
                  : t('settings.warnings')}
              </p>
              <ul className='mt-2 list-disc space-y-1 pl-6'>
                {data.issues.map((issue) => (
                  <li key={`${issue.path}:${issue.code}:${issue.message}`}>
                    <Code>{`ldap.${issue.path}`}</Code> {issueText(issue)}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          {data.enabled && !data.endpointInstalled ? (
            <p
              role='status'
              className='rounded-xl border border-amber-500/40 bg-amber-500/5 px-4 py-3 text-sm'
            >
              {t('settings.endpointMissing')}
            </p>
          ) : null}
          <Section title={t('settings.connection.title')}>
            <Row label={t('settings.connection.servers')}>
              {list(data.urls)}
            </Row>
            <Row label={t('settings.connection.encryption')}>
              {data.urls.some((url) => url.toLowerCase().startsWith('ldaps://'))
                ? t('settings.connection.ldaps')
                : data.startTls
                  ? t('settings.connection.startTls')
                  : t('settings.connection.unencrypted')}
              {data.allowInsecureTransport ? (
                <span className='mt-1 block font-medium text-destructive'>
                  {t('settings.connection.insecureAllowed')}
                </span>
              ) : null}
            </Row>
            <Row label={t('settings.connection.certificate')}>
              {!data.tls.rejectUnauthorized
                ? t('settings.connection.notVerified')
                : data.tls.caConfigured
                  ? t('settings.connection.verifiedWithCa')
                  : t('settings.connection.verified')}
            </Row>
            <Row label={t('settings.connection.clientCertificate')}>
              {data.tls.clientCertificateConfigured
                ? t('settings.connection.clientCertificateSet')
                : t('settings.none')}
            </Row>
            <Row label={t('settings.connection.serviceAccount')}>
              {data.bindDn ? (
                <>
                  <Code>{data.bindDn}</Code>{' '}
                  <span className='text-muted-foreground'>
                    (
                    {data.bindPasswordConfigured
                      ? t('settings.connection.passwordSet')
                      : t('settings.connection.passwordMissing')}
                    )
                  </span>
                </>
              ) : (
                t('settings.connection.anonymous')
              )}
            </Row>
            <Row label={t('settings.connection.timeouts')}>
              {t('settings.connection.timeoutValue', {
                connect: data.connectTimeout,
                operation: data.timeout,
                deadline: data.deadline,
              })}
            </Row>
          </Section>
          <Section title={t('settings.users.title')}>
            {data.userDnTemplate ? (
              <Row label={t('settings.users.dnTemplate')}>
                <Code>{data.userDnTemplate}</Code>
              </Row>
            ) : (
              <>
                <Row label={t('settings.users.searchBase')}>
                  <Code>{data.userSearch.base}</Code>
                </Row>
                <Row label={t('settings.users.filter')}>
                  <Code>{data.userSearch.filter}</Code>
                </Row>
              </>
            )}
            <Row label={t('settings.users.idAttribute')}>
              <Code>{data.attributes.id}</Code>
            </Row>
            <Row label={t('settings.users.attributes')}>
              {list(
                [
                  data.attributes.username,
                  data.attributes.email,
                  data.attributes.name,
                  data.attributes.phone,
                ].filter((value): value is string => Boolean(value)),
              )}
            </Row>
            <Row label={t('settings.users.autoCreate')}>
              {yesNo(data.users.autoCreate)}
            </Row>
            <Row label={t('settings.users.linkExisting')}>
              {list(data.users.linkExistingBy)}
            </Row>
            <Row label={t('settings.users.syncName')}>
              {yesNo(data.users.syncName)}
            </Row>
            <Row label={t('settings.users.syncEmail')}>
              {yesNo(data.users.syncEmail)}
            </Row>
            <Row label={t('settings.users.defaultPermissionSets')}>
              {setList(data.users.defaultPermissionSets)}
            </Row>
          </Section>
          <Section title={t('settings.groups.title')}>
            <Row label={t('settings.groups.mode')}>
              {t(`settings.groups.modes.${data.groups.mode}`, {
                attribute: data.groups.attribute,
              })}
            </Row>
            <Row label={t('settings.groups.nested')}>
              {yesNo(data.groups.nested)}
            </Row>
            <Row label={t('settings.groups.matchByName')}>
              {yesNo(data.groups.matchByName)}
            </Row>
            <Row label={t('settings.groups.mappings')}>
              {data.groups.mappings.length ? (
                <ul className='grid gap-1'>
                  {data.groups.mappings.map((mapping) => (
                    <li key={mapping.group}>
                      <Code>{mapping.group}</Code> →{' '}
                      {setList(mapping.permissionSets)}
                    </li>
                  ))}
                </ul>
              ) : (
                t('settings.none')
              )}
            </Row>
          </Section>
          <LdapConnectionTest permissionSets={data.permissionSets} />
        </>
      ) : null}
    </section>
  );
}
