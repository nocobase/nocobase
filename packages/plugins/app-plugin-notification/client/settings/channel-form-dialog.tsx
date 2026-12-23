import { ApiClientError } from '@nocobase/app-client';
import { cn } from 'cn';
import {
  ChevronRightIcon,
  CircleAlertIcon,
  FileTextIcon,
  InfoIcon,
  TriangleAlertIcon,
} from 'lucide-react';
import {
  useId,
  useRef,
  useState,
  type FormEvent,
  type ReactElement,
  type ReactNode,
} from 'react';

import {
  NOTIFICATION_CHANNEL_NAME_PATTERN,
  SMTP_DESTINATION_FIELDS,
  type NotificationSettingFieldView,
  type NotificationSettingsConfiguration,
} from '../../shared/settings.js';
import { Button } from '../components/ui/button.js';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '../components/ui/collapsible.js';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../components/ui/dialog.js';
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from '../components/ui/field.js';
import { Input } from '../components/ui/input.js';
import { Spinner } from '../components/ui/spinner.js';
import { Switch } from '../components/ui/switch.js';
import {
  failedFields,
  failureMessage,
  refusedPaths,
  useNotificationText,
  type RefusedPath,
} from '../text.js';
import type {
  NotificationChannelTypeInfo,
  NotificationChannelView,
} from './api.js';
import { useChannelTypeDisplay } from './channel-display.js';
import { useDiscardConfirm, useSavedToast } from './guards.js';
import { useSettingsApi } from './hooks.js';
import { OptionSelect, SettingInput } from './setting-fields.js';
import {
  settingChanged,
  settingDraft,
  settingValue,
  type SettingDraft,
} from './setting-values.js';
import {
  ChannelTypeIcon,
  IssueMessage,
  type SettingsLinkTarget,
} from './shared.js';

interface ChannelForm {
  readonly type: string;
  readonly name: string;
  readonly enabled: boolean;
  readonly values: Readonly<Record<string, SettingDraft>>;
}

type FieldProblem =
  | 'required'
  | 'range'
  | 'whole'
  | 'rateLimit'
  | 'name'
  | 'invalid'
  | 'passwordNeedsUser'
  | 'userNeedsPassword';

/** Whether a field's input holds something, or, for a secret left empty, a value saved before. */
function filled(
  field: NotificationSettingFieldView | undefined,
  draft: SettingDraft | undefined,
  saved: boolean,
): boolean {
  if (!field) return false;
  const result = settingValue(field, draft ?? settingDraft(field, undefined));
  return ('value' in result && result.value !== null) || saved;
}

/** The fields shown for the form's values: those whose `when` matches. */
function shownFields(
  fields: readonly NotificationSettingFieldView[],
  values: ChannelForm['values'],
): readonly NotificationSettingFieldView[] {
  return fields.filter(
    (field) => !field.when || values[field.when.field] === field.when.equals,
  );
}

function initialForm(
  channel: NotificationChannelView | undefined,
  type: NotificationChannelTypeInfo | undefined,
): ChannelForm {
  const fields = type?.fields ?? [];
  const saved = channel?.config?.values ?? {};
  return {
    type: channel?.type ?? type?.type ?? '',
    name: channel?.name ?? '',
    enabled:
      typeof saved.enabled === 'boolean'
        ? saved.enabled
        : (channel?.enabled ?? true),
    values: Object.fromEntries(
      fields.map((field) => [field.key, settingDraft(field, saved[field.key])]),
    ),
  };
}

/**
 * What is wrong with the form, by field; a stored SMTP password is valid only for its original destination. A sign-in to the mail
 * server needs both its user name and its password, or neither.
 */
function formProblems(
  form: ChannelForm,
  fields: readonly NotificationSettingFieldView[],
  creating: boolean,
  names: readonly string[],
  requirePassword: boolean,
  savedSecrets: Readonly<Record<string, boolean>> = {},
): Readonly<Record<string, FieldProblem>> {
  const problems: Record<string, FieldProblem> = {};
  if (creating) {
    const name = form.name.trim();
    if (!name) problems.name = 'required';
    else if (
      !NOTIFICATION_CHANNEL_NAME_PATTERN.test(name) ||
      names.includes(name)
    )
      problems.name = 'name';
  }
  for (const field of shownFields(fields, form.values)) {
    const draft = form.values[field.key] ?? settingDraft(field, undefined);
    const result = settingValue(field, draft);
    if ('error' in result) problems[field.key] = result.error;
    else if (
      field.required &&
      result.value === null &&
      (creating || field.input !== 'secret')
    )
      problems[field.key] = 'required';
  }
  const shown = shownFields(fields, form.values);
  const user = shown.find((field) => field.key === 'auth.user');
  const pass = shown.find((field) => field.key === 'auth.pass');
  if (pass && requirePassword && !filled(pass, form.values[pass.key], false))
    problems[pass.key] = 'required';
  if (user && pass && !problems['auth.user'] && !problems['auth.pass']) {
    const hasUser = filled(user, form.values[user.key], false);
    const hasPass = filled(
      pass,
      form.values[pass.key],
      !creating && savedSecrets[pass.key] === true,
    );
    if (hasUser && !hasPass) problems[pass.key] = 'userNeedsPassword';
    else if (hasPass && !hasUser) problems[user.key] = 'passwordNeedsUser';
  }
  return problems;
}

/**
 * Adds a channel, or changes or only shows one: its type's fields as the plugin that provides it declares them, with
 * what should be fixed above them. Secrets are never shown; one left empty keeps its value.
 */
export function ChannelFormDialog({
  channel,
  initialType,
  types,
  names,
  configuration,
  onClose,
  onSaved,
  onConflict,
  onGuide,
  onIssueLink,
}: {
  /** The channel to change or show; absent to add one. */
  readonly channel?: NotificationChannelView;
  /** The type a new channel starts at, when it can be added; the first addable type otherwise. */
  readonly initialType?: string;
  /** Every channel type the server describes; one is added only when it is `addable`. */
  readonly types: readonly NotificationChannelTypeInfo[];
  /** The names in use, which a new channel cannot take. */
  readonly names: readonly string[];
  readonly configuration?: NotificationSettingsConfiguration;
  readonly onClose: () => void;
  readonly onSaved: () => void;
  /** Somebody else saved first: load the channels again. */
  readonly onConflict: () => void;
  /** Opens the guide to changing channels in config.yml, when they cannot be changed here. */
  readonly onGuide?: (type: string) => void;
  /** Goes to the place on the page an issue links to, after the dialog closes. */
  readonly onIssueLink?: (link: SettingsLinkTarget) => void;
}): ReactElement {
  const { t, language } = useNotificationText();
  const api = useSettingsApi();
  const display = useChannelTypeDisplay();
  const showSaved = useSavedToast();
  const formId = useId();
  // Read-only, every input is disabled and the first focusable control is far down the form; focusing it would
  // scroll the problems and the read-only note out of view, so focus Close instead.
  const closeRef = useRef<HTMLButtonElement>(null);
  const creating = channel === undefined;
  const addable = types.filter((item) => item.addable);
  const typeOf = (name: string) => types.find((item) => item.type === name);
  const editable = creating || channel.config?.editable === true;
  const [state, setState] = useState(() => {
    const start = initialForm(
      channel,
      creating
        ? (addable.find((item) => item.type === initialType) ?? addable[0])
        : typeOf(channel.type),
    );
    return { initial: start, values: start, revision: configuration?.revision };
  });
  // Somebody else saved first: go over the channel as it is now and keep what was changed here.
  if (
    !creating &&
    configuration?.revision !== undefined &&
    state.revision !== configuration.revision
  ) {
    const latest = initialForm(channel, typeOf(channel.type));
    const changed = Object.fromEntries(
      Object.entries(state.values.values).filter(([key, value]) =>
        settingChanged(state.initial.values[key] ?? '', value),
      ),
    );
    setState({
      initial: latest,
      values: {
        ...latest,
        ...(state.values.enabled !== state.initial.enabled
          ? { enabled: state.values.enabled }
          : {}),
        values: { ...latest.values, ...changed },
      },
      revision: configuration.revision,
    });
  }
  const { initial, values: form } = state;
  const type = typeOf(form.type);
  const fields = type?.fields ?? [];
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string>();
  const [rejected, setRejected] = useState<readonly string[]>([]);
  // The server's reasons for refusing the configuration: by field where a path names one, the rest for the alert.
  const [refusals, setRefusals] = useState<{
    readonly fields: Readonly<Record<string, string>>;
    readonly others: readonly string[];
  }>({ fields: {}, others: [] });
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const dirty = JSON.stringify(form) !== JSON.stringify(initial);
  const discard = useDiscardConfirm(editable && dirty);
  const requirePassword =
    channel?.config?.secrets['auth.pass'] === true &&
    SMTP_DESTINATION_FIELDS.some((key) => {
      const field = fields.find((item) => item.key === key);
      if (!field) return false;
      const draft = settingValue(field, form.values[key] ?? '');
      const original = settingValue(field, initial.values[key] ?? '');
      return (
        'value' in draft &&
        'value' in original &&
        draft.value !== original.value
      );
    });
  const problems = formProblems(
    form,
    fields,
    creating,
    names,
    requirePassword,
    channel?.config?.secrets,
  );
  const shown = shownFields(fields, form.values);
  const readonlyFields = new Set(channel?.config?.readonlyFields ?? []);
  const environment = channel?.config?.environment ?? {};
  const set = (change: Partial<ChannelForm>) => {
    setError(undefined);
    setRejected([]);
    setRefusals({ fields: {}, others: [] });
    setState((current) => ({
      ...current,
      values: { ...current.values, ...change },
    }));
  };
  const setValue = (key: string, value: SettingDraft) =>
    set({ values: { ...form.values, [key]: value } });
  const problemOf = (key: string): FieldProblem | undefined =>
    (submitted ? problems[key] : undefined) ??
    (rejected.includes(key) || refusals.fields[key] !== undefined
      ? 'invalid'
      : undefined);
  const close = () => {
    if (!saving) discard.confirm(onClose);
  };
  const submit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    event.stopPropagation();
    if (saving || !editable) return;
    setSubmitted(true);
    setError(undefined);
    const wrong = Object.keys(problems);
    if (wrong.length) {
      if (shown.some((field) => field.advanced && wrong.includes(field.key)))
        setAdvancedOpen(true);
      return;
    }
    const payload: Record<string, string | number | boolean | null> = {};
    for (const field of shown) {
      const draft = form.values[field.key];
      if (draft === undefined) continue;
      if (!creating && !settingChanged(initial.values[field.key] ?? '', draft))
        continue;
      const result = settingValue(field, draft);
      if ('error' in result) continue;
      const { value } = result;
      if (field.input === 'secret' && value === null) continue;
      if (creating && value === null) continue;
      if (value !== null && typeof value === 'object') continue;
      payload[field.key] = value;
    }
    // Nothing changed: there is nothing to save or restart for.
    if (
      !creating &&
      form.enabled === initial.enabled &&
      Object.keys(payload).length === 0
    ) {
      onClose();
      return;
    }
    setSaving(true);
    try {
      const change = creating
        ? await api.createChannel({
            name: form.name.trim(),
            type: form.type,
            ...(form.enabled ? {} : { enabled: false }),
            values: payload as Record<string, string | number | boolean>,
          })
        : await api.updateChannel(channel.name, {
            revision: configuration?.revision ?? '',
            ...(form.enabled !== initial.enabled
              ? { enabled: form.enabled }
              : {}),
            values: payload,
          });
      showSaved(
        t('channels.form.saved', {
          name: creating ? form.name.trim() : channel.name,
        }),
        change,
      );
      onSaved();
    } catch (cause) {
      setError(failureMessage(cause, t('channels.form.saveFailed')));
      setRejected(failedFields(cause));
      setRefusals(
        placeRefusals(
          refusedPaths(cause),
          creating ? form.name.trim() : channel.name,
          shown,
        ),
      );
      if (cause instanceof ApiClientError && cause.status === 409) onConflict();
    } finally {
      setSaving(false);
    }
  };
  const issues = channel?.enabled ? (channel.issues ?? []) : [];
  const readonlyNote = editable
    ? undefined
    : readonlyReason(channel, configuration, t);
  const fieldRow = (field: NotificationSettingFieldView): ReactElement => {
    const id = `${formId}-${field.key}`;
    const problem = problemOf(field.key);
    const replacePassword = field.key === 'auth.pass' && requirePassword;
    const variable = environment[field.key];
    const options =
      field.input === 'select'
        ? [
            ...(field.required
              ? []
              : [{ value: '', label: t('settings.form.useDefault') }]),
            ...(field.options ?? []),
          ]
        : undefined;
    const descriptionId = field.description ? `${id}-description` : undefined;
    // A switch declared beside this field, such as TLS beside the port, shares its row.
    const companion = shown.find(
      (other) => other.beside === field.key && other.input === 'switch',
    );
    const companionId = companion ? `${formId}-${companion.key}` : undefined;
    const input = (
      <SettingInput
        field={field}
        id={id}
        value={form.values[field.key] ?? settingDraft(field, undefined)}
        onChange={(value) => setValue(field.key, value)}
        disabled={!editable || saving || readonlyFields.has(field.key)}
        invalid={problem !== undefined}
        describedBy={descriptionId}
        secretSet={
          replacePassword ? false : channel?.config?.secrets[field.key]
        }
        options={options}
      />
    );
    const control =
      companion && companionId ? (
        <div className='flex flex-wrap items-center gap-x-4 gap-y-2'>
          {input}
          <span className='flex items-center gap-2'>
            <SettingInput
              field={companion}
              id={companionId}
              value={
                form.values[companion.key] ?? settingDraft(companion, undefined)
              }
              onChange={(value) => setValue(companion.key, value)}
              disabled={
                !editable || saving || readonlyFields.has(companion.key)
              }
              secretSet={undefined}
            />
            <FieldLabel htmlFor={companionId}>{companion.label}</FieldLabel>
          </span>
        </div>
      ) : (
        input
      );
    const companionVariable = companion
      ? environment[companion.key]
      : undefined;
    return (
      <Field
        key={field.key}
        data-invalid={problem ? true : undefined}
        className={cn(
          field.input === 'switch' && 'flex-row items-start gap-3 *:w-auto',
        )}
      >
        {field.input === 'switch' ? (
          <>
            {control}
            <div className='grid gap-1'>
              <FieldLabel htmlFor={id}>{field.label}</FieldLabel>
              {field.description ? (
                <FieldDescription id={descriptionId}>
                  {field.description}
                </FieldDescription>
              ) : null}
            </div>
          </>
        ) : (
          <>
            <FieldLabel htmlFor={id}>
              {field.label}
              {editable &&
              (replacePassword ||
                (field.required && (creating || field.input !== 'secret'))) ? (
                <span aria-hidden='true' className='text-destructive'>
                  *
                </span>
              ) : null}
            </FieldLabel>
            {control}
            {field.description ? (
              <FieldDescription id={descriptionId}>
                {field.description}
              </FieldDescription>
            ) : null}
          </>
        )}
        {variable ? (
          <FieldDescription>
            {t('settings.form.setByEnvironment', { name: variable })}
          </FieldDescription>
        ) : null}
        {companion && companionVariable ? (
          <FieldDescription>
            {companion.label}:{' '}
            {t('settings.form.setByEnvironment', { name: companionVariable })}
          </FieldDescription>
        ) : null}
        {problem ? (
          <FieldError>
            {problem === 'invalid' && refusals.fields[field.key]
              ? refusals.fields[field.key]
              : t(`settings.form.errors.${problem}`, {
                  min: field.min,
                  max: field.max,
                })}
          </FieldError>
        ) : null}
      </Field>
    );
  };
  // A switch shown beside another shown field renders in that field's row.
  const inline = (field: NotificationSettingFieldView) =>
    field.beside !== undefined &&
    shown.some((other) => other.key === field.beside);
  const basic = shown.filter((field) => !field.advanced && !inline(field));
  const advanced = shown.filter((field) => field.advanced && !inline(field));
  const title = creating
    ? t('channels.form.addTitle')
    : editable
      ? t('channels.form.editTitle')
      : t('channels.form.viewTitle');
  return (
    <Dialog
      onOpenChange={(open) => {
        if (!open) close();
      }}
      open
      disablePointerDismissal={saving}
    >
      <DialogContent
        className='flex flex-col sm:max-w-xl'
        initialFocus={editable ? true : closeRef}
      >
        <DialogHeader>
          <DialogTitle className='flex items-center gap-2'>
            {channel ? (
              <ChannelTypeIcon channel={channel} className='size-4' />
            ) : null}
            {title}
          </DialogTitle>
          {channel ? (
            <DialogDescription>
              {display.typeName(channel)} ·{' '}
              <code className='break-all'>{channel.name}</code>
            </DialogDescription>
          ) : null}
        </DialogHeader>
        <form
          className='-mx-6 -mb-5 min-h-0 overflow-y-auto px-6 pb-5'
          id={formId}
          noValidate
          onSubmit={(event) => void submit(event)}
        >
          <FieldGroup className='gap-4'>
            {error ? (
              <p
                className='flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-2.5 text-sm text-destructive'
                role='alert'
              >
                <TriangleAlertIcon
                  aria-hidden='true'
                  className='mt-0.5 size-4 shrink-0'
                />
                <span className='grid gap-1'>
                  {error}
                  {refusals.others.length ? (
                    <ul className='list-disc pl-4'>
                      {refusals.others.map((reason) => (
                        <li key={reason}>{reason}</li>
                      ))}
                    </ul>
                  ) : null}
                </span>
              </p>
            ) : null}
            {issues.length ? (
              <ul
                className='grid gap-1.5 rounded-lg border border-(--status-warning)/30 bg-(--status-warning-background) px-4 py-2.5 text-sm text-(--status-warning)'
                role='note'
                aria-label={t('channels.attention')}
              >
                {issues.map((issue) => (
                  <li className='flex items-start gap-2' key={issue.message}>
                    <CircleAlertIcon
                      aria-hidden='true'
                      className='mt-0.5 size-4 shrink-0'
                    />
                    <IssueMessage
                      issue={issue}
                      onLink={
                        onIssueLink
                          ? (link) => {
                              onClose();
                              onIssueLink(link);
                            }
                          : undefined
                      }
                    />
                  </li>
                ))}
              </ul>
            ) : null}
            {channel?.config?.usedBy?.length ? (
              <p className='text-sm text-muted-foreground' role='note'>
                {t('channels.form.usedBy', {
                  users: new Intl.ListFormat(language, {
                    type: 'conjunction',
                  }).format(channel.config.usedBy),
                })}
              </p>
            ) : null}
            {readonlyNote ? (
              <p
                className='flex items-start gap-2 rounded-lg border bg-muted/40 px-4 py-2.5 text-sm text-muted-foreground'
                role='note'
              >
                <InfoIcon
                  aria-hidden='true'
                  className='mt-0.5 size-4 shrink-0'
                />
                {readonlyNote}
              </p>
            ) : null}
            <div className='grid items-start gap-4 sm:grid-cols-2'>
              <Field>
                <FieldLabel id={`${formId}-type`}>
                  {t('channels.config.type')}
                </FieldLabel>
                <OptionSelect
                  aria-labelledby={`${formId}-type`}
                  disabled={!creating || saving}
                  onValueChange={(next) => {
                    const nextType = typeOf(next);
                    set({
                      type: next,
                      values: initialForm(undefined, nextType).values,
                    });
                    setSubmitted(false);
                  }}
                  options={(creating ? addable : [type ?? channel]).flatMap(
                    (item) =>
                      item
                        ? [{ value: item.type, label: display.typeName(item) }]
                        : [],
                  )}
                  value={form.type}
                />
              </Field>
              <Field data-invalid={problemOf('name') ? true : undefined}>
                <FieldLabel htmlFor={`${formId}-name`}>
                  {t('channels.config.name')}
                  {creating ? (
                    <span aria-hidden='true' className='text-destructive'>
                      *
                    </span>
                  ) : null}
                </FieldLabel>
                <Input
                  id={`${formId}-name`}
                  aria-invalid={problemOf('name') ? true : undefined}
                  autoComplete='off'
                  disabled={!creating || saving}
                  placeholder='ops-email'
                  value={form.name}
                  onChange={(event) => set({ name: event.target.value })}
                />
                {problemOf('name') ? (
                  <FieldError>
                    {t(`settings.form.errors.${problemOf('name')}`)}
                  </FieldError>
                ) : null}
              </Field>
            </div>
            <Field className='flex-row items-start gap-3 *:w-auto'>
              <Switch
                id={`${formId}-enabled`}
                checked={form.enabled}
                disabled={!editable || saving || readonlyFields.has('enabled')}
                onCheckedChange={(enabled) => set({ enabled })}
              />
              <FieldLabel htmlFor={`${formId}-enabled`}>
                {t('channels.config.enabled')}
              </FieldLabel>
            </Field>
            {basic.map(fieldRow)}
            {!fields.length && channel ? (
              <SummaryRows channel={channel} />
            ) : null}
            {advanced.length ? (
              <Collapsible onOpenChange={setAdvancedOpen} open={advancedOpen}>
                <CollapsibleTrigger className='flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground'>
                  <ChevronRightIcon
                    aria-hidden='true'
                    className={cn(
                      'size-4 transition-transform',
                      advancedOpen && 'rotate-90',
                    )}
                  />
                  {t('settings.form.advanced')}
                </CollapsibleTrigger>
                <CollapsibleContent className='mt-4 grid gap-4'>
                  {advanced.map(fieldRow)}
                </CollapsibleContent>
              </Collapsible>
            ) : null}
          </FieldGroup>
        </form>
        <DialogFooter>
          {onGuide && !editable && channel ? (
            <Button
              className='sm:mr-auto'
              onClick={() => onGuide(channel.type)}
              variant='outline'
            >
              <FileTextIcon aria-hidden='true' />
              {t('channels.config.howToChange')}
            </Button>
          ) : null}
          {editable ? (
            <>
              <Button disabled={saving} onClick={close} variant='outline'>
                {t('common.cancel')}
              </Button>
              <Button disabled={saving} form={formId} type='submit'>
                {saving ? <Spinner aria-hidden /> : null}
                {t('settings.form.save')}
              </Button>
            </>
          ) : (
            <Button onClick={onClose} ref={closeRef}>
              {t('common.close')}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
      {discard.dialog}
    </Dialog>
  );
}

/** Why a channel cannot be changed here, in a sentence. */
function readonlyReason(
  channel: NotificationChannelView | undefined,
  configuration: NotificationSettingsConfiguration | undefined,
  t: (key: string, options?: Record<string, unknown>) => string,
): ReactNode {
  if (!channel) return undefined;
  if (channel.channelType === 'in-app')
    return t('channels.form.readonly.builtin');
  if (!configuration || !channel.config)
    return t('channels.form.readonly.config');
  // Where the channel comes from, after a reason that does not say so itself.
  const from = (reason: string): string =>
    `${t(reason)} ${t(`settings.form.channelSource.${channel.config?.source ?? 'config'}`)}`;
  if (!configuration.canConfigure)
    return from('channels.form.readonly.permission');
  const reason = channel.config.readonlyReason;
  if (reason === 'storeDisabled' || !configuration.storeEnabled)
    // That sentence already names config.yml; say so only when the channel comes from somewhere else.
    return channel.config.source === 'config'
      ? t('channels.form.readonly.storeDisabled')
      : from('channels.form.readonly.storeDisabled');
  if (reason === 'locked') return from('channels.form.readonly.locked');
  if (channel.config.source === 'environment')
    return t('settings.form.channelSource.environment');
  return t(
    channel.config.source === 'code'
      ? 'channels.form.readonly.code'
      : 'channels.form.readonly.config',
  );
}

/** The settings a channel type without form fields reports, with secrets only as set or not. */
function SummaryRows({
  channel,
}: {
  readonly channel: NotificationChannelView;
}): ReactElement | null {
  const { t, text } = useNotificationText();
  if (!channel.summary.length) return null;
  return (
    <dl className='grid grid-cols-[minmax(6rem,auto)_1fr] gap-x-4 gap-y-2 rounded-lg border p-4 text-sm'>
      {channel.summary.map((item) => (
        <div className='contents' key={text(item.label)}>
          <dt className='text-muted-foreground'>{text(item.label)}</dt>
          <dd className='min-w-0'>
            {item.status === 'unset' ? (
              <span className='text-(--status-warning)'>
                {t('channels.config.unset')}
              </span>
            ) : item.status === 'set' ? (
              t('channels.config.set')
            ) : (
              <code className='break-all'>{item.value}</code>
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/**
 * Places the reasons a refusal of the configuration gives: a path inside this channel or its mailer
 * (`notification.channels.<name>.<field>`, `mailers.<name>.<field>`) goes under the fields it names, `auth` under both
 * `auth.user` and `auth.pass`; any other path, such as the default mailer, is listed with its path in the alert.
 */
function placeRefusals(
  refused: readonly RefusedPath[],
  name: string,
  fields: readonly NotificationSettingFieldView[],
): {
  readonly fields: Readonly<Record<string, string>>;
  readonly others: readonly string[];
} {
  const placed: Record<string, string> = {};
  const others: string[] = [];
  const prefixes = [`notification.channels.${name}.`, `mailers.${name}.`];
  for (const { path, message } of refused) {
    const prefix = prefixes.find((item) => path.startsWith(item));
    const rest = prefix ? path.slice(prefix.length) : undefined;
    const targets = rest
      ? fields.filter(
          (field) =>
            field.key === rest ||
            field.key.startsWith(`${rest}.`) ||
            rest.startsWith(`${field.key}.`),
        )
      : [];
    if (targets.length)
      for (const field of targets) placed[field.key] = message || path;
    else others.push(message ? `${path}: ${message}` : path);
  }
  return { fields: placed, others };
}
