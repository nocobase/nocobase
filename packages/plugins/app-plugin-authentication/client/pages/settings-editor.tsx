import { ApiClientError, useToaster } from '@nocobase/app-client';
import { cn } from 'cn';
import {
  useId,
  useState,
  type FormEvent,
  type ReactElement,
  type ReactNode,
} from 'react';
import type { Path } from 'react-router';

import { Input } from '../components/ui/input.js';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select.js';
import { Switch } from '../components/ui/switch.js';
import {
  refusalMessage,
  type AuthenticatorChange,
} from '../settings/authenticators.js';
import {
  useUpdateAuthenticationSettings,
  type AuthenticationSettings,
  type AuthenticationSettingsChange,
} from '../settings/data.js';
import { useAuthenticationTranslation } from './i18n.js';
import {
  canEditSettings,
  savedValues,
  settingOf,
  settingsForm,
  TAB_SETTINGS,
  withoutSaved,
  type Duration,
  type DurationUnit,
  type EditableTab,
  type SettingError,
  type SettingKey,
  type SettingsDraft,
  type SettingsValues,
} from './settings-form.js';
import { SaveBar } from './save-bar.js';
import { SettingsPageEditableContext } from './settings-page-editable.js';
import { SettingsRow } from './settings-rows.js';
import type { CompanionSwitch } from './use-companion-switch.js';
import { useLeaveGuard } from './use-leave-guard.js';

/** What a tab's rows read the form through. */
export interface SettingsEditor {
  readonly settings: AuthenticationSettings;
  readonly values: SettingsValues;
  /** Whether the reader may change settings here at all; otherwise every row shows its value as text. */
  readonly canEdit: boolean;
  readonly set: (changes: SettingsDraft) => void;
  /** Whether a saved value of this setting would be the one in use. */
  readonly editable: (key: SettingKey) => boolean;
  /** Whether a save is on its way: inputs wait for it without becoming read-only. */
  readonly saving: boolean;
  readonly error: (key: SettingKey) => SettingError | undefined;
  /** The reason the server gave for refusing this setting's value, shown in place of a generic one. */
  readonly reason: (key: SettingKey) => string | undefined;
  readonly id: (key: SettingKey) => string;
}

/** The configuration paths each input saves to, to place a refusal from the server under its input. */
const SETTING_PATHS: Readonly<Record<string, SettingKey>> = {
  'auth.emailAndPassword.disableSignUp': 'selfSignUp',
  'auth.emailAndPassword.autoSignIn': 'autoSignIn',
  'auth.emailAndPassword.requireEmailVerification': 'requireEmailVerification',
  'auth.emailAndPassword.minPasswordLength': 'minPasswordLength',
  'auth.emailAndPassword.maxPasswordLength': 'maxPasswordLength',
  'auth.passwordReset.enabled': 'passwordResetEnabled',
  'auth.passwordReset.mailer': 'passwordResetMailer',
  'users.invitations.mailer': 'invitationMailer',
  'auth.session.expiresIn': 'sessionExpiresIn',
  'auth.session.updateAge': 'sessionUpdateAge',
  'auth.session.storeSessionInDatabase': 'storeSessionInDatabase',
  'auth.session.cookieCache.enabled': 'cookieCache',
  'auth.rateLimit.enabled': 'rateLimitEnabled',
  'auth.rateLimit.window': 'rateLimitWindow',
  'auth.rateLimit.max': 'rateLimitMax',
};

/** The message for each refusal a person can act on, under `settings.form.errors`. */
const REFUSALS: Readonly<Record<string, string>> = {
  CONFIG_REVISION_CONFLICT: 'conflict',
  CONFIG_STORE_DISABLED: 'readOnly',
  AUTHENTICATION_SETTINGS_READ_ONLY: 'readOnly',
  CONFIG_PATH_NOT_WRITABLE: 'locked',
  CONFIG_INVALID: 'invalid',
  AUTHORIZATION_DENIED: 'forbidden',
  AUTHENTICATION_SETTINGS_FORBIDDEN: 'forbidden',
};

/**
 * A tab's settings as one form, saved together from a bar that appears once something changed. Only the changes are
 * kept here, over whatever the server last answered, so a refresh updates the other settings and keeps the changed
 * ones. Without the right to change them, the rows show their values as text and nothing is saved.
 */
export function SettingsForm({
  settings,
  tab,
  onSaved,
  onReload,
  reloading,
  reveal,
  stays,
  companion,
  children,
}: {
  readonly settings: AuthenticationSettings;
  readonly tab: EditableTab;
  readonly onSaved: (settings: AuthenticationSettings) => void;
  readonly onReload: () => void;
  readonly reloading: boolean;
  /** Shows the part of the form an input is in, when it is not the one shown. */
  readonly reveal?: (key: SettingKey) => void;
  /** Whether a navigation only shows another part of this form, which keeps the changes. */
  readonly stays?: (destination: Partial<Path>) => boolean;
  /** An authenticator's switch the form shows, which is changed, saved and discarded with the settings. */
  readonly companion?: CompanionSwitch;
  readonly children: (editor: SettingsEditor) => ReactNode;
}): ReactElement {
  const { t } = useAuthenticationTranslation();
  const update = useUpdateAuthenticationSettings();
  const toaster = useToaster();
  const formId = useId();
  const keys: readonly SettingKey[] = TAB_SETTINGS[tab];
  const [draft, setDraft] = useState<SettingsDraft>({});
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [failure, setFailure] = useState<string>();
  // The server's reasons for refusing values: by input where a path names one, the rest for the save bar.
  const [refused, setRefused] = useState<ReadonlyMap<SettingKey, string>>(
    new Map(),
  );
  const [otherReasons, setOtherReasons] = useState<readonly string[]>([]);
  const canEdit = canEditSettings(settings);
  const form = settingsForm(settings, draft, keys);
  const dirty = form.dirty || companion?.dirty === true;
  const { dialog: leaveDialog } = useLeaveGuard(canEdit && dirty, { stays });
  const focus = (key: SettingKey): void => {
    if (document.getElementById(editor.id(key))) focusSetting(editor.id(key));
    else reveal?.(key);
  };

  const forgetFailure = () => {
    setFailure(undefined);
    setRefused(new Map());
    setOtherReasons([]);
  };
  const set = (changes: SettingsDraft) => {
    forgetFailure();
    const saved = savedValues(settings);
    setDraft((current) => withoutSaved({ ...current, ...changes }, saved));
  };
  const discard = () => {
    setDraft({});
    companion?.discard();
    setSubmitted(false);
    forgetFailure();
  };
  const editor: SettingsEditor = {
    settings,
    values: form.values,
    canEdit,
    set,
    editable: (key) => canEdit && settingOf(settings, key).editable === true,
    saving,
    // Email verification or recovery without a sender is wrong the moment it is turned on; the rest once saving is tried.
    error: (key) =>
      submitted ||
      key === 'requireEmailVerification' ||
      key === 'passwordResetEnabled'
        ? (form.errors.get(key) ?? (refused.has(key) ? 'invalid' : undefined))
        : undefined,
    reason: (key) => (form.errors.has(key) ? undefined : refused.get(key)),
    id: (key) => `${formId}-${key}`,
  };

  const submit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    event.stopPropagation();
    if (!dirty || saving || reloading) return;
    setSubmitted(true);
    forgetFailure();
    const wrong = keys.find((key) => form.errors.has(key));
    if (wrong) {
      focus(wrong);
      return;
    }
    setSaving(true);
    let revision = settings.configuration?.revision ?? '';
    let change: AuthenticationSettingsChange | undefined;
    try {
      if (form.dirty) {
        const saved = await update({ revision, ...form.changes });
        change = saved.change;
        revision = saved.settings.configuration?.revision ?? revision;
        onSaved(saved.settings);
        // Anything changed again while saving stays.
        setDraft((current) =>
          withoutSaved(current, savedValues(saved.settings)),
        );
        setSubmitted(false);
      }
      // Over the revision the settings were just saved as, so the two saves do not refuse each other.
      const switched = companion?.dirty
        ? await companion.save(revision)
        : undefined;
      if (switched) onReload();
      showSaved(change, switched);
    } catch (cause) {
      const reason = cause instanceof ApiClientError ? cause.reason : undefined;
      const refusal = REFUSALS[reason ?? ''];
      // The settings were saved and the switch was not: say both, and keep the switch as it was changed.
      setFailure(
        change
          ? `${t('settings.form.errors.partial')} ${refusalMessage(cause, t('settings.form.errors.failed'))}`
          : t(`settings.form.errors.${refusal ?? 'failed'}`),
      );
      const { fields, others } = refusedPaths(cause);
      setRefused(fields);
      setOtherReasons(others);
      const first = keys.find((key) => fields.has(key));
      if (first) focus(first);
      // Somebody else saved first: load theirs, so saving again goes over the settings as they are now.
      if (reason === 'CONFIG_REVISION_CONFLICT') onReload();
    } finally {
      setSaving(false);
    }
  };

  const showSaved = (
    {
      takesEffect,
      shadowed,
    }: Pick<AuthenticationSettingsChange, 'takesEffect' | 'shadowed'> = {
      takesEffect: 'now',
      shadowed: [],
    },
    switched?: AuthenticatorChange,
  ) => {
    if (takesEffect === 'now' && switched?.hint) {
      toaster.show({
        type: 'warning',
        title: t('settings.form.saved'),
        description: switched.hint,
      });
      return;
    }
    if (takesEffect === 'now') {
      toaster.show({
        type: 'success',
        title: t('settings.form.saved'),
        description: t('settings.form.savedNow'),
      });
      return;
    }
    const names = [
      ...new Set(
        shadowed.flatMap(({ variable }) => (variable ? [variable] : [])),
      ),
    ];
    toaster.show({
      type: 'warning',
      title: t('settings.form.saved'),
      description: names.length
        ? t('settings.form.shadowed', { name: names.join(', ') })
        : t('settings.form.overridden'),
    });
  };

  if (!canEdit)
    return (
      <SettingsPageEditableContext value={false}>
        <div className='space-y-4'>{children(editor)}</div>
      </SettingsPageEditableContext>
    );
  return (
    <>
      <form
        className='relative space-y-4'
        noValidate
        onSubmit={(event) => void submit(event)}
      >
        {children(editor)}
        <SaveBar
          dirty={dirty}
          failure={
            failure ? (
              <>
                <p>{failure}</p>
                {otherReasons.length ? (
                  <ul className='list-disc pl-4'>
                    {otherReasons.map((reason) => (
                      <li key={reason}>{reason}</li>
                    ))}
                  </ul>
                ) : null}
              </>
            ) : undefined
          }
          onDiscard={discard}
          saving={saving}
          waiting={reloading}
        />
      </form>
      {leaveDialog}
    </>
  );
}

/** Moves to an input and focuses it, or the first control inside a row. */
function focusSetting(id: string): void {
  const element = document.getElementById(id);
  if (!element) return;
  element.scrollIntoView({ block: 'center' });
  element.focus();
}

/**
 * The paths a refusal of the configuration names, with the reasons the server gives: by input where a path is one an
 * input saves to, and the others, with their paths, for the save bar.
 */
function refusedPaths(cause: unknown): {
  readonly fields: ReadonlyMap<SettingKey, string>;
  readonly others: readonly string[];
} {
  const fields = new Map<SettingKey, string>();
  const others: string[] = [];
  if (!(cause instanceof ApiClientError)) return { fields, others };
  const error: unknown = Reflect.get(Object(cause.payload), 'error');
  const metadata: unknown = Reflect.get(Object(error), 'metadata');
  const paths: unknown = Reflect.get(Object(metadata), 'paths');
  if (!Array.isArray(paths)) return { fields, others };
  for (const entry of paths as unknown[]) {
    const path: unknown = Reflect.get(Object(entry), 'path');
    const message: unknown = Reflect.get(Object(entry), 'message');
    if (typeof path !== 'string') continue;
    const reason = typeof message === 'string' ? message : '';
    const key = SETTING_PATHS[path];
    if (key) fields.set(key, reason);
    else others.push(reason ? `${path}: ${reason}` : path);
  }
  return { fields, others };
}

/** The props an input of `key` takes, for its label, explanation and error. */
function inputProps(editor: SettingsEditor, key: SettingKey) {
  const id = editor.id(key);
  const error = editor.error(key);
  return {
    id,
    name: key,
    disabled: !editor.editable(key) || editor.saving,
    'aria-invalid': error ? true : undefined,
    'aria-describedby': error ? `${id}-error` : undefined,
  };
}

function FieldMessage({
  editor,
  name,
  values,
  message = {},
}: {
  readonly editor: SettingsEditor;
  readonly name: SettingKey;
  readonly values?: Readonly<Record<string, unknown>>;
  /** The message to show for an error instead of its own, such as a range of durations rather than numbers. */
  readonly message?: Partial<Record<SettingError, string>>;
}): ReactElement | null {
  const { t } = useAuthenticationTranslation();
  const error = editor.error(name);
  if (!error) return null;
  return (
    <p
      className='text-destructive'
      id={`${editor.id(name)}-error`}
      role='alert'
    >
      {(error === 'invalid' && editor.reason(name)) ||
        t(`settings.form.errors.${message[error] ?? error}`, values)}
    </p>
  );
}

/** Where a locked value comes from; nothing while it can be changed here. */
function lockedOrigin(editor: SettingsEditor, key: SettingKey) {
  return editor.canEdit && editor.editable(key)
    ? undefined
    : settingOf(editor.settings, key).origin;
}

interface FieldProps {
  readonly editor: SettingsEditor;
  readonly label: ReactNode;
  readonly anchor?: string;
  /** Shown under the control, such as a link to where the missing piece is added. */
  readonly after?: ReactNode;
}

/** A setting turned on or off; `text` is what is shown for it to those who may not change it. */
export function SwitchSetting({
  editor,
  name,
  label,
  anchor,
  after,
  text,
}: FieldProps & {
  readonly name: Extract<
    SettingKey,
    | 'selfSignUp'
    | 'autoSignIn'
    | 'requireEmailVerification'
    | 'passwordResetEnabled'
    | 'cookieCache'
    | 'rateLimitEnabled'
  >;
  readonly text: ReactNode;
}): ReactElement {
  const props = inputProps(editor, name);
  return (
    <SettingsRow
      anchor={anchor ?? name}
      htmlFor={editor.canEdit ? props.id : undefined}
      label={label}
      origin={lockedOrigin(editor, name)}
    >
      {editor.canEdit ? (
        <Switch
          {...props}
          checked={editor.values[name]}
          onCheckedChange={(checked) => editor.set({ [name]: checked })}
        />
      ) : (
        text
      )}
      <FieldMessage editor={editor} name={name} />
      {after}
    </SettingsRow>
  );
}

/** A whole number with its unit, such as a password length or a number of attempts. */
export function NumberSetting({
  editor,
  name,
  label,
  anchor,
  unit,
  limits,
  stacked = false,
}: FieldProps & {
  readonly name: Extract<
    SettingKey,
    | 'minPasswordLength'
    | 'maxPasswordLength'
    | 'rateLimitWindow'
    | 'rateLimitMax'
  >;
  readonly unit: string;
  readonly limits: { readonly min: number; readonly max: number };
  /** Puts the name above the input, which then fills the row. */
  readonly stacked?: boolean;
}): ReactElement {
  const props = inputProps(editor, name);
  return (
    <SettingsRow
      anchor={anchor ?? name}
      htmlFor={editor.canEdit ? props.id : undefined}
      label={label}
      origin={lockedOrigin(editor, name)}
      stacked={stacked}
    >
      {editor.canEdit ? (
        <span className={cn('flex items-center gap-2', stacked && 'w-full')}>
          <Input
            {...props}
            autoComplete='off'
            className={cn('tabular-nums', stacked ? 'min-w-0 flex-1' : 'w-24')}
            inputMode='numeric'
            onChange={(event) => editor.set({ [name]: event.target.value })}
            value={editor.values[name]}
          />
          <span className='text-muted-foreground'>{unit}</span>
        </span>
      ) : (
        <span className='tabular-nums'>
          {editor.values[name]} {unit}
        </span>
      )}
      <FieldMessage editor={editor} name={name} values={limits} />
    </SettingsRow>
  );
}

/** A length of time, typed as an amount of seconds, minutes, hours or days. */
export function DurationSetting({
  editor,
  name,
  label,
  anchor,
  limits,
  text,
}: FieldProps & {
  readonly name: Extract<SettingKey, 'sessionExpiresIn' | 'sessionUpdateAge'>;
  readonly limits: { readonly min: string; readonly max: string };
  readonly text: ReactNode;
}): ReactElement {
  const { t } = useAuthenticationTranslation();
  const props = inputProps(editor, name);
  const value: Duration = editor.values[name];
  return (
    <SettingsRow
      anchor={anchor ?? name}
      htmlFor={editor.canEdit ? props.id : undefined}
      label={label}
      origin={lockedOrigin(editor, name)}
    >
      {editor.canEdit ? (
        <span className='flex items-center gap-2'>
          <Input
            {...props}
            autoComplete='off'
            className='w-24 tabular-nums'
            inputMode='numeric'
            onChange={(event) =>
              editor.set({ [name]: { ...value, amount: event.target.value } })
            }
            value={value.amount}
          />
          <Select
            disabled={props.disabled}
            items={UNITS.map((unit) => ({
              value: unit,
              label: t(`settings.form.units.${unit}`),
            }))}
            onValueChange={(unit) => {
              if (unit) editor.set({ [name]: { ...value, unit } });
            }}
            value={value.unit}
          >
            <SelectTrigger
              aria-label={t('settings.form.unit')}
              className='w-28 font-normal'
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {UNITS.map((unit) => (
                <SelectItem key={unit} value={unit}>
                  {t(`settings.form.units.${unit}`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </span>
      ) : (
        text
      )}
      <FieldMessage
        editor={editor}
        message={{ range: 'durationRange' }}
        name={name}
        values={limits}
      />
    </SettingsRow>
  );
}

const UNITS: readonly DurationUnit[] = ['seconds', 'minutes', 'hours', 'days'];

/** One of a few choices, such as where sessions are stored or which mailer sends reset emails. */
export function ChoiceSetting({
  editor,
  name,
  label,
  anchor,
  after,
  options,
  text,
  className,
}: FieldProps & {
  readonly name: Extract<
    SettingKey,
    'storeSessionInDatabase' | 'passwordResetMailer' | 'invitationMailer'
  >;
  readonly options: readonly {
    readonly value: string;
    readonly label: string;
  }[];
  readonly text: ReactNode;
  readonly className?: string;
}): ReactElement {
  const props = inputProps(editor, name);
  const current = editor.values[name];
  const value = typeof current === 'boolean' ? String(current) : current;
  return (
    <SettingsRow
      anchor={anchor ?? name}
      htmlFor={editor.canEdit ? props.id : undefined}
      label={label}
      origin={lockedOrigin(editor, name)}
    >
      {editor.canEdit ? (
        <Select
          disabled={props.disabled}
          items={options}
          onValueChange={(next) => {
            if (typeof next !== 'string') return;
            editor.set(
              name === 'storeSessionInDatabase'
                ? { storeSessionInDatabase: next === 'true' }
                : { [name]: next },
            );
          }}
          value={value}
        >
          <SelectTrigger
            aria-describedby={props['aria-describedby']}
            aria-invalid={props['aria-invalid']}
            className={cn('w-full font-normal', className)}
            id={props.id}
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {options.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ) : (
        text
      )}
      <FieldMessage editor={editor} name={name} />
      {after}
    </SettingsRow>
  );
}
