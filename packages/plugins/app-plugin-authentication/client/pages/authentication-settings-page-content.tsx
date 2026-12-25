import { pageAccess } from '@nocobase/authorization/core/access';
import { TriangleAlertIcon } from 'lucide-react';
import type { ReactElement, ReactNode } from 'react';
import { Link } from 'react-router';

import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '../components/ui/tabs.js';
import { usePermission } from '../permissions.js';
import type {
  AuthenticationSettings,
  InvitationSenderDescription,
} from '../settings/data.js';
import { StatusBadge } from './shared.js';
import {
  ChoiceSetting,
  DurationSetting,
  NumberSetting,
  SettingsForm,
  SwitchSetting,
  type SettingsEditor,
} from './settings-editor.js';
import {
  canEditSettings,
  hasNoMailSender,
  LIMITS,
  PASSWORD_SECTIONS,
  sectionOf,
  type PasswordSection,
} from './settings-form.js';
import { SettingsCard, SettingsGroup, SettingsRow } from './settings-rows.js';
import { useAuthenticationTranslation, useDuration } from './i18n.js';
import {
  PASSWORD_ITEM,
  type AuthenticationSettingsPageState,
} from './use-authentication-settings-page.js';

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

/** Where each problem's "View" moves to: the part of the password settings and the setting there. */
const ISSUE_TARGETS: Record<
  AuthenticationSettings['issues'][number]['code'],
  { readonly section: PasswordSection; readonly setting: string }
> = {
  passwordResetUnavailable: {
    section: 'recovery',
    setting: 'passwordResetUnavailable',
  },
  publicOriginMissing: { section: 'recovery', setting: 'publicOriginMissing' },
  registrationFeedback: { section: 'registration', setting: 'autoSignIn' },
};
/** Links configuration warnings to the setting to fix. */
export function Issues({
  settings,
  onOpen,
}: {
  readonly settings: AuthenticationSettings;
  /** Shows the place and moves to the setting (its `data-setting`) the problem is about. */
  readonly onOpen: AuthenticationSettingsPageState['open'];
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
              onClick={() => {
                const { section, setting } = ISSUE_TARGETS[issue.code];
                onOpen({ item: PASSWORD_ITEM, section }, setting);
              }}
            >
              {t('settings.issues.view')}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** What every form of settings receives: the settings, and how to show what a save answered or read them again. */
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
export function ReadOnlyNotice({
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

/** Self-registration and invitations. */
function RegistrationSection({ editor, settings }: SectionProps): ReactElement {
  const { t } = useAuthenticationTranslation();
  const registration = settings.registration;
  const usersVisible = usePermission(READ_USERS);
  return (
    <>
      <SettingsGroup title={t('settings.registration.title')}>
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
            !registration.verificationSender && hasNoMailSender(settings) ? (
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
      </SettingsGroup>
      <SettingsGroup title={t('settings.registration.invite')}>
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
      </SettingsGroup>
    </>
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

/** What each part of the password settings is drawn from. */
interface SectionProps {
  readonly editor: SettingsEditor;
  readonly settings: AuthenticationSettings;
}

/** How long passwords are, and how usernames look. */
function RulesSection({ editor, settings }: SectionProps): ReactElement {
  const { t } = useAuthenticationTranslation();
  const { password } = settings;
  const characters = t('settings.password.characters');
  return (
    <SettingsGroup>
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
    </SettingsGroup>
  );
}

/** Password recovery by email. */
function RecoverySection({ editor, settings }: SectionProps): ReactElement {
  const { t } = useAuthenticationTranslation();
  const { passwordReset: reset, app } = settings;
  const sender = reset.sender;
  const senderName =
    sender.kind === 'mailer'
      ? t('settings.reset.senderMailer', { name: sender.mailer })
      : sender.kind === 'inline'
        ? t('settings.reset.senderInline', { provider: sender.provider ?? '' })
        : t(`settings.reset.sender_${sender.kind}`);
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
    <SettingsGroup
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
    </SettingsGroup>
  );
}

const SECTIONS = {
  rules: RulesSection,
  registration: RegistrationSection,
  recovery: RecoverySection,
} as const;

/**
 * The settings of password sign-in, on a tab for each part and saved together: moving between the parts keeps what was
 * changed.
 */
export function PasswordSettings({
  settings,
  section,
  onSection,
  onReveal,
  staysOnItem,
  rules,
  onSaved = () => undefined,
  onReload = () => undefined,
  reloading = false,
}: SettingsTabProps & {
  readonly section: PasswordSection;
  readonly onSection: (section: PasswordSection) => void;
  /** Moves to a setting of another part, such as one that is not accepted. */
  readonly onReveal: AuthenticationSettingsPageState['open'];
  readonly staysOnItem: AuthenticationSettingsPageState['staysOnItem'];
  /** Shown above the password rules, such as the switch for usernames. */
  readonly rules?: ReactNode;
}): ReactElement {
  const { t } = useAuthenticationTranslation();
  return (
    <SettingsForm
      onReload={onReload}
      onSaved={onSaved}
      reloading={reloading}
      reveal={(key) =>
        onReveal(
          { item: PASSWORD_ITEM, section: sectionOf(key) },
          key === 'passwordResetEnabled' ? 'passwordResetUnavailable' : key,
        )
      }
      settings={settings}
      stays={staysOnItem}
      tab='password'
    >
      {(editor) => (
        <Tabs
          value={section}
          onValueChange={(value) => {
            const next = PASSWORD_SECTIONS.find((name) => name === value);
            if (next) onSection(next);
          }}
        >
          <div className='-mx-4 overflow-x-auto border-b px-4 sm:mx-0 sm:px-0'>
            <TabsList variant='line'>
              {PASSWORD_SECTIONS.map((name) => (
                <TabsTrigger key={name} value={name}>
                  {t(`authenticatorUi.password.${name}`)}
                </TabsTrigger>
              ))}
            </TabsList>
          </div>
          {PASSWORD_SECTIONS.map((name) => {
            const Section = SECTIONS[name];
            return (
              <TabsContent key={name} value={name} className='mt-3 space-y-5'>
                {name === 'rules' ? rules : null}
                <Section editor={editor} settings={settings} />
              </TabsContent>
            );
          })}
        </Tabs>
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
              ].join(', ')}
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
