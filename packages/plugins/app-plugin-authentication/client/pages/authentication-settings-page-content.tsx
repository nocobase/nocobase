import { pageAccess } from '@nocobase/authorization/core/access';
import {
  CheckIcon,
  CircleCheckIcon,
  EyeOffIcon,
  TriangleAlertIcon,
  XIcon,
} from 'lucide-react';
import type { ReactElement, ReactNode } from 'react';
import { Link } from 'react-router';
import { useService } from '@nocobase/app-client';
import { useLocale } from '@nocobase/i18n/client';
import { Button } from '../components/ui/button.js';
import { usePermission } from '../permissions.js';
import { authenticationClientSettingsToken } from '../tokens.js';
import { providerEntries, signInEntryName } from './sign-in-entries.js';
import {
  type AuthenticationSettings,
  type AuthenticationSignInMethod,
  type ConfigOrigin,
} from '../settings/data.js';
import {
  HowToChange,
  Panel,
  SettingHeader,
  SettingRow,
  SourceBadge,
  StatusBadge,
} from './shared.js';
import { useAuthenticationTranslation, useDuration } from './i18n.js';
import type { Tab } from './use-authentication-settings-page.js';
/**
 * The guide each built-in method links to, relative to this page: while it is not configured, and for single sign-on
 * and social sign-in also once it is, since another provider can always be added.
 */
const GUIDE_PATHS: Record<
  NonNullable<AuthenticationSignInMethod['guide']>,
  string
> = {
  sso: 'sso?type=sso',
  social: 'sso?type=social',
  twoFactor: 'two-factor',
  passkey: 'passkey',
};

const ADDS_PROVIDERS: ReadonlySet<AuthenticationSignInMethod['guide']> =
  new Set(['sso', 'social']);

const READ_USERS = pageAccess('settings.users');

const ISSUE_TABS: Record<
  AuthenticationSettings['issues'][number]['code'],
  Tab
> = {
  passwordResetUnavailable: 'password',
  publicOriginMissing: 'password',
  registrationFeedback: 'registration',
};
/** Links configuration warnings to their settings tab. */
export function Issues({
  settings,
  onOpen,
}: {
  readonly settings: AuthenticationSettings;
  readonly onOpen: (tab: Tab) => void;
}): ReactElement | null {
  const { t } = useAuthenticationTranslation();
  if (!settings.issues.length) return null;
  return (
    <div
      role='status'
      className='rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-900 dark:text-amber-200'
    >
      <div className='flex items-center gap-2 font-semibold'>
        <TriangleAlertIcon className='size-4' aria-hidden />
        {t('settings.issues.title', { count: settings.issues.length })}
      </div>
      <ul className='mt-2 space-y-1.5'>
        {settings.issues.map((issue) => (
          <li
            key={issue.code}
            className='flex flex-wrap items-baseline gap-x-2'
          >
            <span>{t(`settings.issues.${issue.code}`)}</span>
            <button
              type='button'
              className='font-medium underline underline-offset-2'
              onClick={() => onOpen(ISSUE_TABS[issue.code])}
            >
              {t('settings.issues.view')}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function methodText(
  t: ReturnType<typeof useAuthenticationTranslation>['t'],
  text: AuthenticationSignInMethod['title'] | undefined,
): string {
  return text
    ? t(text.key, { ns: text.ns, defaultValue: text.defaultValue })
    : '';
}

/** Shows the configured sign-in methods and their guides. */
export function MethodsTab({
  settings,
}: {
  readonly settings: AuthenticationSettings;
}): ReactElement {
  const { t } = useAuthenticationTranslation();
  const { locale } = useLocale();
  const page = settings.signInPage;
  const declared = useService(authenticationClientSettingsToken);
  const providers = providerEntries(
    settings.methods,
    declared.signInButtons,
    declared.signInMethods,
  );
  const entryName = (method: AuthenticationSignInMethod): string =>
    signInEntryName(method.entryLabel, locale) ??
    methodText(t, method.entryTitle ?? method.title);
  const shown: ReactElement[] = [];
  const hidden: ReactElement[] = [];
  const entry = (
    key: string,
    on: boolean,
    label: ReactNode,
    note?: string,
  ): void => {
    (on ? shown : hidden).push(
      <Entry key={key} on={on} note={note}>
        {label}
      </Entry>,
    );
  };
  entry('password', page.password, t('settings.signInPage.password'));
  entry('signUp', page.signUp, t('settings.signInPage.signUp'));
  entry(
    'forgotPassword',
    page.forgotPassword,
    t('settings.signInPage.forgotPassword'),
  );
  for (const method of providers.methods)
    entry(`method-${method.id}`, true, entryName(method));
  if (providers.shown.length)
    entry(
      'providers',
      true,
      t('settings.signInPage.providers', {
        names: providers.shown.join(', '),
      }),
    );
  for (const method of providers.notRendered)
    entry(
      `method-${method.id}`,
      false,
      entryName(method),
      `${t('settings.signInPage.notRendered')} · signInMethods: ${method.id}`,
    );
  if (providers.withoutButton.length)
    entry(
      'withoutButton',
      false,
      t('settings.signInPage.providers', {
        names: providers.withoutButton.join(', '),
      }),
      t('settings.signInPage.noButton'),
    );
  if (
    !providers.shown.length &&
    !providers.withoutButton.length &&
    !providers.methods.length &&
    !providers.notRendered.length
  )
    entry('noProviders', false, t('settings.signInPage.noProviders'));
  return (
    <>
      <Panel title={t('settings.signInPage.title')}>
        <div data-testid='sign-in-page-entries'>
          <EntryGroup
            testId='sign-in-page-shown'
            icon={
              <CircleCheckIcon
                className='size-4 text-(--status-success)'
                aria-hidden
              />
            }
            label={t('settings.signInPage.shown')}
          >
            {shown.length ? (
              shown
            ) : (
              <span className='text-sm text-muted-foreground'>—</span>
            )}
          </EntryGroup>
          {hidden.length ? (
            <EntryGroup
              testId='sign-in-page-hidden'
              icon={
                <EyeOffIcon
                  className='size-4 text-muted-foreground'
                  aria-hidden
                />
              }
              label={t('settings.signInPage.notShown')}
            >
              {hidden}
            </EntryGroup>
          ) : null}
        </div>
      </Panel>
      <Panel title={t('settings.methods.title')}>
        <div className='hidden gap-4 border-b bg-muted/40 px-4 py-2 text-xs font-semibold text-muted-foreground lg:grid lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1.2fr)_8rem_9rem_7rem]'>
          <div>{t('settings.columns.method')}</div>
          <div>{t('settings.columns.config')}</div>
          <div>{t('settings.columns.status')}</div>
          <div>{t('settings.columns.source')}</div>
          <div />
        </div>
        {settings.methods.map((method) => (
          <div
            key={method.id}
            data-testid={`sign-in-method-${method.id}`}
            className='grid gap-2 border-t px-4 py-3 first:border-t-0 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1.2fr)_8rem_9rem_7rem] lg:items-center lg:gap-4'
          >
            <div className='min-w-0'>
              <div className='text-sm font-medium'>
                {methodText(t, method.title)}
              </div>
              {method.description ? (
                <div className='text-xs text-muted-foreground'>
                  {methodText(t, method.description)}
                </div>
              ) : null}
              {method.providers.length ? (
                <div className='mt-1 text-xs text-muted-foreground'>
                  {method.providers.join(', ')}
                </div>
              ) : null}
              {method.incompleteProviders?.map((provider) => (
                <div
                  key={provider.id}
                  className='mt-1 flex items-start gap-1 text-xs text-amber-700 dark:text-amber-300'
                >
                  <TriangleAlertIcon
                    className='mt-0.5 size-3 shrink-0'
                    aria-hidden
                  />
                  <span>
                    {t('settings.methods.missingSettings', {
                      provider: provider.id,
                      settings: provider.missing.join(', '),
                    })}
                  </span>
                </div>
              ))}
            </div>
            <div className='min-w-0'>
              {method.config ? (
                <code className='rounded bg-muted px-1.5 py-0.5 text-xs break-words'>
                  {method.config}
                </code>
              ) : null}
              {method.configNote ? (
                <span className='ml-1.5 text-xs text-muted-foreground'>
                  + {methodText(t, method.configNote)}
                </span>
              ) : null}
            </div>
            <div className='flex flex-wrap items-center gap-2 lg:contents'>
              <div>
                <StatusBadge
                  on={method.status === 'enabled'}
                  tone={method.status === 'incomplete' ? 'warning' : 'muted'}
                >
                  {t(`settings.status.${method.status}`)}
                </StatusBadge>
              </div>
              <div>
                {method.origin ? (
                  <SourceBadge origin={method.origin} />
                ) : (
                  <span className='text-muted-foreground'>—</span>
                )}
              </div>
            </div>
            <div className='lg:text-right'>
              {method.detailsPath ? (
                <Button
                  size='sm'
                  variant='outline'
                  render={<Link to={method.detailsPath} />}
                  nativeButton={false}
                >
                  {t('settings.methods.details')}
                </Button>
              ) : method.guide &&
                (method.status === 'notConfigured' ||
                  ADDS_PROVIDERS.has(method.guide)) ? (
                <Button
                  size='sm'
                  variant='outline'
                  render={<Link to={GUIDE_PATHS[method.guide]} />}
                  nativeButton={false}
                >
                  {method.status === 'enabled'
                    ? t('settings.methods.addProvider')
                    : t('settings.methods.howToEnable')}
                </Button>
              ) : null}
            </div>
          </div>
        ))}
      </Panel>
      <ul className='list-disc space-y-1 pl-5 text-sm text-muted-foreground'>
        <li>{t('settings.methods.noteRedeploy')}</li>
        <li>{t('settings.methods.noteUsers')}</li>
      </ul>
    </>
  );
}

/** One row of the sign-in page contents: shown or not shown, and its entries. */
function EntryGroup({
  testId,
  icon,
  label,
  children,
}: {
  readonly testId: string;
  readonly icon: ReactNode;
  readonly label: ReactNode;
  readonly children: ReactNode;
}): ReactElement {
  return (
    <div
      data-testid={testId}
      className='grid gap-2 border-t px-4 py-3 first:border-t-0 sm:grid-cols-[8rem_minmax(0,1fr)] sm:items-start sm:gap-4'
    >
      <div className='flex items-center gap-1.5 text-sm font-medium sm:pt-1'>
        {icon}
        {label}
      </div>
      <div className='flex flex-wrap gap-2'>{children}</div>
    </div>
  );
}

/** An entry of the sign-in page: solid while shown, dashed and muted with the reason while configured but not shown. */
function Entry({
  on,
  note,
  children,
}: {
  readonly on: boolean;
  /** Why a configured entry is not shown. */
  readonly note?: string;
  readonly children: ReactNode;
}): ReactElement {
  return (
    <span
      data-testid='sign-in-page-entry'
      className={
        on
          ? 'rounded-full border border-(--status-success)/30 bg-(--status-success-background) px-3 py-0.5 text-sm'
          : 'rounded-full border border-dashed px-3 py-0.5 text-sm text-muted-foreground'
      }
    >
      {children}
      {note ? <span className='text-xs'> · {note}</span> : null}
    </span>
  );
}

function yesNo(
  t: ReturnType<typeof useAuthenticationTranslation>['t'],
  value: boolean,
): string {
  return value ? t('settings.yes') : t('settings.no');
}

/**
 * A YAML snippet, with a note for each value an environment variable sets, which `config.yml` cannot override. Its
 * comments are translated; its keys and values are configuration and stay as they are.
 */
function snippet(
  t: ReturnType<typeof useAuthenticationTranslation>['t'],
  yaml: string,
  origins: readonly (ConfigOrigin | undefined)[],
): string {
  const variables = origins.filter(
    (origin): origin is ConfigOrigin => origin?.env !== undefined,
  );
  return [
    '# config.yml',
    yaml,
    ...variables.map(
      (origin) =>
        `# ${t('settings.snippet.setByEnv', { path: origin.path, env: origin.env })}`,
    ),
  ].join('\n');
}

/** Shows the registration policy and its configuration sources. */
export function RegistrationTab({
  settings,
}: {
  readonly settings: AuthenticationSettings;
}): ReactElement {
  const { t } = useAuthenticationTranslation();
  const registration = settings.registration;
  const usersVisible = usePermission(READ_USERS);
  return (
    <>
      <Panel title={t('settings.registration.title')}>
        <SettingHeader />
        <SettingRow
          label={t('settings.registration.selfSignUp')}
          hint={t('settings.registration.selfSignUpHint')}
          value={
            <StatusBadge on={registration.selfSignUp.value}>
              {registration.selfSignUp.value
                ? t('settings.registration.allowed')
                : t('settings.registration.notAllowed')}
            </StatusBadge>
          }
          origin={registration.selfSignUp.origin}
        />
        <SettingRow
          label={t('settings.registration.autoSignIn')}
          value={yesNo(t, registration.autoSignIn.value)}
          origin={registration.autoSignIn.origin}
        />
        <SettingRow
          label={t('settings.registration.requireEmailVerification')}
          hint={t('settings.registration.requireEmailVerificationHint')}
          value={
            registration.requireEmailVerification.value
              ? t('settings.registration.required')
              : t('settings.registration.notRequired')
          }
          origin={registration.requireEmailVerification.origin}
        />
        <HowToChange
          snippet={snippet(
            t,
            [
              'auth:',
              '  emailAndPassword:',
              `    disableSignUp: true # ${t('settings.snippet.invitationOnly')}`,
              '    autoSignIn: true',
              `    requireEmailVerification: false # ${t('settings.snippet.needsMailer')}`,
            ].join('\n'),
            [
              registration.selfSignUp.origin,
              registration.autoSignIn.origin,
              registration.requireEmailVerification.origin,
            ],
          )}
        />
      </Panel>
      <Panel
        title={t('settings.registration.invite')}
        actions={
          // Only for those who may open User management.
          usersVisible ? (
            <Button
              size='sm'
              variant='outline'
              render={<Link to='/settings/users' />}
              nativeButton={false}
            >
              {t('settings.registration.inviteAction')}
            </Button>
          ) : undefined
        }
      >
        <p className='px-4 py-3 text-sm text-muted-foreground'>
          {t('settings.registration.inviteDescription')}
        </p>
      </Panel>
      <ul className='list-disc space-y-1 pl-5 text-sm text-muted-foreground'>
        <li>{t('settings.registration.noteDisable')}</li>
        <li>{t('settings.registration.noteFeedback')}</li>
      </ul>
    </>
  );
}

/** Shows the effective password policy and recovery configuration. */
export function PasswordTab({
  settings,
}: {
  readonly settings: AuthenticationSettings;
}): ReactElement {
  const { t } = useAuthenticationTranslation();
  const duration = useDuration();
  const { password, passwordReset: reset, app } = settings;
  const sender = reset.sender;
  const senderName =
    sender.kind === 'mailer'
      ? t('settings.reset.senderMailer', { name: sender.mailer })
      : sender.kind === 'inline'
        ? t('settings.reset.senderInline', { provider: sender.provider ?? '' })
        : t(`settings.reset.sender_${sender.kind}`);
  const mailer =
    sender.kind === 'mailer' && sender.mailer ? sender.mailer : 'system';
  return (
    <>
      <Panel title={t('settings.password.title')}>
        <SettingHeader />
        <SettingRow
          label={t('settings.password.length')}
          value={t('settings.password.lengthValue', {
            min: password.minLength.value,
            max: password.maxLength.value,
          })}
          origin={password.minLength.origin}
        />
        {password.username ? (
          <SettingRow
            label={t('settings.password.username')}
            value={t('settings.password.usernameValue', {
              min: password.username.minLength,
              max: password.username.maxLength,
            })}
            origin={password.username.origin}
          />
        ) : null}
        <HowToChange
          snippet={snippet(
            t,
            [
              'auth:',
              '  emailAndPassword:',
              '    minPasswordLength: 10',
              '    maxPasswordLength: 128',
            ].join('\n'),
            [
              password.minLength.origin,
              password.maxLength.origin,
              password.username?.origin,
            ],
          )}
        />
      </Panel>
      <Panel
        title={t('settings.reset.title')}
        meta={
          <StatusBadge on={reset.available} tone='warning'>
            {reset.available
              ? t('settings.status.enabled')
              : t('settings.reset.off')}
          </StatusBadge>
        }
      >
        <div className='space-y-3 px-4 py-3'>
          {reset.customSender ? (
            <p className='text-sm'>{t('settings.reset.custom')}</p>
          ) : (
            <ul className='space-y-3'>
              <Check
                ok={reset.enabled.value === true}
                title={t('settings.reset.enabled')}
                detail={
                  <>
                    <code className='rounded bg-muted px-1.5 py-0.5 text-xs'>
                      auth.passwordReset.enabled
                    </code>{' '}
                    {reset.enabled.value === null
                      ? t('settings.reset.notSet')
                      : String(reset.enabled.value)}
                  </>
                }
                origin={reset.enabled.origin}
              />
              <Check
                ok={sender.configured}
                title={t('settings.reset.sender')}
                detail={senderName}
                origin={sender.origin}
              />
              <Check
                ok={reset.publicOrigin}
                title={t('settings.reset.publicOrigin')}
                detail={
                  <>
                    <code className='rounded bg-muted px-1.5 py-0.5 text-xs'>
                      app.publicOrigin
                    </code>{' '}
                    {app.publicOrigin.value ??
                      t('settings.reset.publicOriginMissing')}
                  </>
                }
                origin={app.publicOrigin.origin}
              />
            </ul>
          )}
          <p
            className={
              reset.available
                ? 'rounded-lg bg-emerald-500/10 px-3 py-2 text-sm text-emerald-900 dark:text-emerald-200'
                : 'rounded-lg bg-amber-500/10 px-3 py-2 text-sm text-amber-900 dark:text-amber-200'
            }
          >
            {reset.available
              ? t('settings.reset.availableNote')
              : t('settings.reset.unavailableNote')}
          </p>
        </div>
        <SettingRow
          label={t('settings.reset.tokenExpiresIn')}
          hint={t('settings.reset.tokenExpiresInHint')}
          value={duration(reset.tokenExpiresIn.value)}
          origin={reset.tokenExpiresIn.origin}
        />
        <HowToChange
          snippet={snippet(
            t,
            [
              'app:',
              '  publicOrigin: https://apps.example.com',
              'auth:',
              '  passwordReset:',
              '    enabled: true',
              `    mailer: ${mailer}`,
              '  emailAndPassword:',
              `    resetPasswordTokenExpiresIn: 3600 # ${t('settings.snippet.seconds', { duration: duration(3600) })}`,
            ].join('\n'),
            [
              reset.enabled.origin,
              app.publicOrigin.origin,
              sender.origin,
              reset.tokenExpiresIn.origin,
            ],
          )}
        />
      </Panel>
      <ul className='list-disc space-y-1 pl-5 text-sm text-muted-foreground'>
        <li>{t('settings.reset.noteRateLimit')}</li>
        <li>{t('settings.reset.noteSessions')}</li>
      </ul>
    </>
  );
}

function Check({
  ok,
  title,
  detail,
  origin,
}: {
  readonly ok: boolean;
  readonly title: ReactNode;
  readonly detail: ReactNode;
  readonly origin?: ConfigOrigin;
}): ReactElement {
  const { t } = useAuthenticationTranslation();
  return (
    <li className='flex items-start gap-3'>
      <span
        className={
          ok
            ? 'mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
            : 'mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-amber-500/10 text-amber-700 dark:text-amber-300'
        }
      >
        {ok ? (
          <CheckIcon
            className='size-3.5'
            aria-label={t('settings.check.met')}
          />
        ) : (
          <XIcon
            className='size-3.5'
            aria-label={t('settings.check.missing')}
          />
        )}
      </span>
      <div className='min-w-0 flex-1'>
        <div className='text-sm font-medium'>{title}</div>
        <div className='text-xs break-words text-muted-foreground'>
          {detail}
        </div>
      </div>
      {origin ? <SourceBadge origin={origin} /> : null}
    </li>
  );
}

/** Shows sign-in session and cookie settings. */
export function SessionTab({
  settings,
}: {
  readonly settings: AuthenticationSettings;
}): ReactElement {
  const { t } = useAuthenticationTranslation();
  const duration = useDuration();
  const { session, security } = settings;
  const keys = security.signingKeys;
  const older = keys.versions.filter(
    (version) => version !== keys.currentVersion,
  ).length;
  return (
    <>
      <Panel title={t('settings.session.title')}>
        <SettingHeader />
        <SettingRow
          label={t('settings.session.expiresIn')}
          hint={t('settings.session.expiresInHint')}
          value={duration(session.expiresIn.value)}
          origin={session.expiresIn.origin}
        />
        <SettingRow
          label={t('settings.session.updateAge')}
          value={t('settings.session.updateAgeValue', {
            duration: duration(session.updateAge.value),
          })}
          origin={session.updateAge.origin}
        />
        <SettingRow
          label={t('settings.session.storage')}
          hint={t('settings.session.storageHint')}
          value={t(`settings.session.storage_${session.storage.value}`)}
          origin={session.storage.origin}
        />
        <SettingRow
          label={t('settings.session.cookieCache')}
          hint={t('settings.session.cookieCacheHint')}
          value={yesNo(t, session.cookieCache.value)}
          origin={session.cookieCache.origin}
        />
        <SettingRow
          label={t('settings.session.cookie')}
          value={[
            session.cookie.secure
              ? t('settings.session.httpsOnly')
              : t('settings.session.httpAndHttps'),
            `SameSite=${session.cookie.sameSite[0]?.toUpperCase() ?? ''}${session.cookie.sameSite.slice(1)}`,
            ...(session.cookie.httpOnly ? ['HttpOnly'] : []),
          ].join(' · ')}
          origin={session.cookie.origin}
        />
        <HowToChange
          snippet={snippet(
            t,
            [
              'auth:',
              '  session:',
              `    expiresIn: 604800 # ${t('settings.snippet.seconds', { duration: duration(604_800) })}`,
              `    updateAge: 86400 # ${t('settings.snippet.seconds', { duration: duration(86_400) })}`,
            ].join('\n'),
            [session.expiresIn.origin, session.updateAge.origin],
          )}
        />
      </Panel>
      <Panel title={t('settings.security.title')}>
        <SettingHeader />
        <SettingRow
          label={t('settings.security.signingKeys')}
          hint={t('settings.security.signingKeysHint')}
          value={
            keys.kind === 'authSecret'
              ? t('settings.security.keys_authSecret')
              : t(`settings.security.keys_${keys.kind}`, {
                  version: keys.currentVersion ?? '—',
                  count: older,
                })
          }
          origin={keys.origin}
        />
        <SettingRow
          label={t('settings.security.oauthTokens')}
          value={
            security.encryptOAuthTokens.value
              ? t('settings.security.encrypted')
              : t('settings.security.notEncrypted')
          }
          origin={security.encryptOAuthTokens.origin}
        />
        <SettingRow
          label={t('settings.security.rateLimit')}
          value={
            security.rateLimit.enabled
              ? t('settings.security.rateLimitOn', {
                  max: security.rateLimit.max,
                  window: duration(security.rateLimit.window),
                })
              : t('settings.security.rateLimitOff')
          }
          origin={security.rateLimit.origin}
        />
        <HowToChange
          snippet={snippet(
            t,
            [
              'auth:',
              '  rateLimit:',
              '    enabled: true',
              '    window: 10',
              '    max: 100',
            ].join('\n'),
            [security.rateLimit.origin],
          )}
          note={t('settings.security.keysNote')}
        />
      </Panel>
      <Panel title={t('settings.blocked.title')}>
        <dl className='grid gap-x-4 gap-y-2 px-4 py-3 text-sm sm:grid-cols-[10rem_1fr]'>
          <dt className='font-medium'>{t('settings.blocked.disabled')}</dt>
          <dd className='text-muted-foreground'>
            {t('settings.blocked.disabledDescription')}
          </dd>
          <dt className='font-medium'>{t('settings.blocked.service')}</dt>
          <dd className='text-muted-foreground'>
            {t('settings.blocked.serviceDescription')}
          </dd>
        </dl>
      </Panel>
    </>
  );
}
