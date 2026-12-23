import { pageAccess } from '@nocobase/authorization/core/access';
import { TriangleAlertIcon } from 'lucide-react';
import { useState, type ReactElement, type ReactNode } from 'react';
import { Link } from 'react-router';
import { useService } from '@nocobase/app-client';
import { useLocale } from '@nocobase/i18n/client';
import { cn } from 'cn';
import { Badge } from '../components/ui/badge.js';
import { Button } from '../components/ui/button.js';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../components/ui/table.js';
import { isAppPath } from '../app-path.js';
import { usePermission } from '../permissions.js';
import { authenticationClientSettingsToken } from '../tokens.js';
import { useAuthenticatorList } from '../settings/authenticators.js';
import { AuthenticatorFormDialog } from './authenticator-form-dialog.js';
import { providerEntries, signInEntryName } from './sign-in-entries.js';
import {
  useSignInEntries,
  type AuthenticationSettings,
  type AuthenticationSignInMethod,
  type InvitationSenderDescription,
} from '../settings/data.js';
import { SettingsLoadError, StatusBadge } from './shared.js';
import {
  ChoiceSetting,
  DurationSetting,
  NumberSetting,
  SettingsForm,
  SwitchSetting,
  type SettingsEditor,
} from './settings-editor.js';
import { canEditSettings, hasNoMailSender, LIMITS } from './settings-form.js';
import { SettingsCard, SettingsRow } from './settings-rows.js';
import { useAuthenticationTranslation, useDuration } from './i18n.js';
import type { Tab } from './use-authentication-settings-page.js';
/**
 * The guide each built-in method links to, relative to this page: while it is not on, and for single sign-on and
 * social sign-in also once it is, since they take several providers.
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

const TAKES_PROVIDERS: ReadonlySet<AuthenticationSignInMethod['guide']> =
  new Set(['sso', 'social']);

const READ_USERS = pageAccess('settings.users');
const READ_NOTIFICATIONS = pageAccess('settings.notifications');

/**
 * Leads to System settings › Notifications with the dialog adding an email channel open, for those who may open it:
 * the email channel created there is the application mailer these emails are sent through. Those who may not open it
 * read that no mail sender is configured.
 */
function AddMailChannelLink(): ReactElement {
  const { t } = useAuthenticationTranslation();
  if (!usePermission(READ_NOTIFICATIONS))
    return (
      <span className='text-muted-foreground'>
        {t('settings.reset.sender_none')}
      </span>
    );
  return (
    <Link
      className='text-sm text-primary underline-offset-4 hover:underline'
      to='/settings/notifications?add=email'
    >
      {t('settings.reset.addMailChannel')}
    </Link>
  );
}

/** The tab and the setting each problem's "View" moves to. */
const ISSUE_TARGETS: Record<
  AuthenticationSettings['issues'][number]['code'],
  { readonly tab: Tab; readonly setting: string }
> = {
  passwordResetUnavailable: {
    tab: 'password',
    setting: 'passwordResetUnavailable',
  },
  publicOriginMissing: { tab: 'password', setting: 'publicOriginMissing' },
  registrationFeedback: { tab: 'registration', setting: 'autoSignIn' },
};
/** Links configuration warnings to their settings tab. */
export function Issues({
  settings,
  onOpen,
}: {
  readonly settings: AuthenticationSettings;
  /** Opens the tab and moves to the setting (its `data-setting`) the problem is about. */
  readonly onOpen: (tab: Tab, setting: string) => void;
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
              onClick={() =>
                onOpen(
                  ISSUE_TARGETS[issue.code].tab,
                  ISSUE_TARGETS[issue.code].setting,
                )
              }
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

/** Shows the sign-in methods, edits the authenticators behind them and links their guides. */
export function MethodsTab({
  settings,
  onReload = () => undefined,
}: Pick<SettingsTabProps, 'settings' | 'onReload'>): ReactElement {
  const { t } = useAuthenticationTranslation();
  const { locale } = useLocale();
  const page = settings.signInPage;
  const declared = useService(authenticationClientSettingsToken);
  const signIn = useSignInEntries();
  const list = useAuthenticatorList();
  const [editing, setEditing] = useState<string>();
  const edited = list.data?.data.find(({ name }) => name === editing);
  const providers = providerEntries(
    settings.methods,
    declared.signInButtons,
    declared.signInMethods,
    signIn.data?.map(({ name, provider }) => provider ?? name),
  );
  const providerNames = (ids: readonly string[]): string =>
    ids
      .map(
        (id) =>
          signIn.data?.find(({ name, provider }) => (provider ?? name) === id)
            ?.label ?? id,
      )
      .join(', ');
  const entryName = (method: AuthenticationSignInMethod): string =>
    signInEntryName(method.entryLabel, locale) ??
    methodText(t, method.entryTitle ?? method.title);
  return (
    <>
      <div className='overflow-hidden rounded-lg border'>
        <Table>
          <TableHeader className='bg-muted/40'>
            <TableRow className='hover:bg-transparent'>
              <TableHead className={HEAD}>
                {t('settings.columns.method')}
              </TableHead>
              <TableHead className={HEAD}>
                {t('settings.columns.config')}
              </TableHead>
              <TableHead className={HEAD}>
                {t('settings.columns.status')}
              </TableHead>
              <TableHead className={cn(HEAD, 'w-px')}>
                {t('settings.columns.actions')}
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {settings.methods.map((method) => (
              <TableRow
                key={method.id}
                data-testid={`sign-in-method-${method.id}`}
              >
                <TableCell className={cn(CELL, 'min-w-48')}>
                  <p className='font-medium'>{methodText(t, method.title)}</p>
                  {method.description ? (
                    <p className='text-xs text-muted-foreground'>
                      {methodText(t, method.description)}
                    </p>
                  ) : null}
                  {method.providers.length ? (
                    <p className='text-xs text-muted-foreground'>
                      {method.providers.join(', ')}
                    </p>
                  ) : null}
                  {method.incompleteProviders?.map((provider) => (
                    <p
                      key={provider.id}
                      className='mt-1 flex items-start gap-1 text-xs text-(--status-warning)'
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
                    </p>
                  ))}
                  {method.failedAuthenticators?.map(({ name, message }) => (
                    <p
                      key={name}
                      className='mt-1 flex max-w-md items-center gap-1 text-xs text-(--status-warning)'
                    >
                      <TriangleAlertIcon
                        className='size-3 shrink-0'
                        aria-hidden
                      />
                      <span className='truncate' title={message}>
                        {message}
                      </span>
                    </p>
                  ))}
                </TableCell>
                <TableCell className={cn(CELL, 'min-w-40')}>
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
                  {!method.config && !method.configNote ? (
                    <span className='text-muted-foreground'>—</span>
                  ) : null}
                </TableCell>
                <TableCell className={CELL}>
                  <MethodStatus status={method.status} />
                </TableCell>
                <TableCell className={cn(CELL, 'w-px')}>
                  <MethodAction
                    method={method}
                    editable={canEditSettings(settings)}
                    loading={!list.data}
                    onEdit={setEditing}
                  />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      {!list.data &&
      !list.isPending &&
      settings.methods.some((row) => row.authenticator) ? (
        <SettingsLoadError
          message={t('authenticatorUi.listFailed')}
          retrying={list.isFetching}
          onRetry={list.refetch}
        />
      ) : null}
      <SettingsCard title={t('settings.signInPage.title')}>
        <div
          className='flex flex-wrap gap-2 px-4 py-3'
          data-testid='sign-in-page-entries'
        >
          <Entry on={page.password}>{t('settings.signInPage.password')}</Entry>
          <Entry on={page.signUp}>{t('settings.signInPage.signUp')}</Entry>
          <Entry on={page.forgotPassword}>
            {t('settings.signInPage.forgotPassword')}
          </Entry>
          {providers.methods.map((method) => (
            <Entry key={method.id} on>
              {entryName(method)}
            </Entry>
          ))}
          {providers.notRendered.map((method) => (
            <Entry
              key={method.id}
              on={false}
              note={`${t('settings.signInPage.notRendered')} · signInMethods: ${method.id}`}
            >
              {entryName(method)}
            </Entry>
          ))}
          {providers.shown.length ? (
            <Entry on>
              {t('settings.signInPage.providers', {
                names: providerNames(providers.shown),
              })}
            </Entry>
          ) : null}
          {providers.withoutButton.length ? (
            <Entry on={false} note={t('settings.signInPage.noButton')}>
              {t('settings.signInPage.providers', {
                names: providerNames(providers.withoutButton),
              })}
            </Entry>
          ) : null}
          {providers.shown.length ||
          providers.withoutButton.length ||
          providers.methods.length ||
          providers.notRendered.length ? null : (
            <Entry on={false}>{t('settings.signInPage.noProviders')}</Entry>
          )}
        </div>
      </SettingsCard>
      <ul className='list-disc space-y-1 pl-5 text-sm text-muted-foreground'>
        <li>{t('settings.methods.noteMigration')}</li>
        <li>{t('settings.methods.noteUsers')}</li>
      </ul>
      {list.data && edited ? (
        <AuthenticatorFormDialog
          authBase={
            settings.app.authBaseUrl ??
            `${window.location.origin}${settings.app.authBasePath}`
          }
          authenticator={edited}
          meta={list.data.meta}
          names={list.data.data.map(({ name }) => name)}
          onClose={() => setEditing(undefined)}
          onConflict={list.refetch}
          onSaved={() => {
            setEditing(undefined);
            list.refetch();
            onReload();
            signIn.refetch();
          }}
        />
      ) : null}
    </>
  );
}

function Entry({
  on,
  note,
  children,
}: {
  readonly on: boolean;
  /** Why it is not shown; defaults to "not shown". */
  readonly note?: string;
  readonly children: ReactNode;
}): ReactElement {
  const { t } = useAuthenticationTranslation();
  return (
    <span
      className={
        on
          ? 'rounded-full border px-3 py-0.5 text-sm'
          : 'rounded-full border border-dashed px-3 py-0.5 text-sm text-muted-foreground'
      }
    >
      {children}
      {on ? null : ` (${note ?? t('settings.signInPage.hidden')})`}
    </span>
  );
}

/** Header and cell spacing of the settings pages' tables, as in Notifications. */
const HEAD = 'h-9 px-3 text-xs font-medium text-muted-foreground';
const CELL = 'px-3 py-2.5 align-top whitespace-normal';

const STATUS_TONES: Readonly<
  Record<AuthenticationSignInMethod['status'], string>
> = {
  enabled: 'bg-(--status-success-background) text-(--status-success)',
  incomplete: 'bg-(--status-warning-background) text-(--status-warning)',
  disabled: 'bg-muted text-muted-foreground',
  error: 'bg-(--status-warning-background) text-(--status-warning)',
  notConfigured: 'bg-muted text-muted-foreground',
};

/** A method's status, in the tones the Notifications tables use. */
function MethodStatus({
  status,
}: {
  readonly status: AuthenticationSignInMethod['status'];
}): ReactElement {
  const { t } = useAuthenticationTranslation();
  return (
    <Badge variant='secondary' className={STATUS_TONES[status]}>
      {status === 'incomplete' || status === 'error' ? (
        <TriangleAlertIcon aria-hidden />
      ) : (
        <span aria-hidden className='size-1.5 rounded-full bg-current' />
      )}
      {t(`settings.status.${status}`)}
    </Badge>
  );
}

/** What a method's row leads to: its details, its authenticator's settings, or the guide to enable it. */
function MethodAction({
  method,
  editable,
  loading,
  onEdit,
}: {
  readonly method: AuthenticationSignInMethod;
  /** Whether the authenticator can be changed here, or only looked at. */
  readonly editable: boolean;
  /** The authenticators are still being read. */
  readonly loading: boolean;
  readonly onEdit: (authenticator: string) => void;
}): ReactElement | null {
  const { t } = useAuthenticationTranslation();
  // Another plugin names its details page; only a page in this application is linked.
  const details = isAppPath(method.detailsPath)
    ? method.detailsPath
    : undefined;
  const { authenticator } = method;
  if (!details && authenticator)
    return (
      <Button
        className='whitespace-nowrap'
        size='sm'
        variant='outline'
        aria-label={t(
          editable ? 'authenticatorUi.editNamed' : 'authenticatorUi.viewNamed',
          { name: methodText(t, method.title) },
        )}
        disabled={loading}
        onClick={() => onEdit(authenticator)}
      >
        {t(editable ? 'authenticatorUi.edit' : 'authenticatorUi.view')}
      </Button>
    );
  const to =
    details ??
    (method.guide &&
    (method.status !== 'enabled' || TAKES_PROVIDERS.has(method.guide))
      ? GUIDE_PATHS[method.guide]
      : undefined);
  if (!to) return null;
  return (
    <Button
      className='whitespace-nowrap'
      size='sm'
      variant='outline'
      render={<Link to={to} />}
      nativeButton={false}
    >
      {t(details ? 'settings.methods.details' : 'settings.methods.howToEnable')}
    </Button>
  );
}

/** What every editable tab receives: the settings, and how to show what a save answered or read them again. */
export interface SettingsTabProps {
  readonly settings: AuthenticationSettings;
  /** Shows the settings a save answered, so the problems at the top follow at once. */
  readonly onSaved?: (settings: AuthenticationSettings) => void;
  /** Reads the settings again, as after someone else saved first. */
  readonly onReload?: () => void;
  readonly reloading?: boolean;
}

function OnOff({
  on,
  children,
}: {
  readonly on: boolean;
  readonly children?: ReactNode;
}): ReactElement {
  const { t } = useAuthenticationTranslation();
  return (
    <StatusBadge on={on}>
      {children ?? (on ? t('settings.status.enabled') : t('settings.off'))}
    </StatusBadge>
  );
}

/** Why the settings below cannot be changed here, when they cannot. */
function ReadOnlyNotice({
  settings,
}: {
  readonly settings: AuthenticationSettings;
}): ReactElement | null {
  const { t } = useAuthenticationTranslation();
  if (canEditSettings(settings)) return null;
  const configuration = settings.configuration;
  const message = !configuration
    ? t('settings.form.noStore')
    : !configuration.storeEnabled
      ? t('settings.form.storeDisabled')
      : t('settings.form.viewOnly');
  return (
    <p className='rounded-lg border bg-muted/30 px-4 py-2.5 text-sm text-muted-foreground'>
      {message}
    </p>
  );
}

/** Self-registration and invitations, changed in place by those who may. */
export function RegistrationTab({
  settings,
  onSaved = () => undefined,
  onReload = () => undefined,
  reloading = false,
}: SettingsTabProps): ReactElement {
  const { t } = useAuthenticationTranslation();
  const registration = settings.registration;
  const usersVisible = usePermission(READ_USERS);
  return (
    <SettingsForm
      onReload={onReload}
      onSaved={onSaved}
      reloading={reloading}
      settings={settings}
      tab='registration'
    >
      {(editor) => (
        <>
          <ReadOnlyNotice settings={settings} />
          <SettingsCard title={t('settings.registration.title')}>
            <SwitchSetting
              editor={editor}
              label={t('settings.registration.selfSignUp')}
              name='selfSignUp'
              text={
                <OnOff on={registration.selfSignUp.value}>
                  {registration.selfSignUp.value
                    ? t('settings.registration.allowed')
                    : t('settings.registration.notAllowed')}
                </OnOff>
              }
            />
            <SwitchSetting
              editor={editor}
              label={t('settings.registration.autoSignIn')}
              name='autoSignIn'
              text={yesNo(t, registration.autoSignIn.value)}
            />
            <SwitchSetting
              after={
                !registration.verificationSender &&
                hasNoMailSender(settings) ? (
                  <AddMailChannelLink />
                ) : undefined
              }
              editor={editor}
              label={t('settings.registration.requireEmailVerification')}
              name='requireEmailVerification'
              text={
                registration.requireEmailVerification.value
                  ? t('settings.registration.required')
                  : t('settings.registration.notRequired')
              }
            />
          </SettingsCard>
          <SettingsCard title={t('settings.registration.invite')}>
            <SettingsRow
              anchor='invitationLinks'
              label={t('settings.registration.inviteLabel')}
            >
              {/* Only those who may open User management get the way there; the others read where links are sent. */}
              {usersVisible ? (
                <Link
                  className='text-sm text-primary underline-offset-4 hover:underline'
                  to='/settings/users'
                >
                  {t('settings.registration.inviteAction')}
                </Link>
              ) : (
                <span className='text-muted-foreground'>
                  {t('settings.registration.inviteValue')}
                </span>
              )}
            </SettingsRow>
            {registration.invitations ? (
              <InvitationMailer
                editor={editor}
                invitations={registration.invitations}
                mailers={settings.passwordReset.mailers}
              />
            ) : null}
          </SettingsCard>
        </>
      )}
    </SettingsForm>
  );
}

/**
 * How many accounts a row holds: none, muted, or the number, which links to the list it counts for those who may open
 * User management.
 */
function AccountCount({
  count,
  to,
}: {
  readonly count: number | undefined;
  /** User management filtered to these accounts, where it can show them. */
  readonly to?: string;
}): ReactElement {
  const { t } = useAuthenticationTranslation();
  const usersVisible = usePermission(READ_USERS);
  if (count === undefined)
    return <span className='text-muted-foreground'>—</span>;
  if (count === 0)
    return (
      <span className='text-muted-foreground'>
        {t('settings.blocked.none')}
      </span>
    );
  const text = t('settings.blocked.count', { count });
  return to && usersVisible ? (
    <Link className='text-primary underline-offset-4 hover:underline' to={to}>
      {text}
    </Link>
  ) : (
    <span>{text}</span>
  );
}

type Translate = ReturnType<typeof useAuthenticationTranslation>['t'];
type MailerOption = AuthenticationSettings['passwordReset']['mailers'][number];

/**
 * The choices of a mailer select: first what leaving it unset follows (the default mailer as a rule, or a sender the
 * deployment sets), then every other mailer by name. The followed mailer is not listed again, unless it is the saved
 * choice.
 */
function mailerChoices(
  mailers: readonly MailerOption[],
  fallbackLabel: string,
  followed: string | undefined,
  saved: string | null,
): { readonly value: string; readonly label: string }[] {
  return [
    { value: '', label: fallbackLabel },
    ...mailers
      .filter((mailer) => mailer.name !== followed || mailer.name === saved)
      .map((mailer) => ({ value: mailer.name, label: mailer.name })),
  ];
}

/** How an invitation sender reads: the default mailer it follows, a mailer by name or a legacy channel. */
function invitationSenderLabel(
  t: Translate,
  sender: InvitationSenderDescription,
): string {
  if (sender.kind === 'mailer')
    return sender.followsDefault
      ? t('settings.reset.mailerDefault', { name: sender.mailer })
      : sender.mailer;
  return sender.kind === 'legacyChannel'
    ? t('settings.reset.sender_legacyChannel')
    : t('settings.reset.mailerDefaultNone');
}

/**
 * The mailer invitation emails are sent through (`users.invitations.mailer`), chosen like the password reset mailer;
 * with nothing to send them at all, only the way to add a mailer.
 */
function InvitationMailer({
  editor,
  invitations,
  mailers,
}: {
  readonly editor: SettingsEditor;
  readonly invitations: NonNullable<
    AuthenticationSettings['registration']['invitations']
  >;
  readonly mailers: readonly MailerOption[];
}): ReactElement {
  const { t } = useAuthenticationTranslation();
  const label = t('settings.registration.inviteEmail');
  const { fallback, sender } = invitations;
  if (!mailers.length && fallback.kind === 'none' && sender.kind === 'none')
    return (
      <SettingsRow anchor='invitationMailer' label={label}>
        <AddMailChannelLink />
      </SettingsRow>
    );
  return (
    <ChoiceSetting
      editor={editor}
      label={label}
      name='invitationMailer'
      options={mailerChoices(
        mailers,
        invitationSenderLabel(t, fallback),
        fallback.kind === 'mailer' ? fallback.mailer : undefined,
        invitations.mailer.value,
      )}
      text={invitationSenderLabel(t, sender)}
    />
  );
}

/** Password lengths and recovery by email, changed in place by those who may. */
export function PasswordTab({
  settings,
  onSaved = () => undefined,
  onReload = () => undefined,
  reloading = false,
}: SettingsTabProps): ReactElement {
  const { t } = useAuthenticationTranslation();
  const { password, passwordReset: reset, app } = settings;
  const sender = reset.sender;
  const senderName =
    sender.kind === 'mailer'
      ? t('settings.reset.senderMailer', { name: sender.mailer })
      : sender.kind === 'inline'
        ? t('settings.reset.senderInline', { provider: sender.provider ?? '' })
        : t(`settings.reset.sender_${sender.kind}`);
  const characters = t('settings.password.characters');
  // Leaving the mailer unset follows what the configuration selects then, the default mailer as a rule; that mailer
  // is not listed again by name, unless it is the one saved.
  const fallback = reset.fallback;
  const followed = fallback.kind === 'mailer' ? fallback.mailer : undefined;
  const mailerOptions = mailerChoices(
    reset.mailers,
    fallback.kind === 'inline'
      ? t('settings.reset.senderInline', { provider: fallback.provider ?? '' })
      : fallback.kind === 'legacyChannel'
        ? t('settings.reset.sender_legacyChannel')
        : followed
          ? t('settings.reset.mailerDefault', { name: followed })
          : t('settings.reset.mailerDefaultNone'),
    followed,
    reset.mailer.value,
  );
  return (
    <SettingsForm
      onReload={onReload}
      onSaved={onSaved}
      reloading={reloading}
      settings={settings}
      tab='password'
    >
      {(editor) => (
        <>
          <ReadOnlyNotice settings={settings} />
          <SettingsCard title={t('settings.password.title')}>
            <NumberSetting
              editor={editor}
              label={t('settings.password.minLength')}
              limits={LIMITS.passwordLength}
              name='minPasswordLength'
              unit={characters}
            />
            <NumberSetting
              editor={editor}
              label={t('settings.password.maxLength')}
              limits={LIMITS.passwordLength}
              name='maxPasswordLength'
              unit={characters}
            />
            {password.username ? (
              <SettingsRow
                label={t('settings.password.username')}
                origin={password.username.origin}
              >
                {t('settings.password.usernameValue', {
                  min: password.username.minLength,
                  max: password.username.maxLength,
                })}
              </SettingsRow>
            ) : null}
          </SettingsCard>
          <SettingsCard
            action={
              <StatusBadge on={reset.available} tone='warning'>
                {reset.available
                  ? t('settings.status.enabled')
                  : t('settings.reset.off')}
              </StatusBadge>
            }
            title={t('settings.reset.title')}
          >
            {reset.customSender ? (
              <SettingsRow
                label={t('settings.reset.customLabel')}
                origin={sender.origin}
              >
                {t('settings.reset.sender_custom')}
              </SettingsRow>
            ) : (
              <>
                <SwitchSetting
                  anchor='passwordResetUnavailable'
                  editor={editor}
                  label={t('settings.reset.enabled')}
                  name='passwordResetEnabled'
                  text={<OnOff on={reset.enabled.value === true} />}
                />
                {hasNoMailSender(settings) ? (
                  // Nothing to choose from: the row leads to adding the first mailer instead.
                  <SettingsRow
                    anchor='passwordResetMailer'
                    label={t('settings.reset.mailer')}
                  >
                    <AddMailChannelLink />
                  </SettingsRow>
                ) : (
                  <ChoiceSetting
                    editor={editor}
                    label={t('settings.reset.mailer')}
                    name='passwordResetMailer'
                    options={mailerOptions}
                    text={senderName}
                  />
                )}
              </>
            )}
            <SettingsRow
              anchor='publicOriginMissing'
              label={t('settings.reset.publicOrigin')}
              origin={app.publicOrigin.origin}
            >
              {app.publicOrigin.value ? (
                <code className='rounded bg-muted px-1.5 py-0.5 text-xs break-all'>
                  {app.publicOrigin.value}
                </code>
              ) : (
                <StatusBadge on={false} tone='warning'>
                  {t('settings.reset.publicOriginMissing')}
                </StatusBadge>
              )}
            </SettingsRow>
          </SettingsCard>
        </>
      )}
    </SettingsForm>
  );
}

/** Sessions and the sign-in rate limit, changed in place by those who may; keys and cookies are shown only. */
export function SessionTab({
  settings,
  onSaved = () => undefined,
  onReload = () => undefined,
  reloading = false,
}: SettingsTabProps): ReactElement {
  const { t } = useAuthenticationTranslation();
  const duration = useDuration();
  const { session, security } = settings;
  const keys = security.signingKeys;
  const older = keys.versions.filter(
    (version) => version !== keys.currentVersion,
  ).length;
  const limits = (range: { readonly min: number; readonly max: number }) => ({
    min: duration(range.min),
    max: duration(range.max),
  });
  return (
    <SettingsForm
      onReload={onReload}
      onSaved={onSaved}
      reloading={reloading}
      settings={settings}
      tab='session'
    >
      {(editor) => (
        <>
          <ReadOnlyNotice settings={settings} />
          <SettingsCard title={t('settings.session.title')}>
            <DurationSetting
              editor={editor}
              label={t('settings.session.expiresIn')}
              limits={limits(LIMITS.sessionExpiresIn)}
              name='sessionExpiresIn'
              text={duration(session.expiresIn.value)}
            />
            <DurationSetting
              editor={editor}
              label={t('settings.session.updateAge')}
              limits={limits(LIMITS.sessionUpdateAge)}
              name='sessionUpdateAge'
              text={t('settings.session.updateAgeValue', {
                duration: duration(session.updateAge.value),
              })}
            />
            <ChoiceSetting
              editor={editor}
              label={t('settings.session.storage')}
              name='storeSessionInDatabase'
              options={[
                {
                  value: 'true',
                  label: t('settings.session.storage_database'),
                },
                { value: 'false', label: t('settings.session.storage_cache') },
              ]}
              text={t(`settings.session.storage_${session.storage.value}`)}
            />
            <SwitchSetting
              editor={editor}
              label={t('settings.session.cookieCache')}
              name='cookieCache'
              text={<OnOff on={session.cookieCache.value} />}
            />
          </SettingsCard>
          <SettingsCard title={t('settings.security.rateLimit')}>
            <SwitchSetting
              editor={editor}
              label={t('settings.security.rateLimitEnabled')}
              name='rateLimitEnabled'
              text={<OnOff on={security.rateLimit.enabled.value} />}
            />
            <NumberSetting
              editor={editor}
              label={t('settings.security.rateLimitWindow')}
              limits={LIMITS.rateLimitWindow}
              name='rateLimitWindow'
              unit={t('settings.form.units.seconds')}
            />
            <NumberSetting
              editor={editor}
              label={t('settings.security.rateLimitMax')}
              limits={LIMITS.rateLimitMax}
              name='rateLimitMax'
              unit={t('settings.security.requests')}
            />
          </SettingsCard>
          <SettingsCard title={t('settings.security.title')}>
            <SettingsRow
              label={t('settings.security.signingKeys')}
              origin={keys.origin}
            >
              {keys.kind === 'authSecret'
                ? t('settings.security.keys_authSecret')
                : t(`settings.security.keys_${keys.kind}`, {
                    version: keys.currentVersion ?? '—',
                    count: older,
                  })}
            </SettingsRow>
            <SettingsRow
              label={t('settings.session.cookie')}
              origin={session.cookie.origin}
            >
              {[
                session.cookie.secure
                  ? t('settings.session.httpsOnly')
                  : t('settings.session.httpAndHttps'),
                `SameSite=${session.cookie.sameSite[0]?.toUpperCase() ?? ''}${session.cookie.sameSite.slice(1)}`,
                ...(session.cookie.httpOnly ? ['HttpOnly'] : []),
              ].join(' · ')}
            </SettingsRow>
            <SettingsRow
              label={t('settings.security.oauthTokens')}
              origin={security.encryptOAuthTokens.origin}
            >
              {security.encryptOAuthTokens.value
                ? t('settings.security.encrypted')
                : t('settings.security.notEncrypted')}
            </SettingsRow>
          </SettingsCard>
          <SettingsCard title={t('settings.blocked.title')}>
            <SettingsRow
              anchor='disabledUsers'
              label={t('settings.blocked.disabled')}
            >
              <AccountCount
                count={security.blockedAccounts?.disabledUsers}
                to='/settings/users?status=disabled'
              />
            </SettingsRow>
            <SettingsRow
              anchor='serviceAccounts'
              label={t('settings.blocked.service')}
            >
              <AccountCount count={security.blockedAccounts?.serviceAccounts} />
            </SettingsRow>
          </SettingsCard>
        </>
      )}
    </SettingsForm>
  );
}

function yesNo(
  t: ReturnType<typeof useAuthenticationTranslation>['t'],
  value: boolean,
): string {
  return value ? t('settings.yes') : t('settings.no');
}
