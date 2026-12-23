import { ApiClientError, useService, useToaster } from '@nocobase/app-client';
import {
  CircleCheckIcon,
  InfoIcon,
  PlugIcon,
  RotateCcwIcon,
  TriangleAlertIcon,
} from 'lucide-react';
import {
  useId,
  useState,
  type FormEvent,
  type ReactElement,
  type ReactNode,
} from 'react';

import { LazyComponent } from '../components/lazy-component.js';
import { Button } from '../components/ui/button.js';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../components/ui/dialog.js';
import { Input } from '../components/ui/input.js';
import { Label } from '../components/ui/label.js';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select.js';
import { Spinner } from '../components/ui/spinner.js';
import { Switch } from '../components/ui/switch.js';
import {
  identityChangeAccounts,
  refusalMessage,
  showChange,
  useAuthenticatorApi,
  type AuthenticatorFieldView,
  type AuthenticatorListMeta,
  type AuthenticatorTestOutcome,
  type AuthenticatorTypeView,
  type AuthenticatorView,
} from '../settings/authenticators.js';
import { clientAuthenticatorTypesToken } from '../tokens.js';
import {
  AUTHENTICATOR_NAME,
  changedValues,
  initialValues,
  missingFields,
  valueAt,
  withValue,
  type AuthenticatorValues,
} from './authenticator-values.js';
import { ConfirmDialog } from './confirm-dialog.js';
import { CopyValue } from './copy-value.js';
import { useAuthenticationTranslation } from './i18n.js';
import { ssoCallbackUrl } from './sso-config.js';

interface FormState {
  readonly type: string;
  /** `undefined` while the suggested name is used. */
  readonly name?: string;
  readonly enabled: boolean;
  readonly values: AuthenticatorValues;
}

/**
 * Adds an authenticator, or changes or shows one. Its type's fields are drawn as the server describes them, unless the
 * type brings its own form. A draft can be tested before it is saved.
 */
export function AuthenticatorFormDialog({
  authenticator,
  names,
  meta,
  authBase,
  onClose,
  onSaved,
  onConflict,
}: {
  /** The authenticator to change or show; absent to add one. */
  readonly authenticator?: AuthenticatorView;
  /** The names in use, which a new authenticator cannot take. */
  readonly names: readonly string[];
  readonly meta: AuthenticatorListMeta;
  /** Better Auth's public address, which the callback URL of a new provider starts with. */
  readonly authBase: string;
  readonly onClose: () => void;
  readonly onSaved: () => void;
  /** Somebody else saved first: read the authenticators again. */
  readonly onConflict: () => void;
}): ReactElement {
  const { t } = useAuthenticationTranslation();
  const api = useAuthenticatorApi();
  const toaster = useToaster();
  const clientTypes = useService(clientAuthenticatorTypesToken);
  const formId = useId();
  const creating = authenticator === undefined;
  const addable = meta.authenticatorTypes.filter((type) => type.addable);
  const typeOf = (name: string) =>
    meta.authenticatorTypes.find(({ type }) => type === name);
  const start = (type: AuthenticatorTypeView | undefined): FormState => ({
    type: type?.type ?? '',
    enabled: authenticator?.enabled ?? true,
    values: initialValues(type?.fields ?? [], authenticator?.values),
  });
  const [initial, setInitial] = useState(() =>
    start(creating ? addable[0] : typeOf(authenticator.type)),
  );
  const [form, setForm] = useState(initial);
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string>();
  const [testing, setTesting] = useState(false);
  const [outcome, setOutcome] = useState<AuthenticatorTestOutcome>();
  const [confirming, setConfirming] = useState<{
    readonly accounts: number;
    readonly restoring: boolean;
  }>();
  const [askingRestore, setAskingRestore] = useState(false);
  const [discarding, setDiscarding] = useState(false);

  const type = typeOf(form.type);
  const fields = type?.fields ?? [];
  const { canConfigure, storeEnabled, revision } = meta.configuration;
  const editable = canConfigure && storeEnabled;
  const readonly = new Set(authenticator?.readonlyFields);
  // A social provider returns to its own address, whatever the authenticator is called.
  const provider =
    form.type === 'social' ? valueAt(form.values, 'provider') : undefined;
  const base = typeof provider === 'string' && provider ? provider : form.type;
  let suggested = base;
  for (let index = 2; names.includes(suggested); index += 1)
    suggested = `${base}-${index}`;
  const name = authenticator?.name ?? (form.name ?? suggested).trim();
  // The only entry of its type is known by what it does; entries of the others only by their names.
  const title =
    authenticator && type && !type.multiple ? authenticator.typeLabel : name;
  const nameProblem = !creating
    ? undefined
    : !AUTHENTICATOR_NAME.test(name)
      ? 'name'
      : names.includes(name)
        ? 'nameTaken'
        : undefined;
  const missing = missingFields(fields, form.values, authenticator?.secrets);
  const changes = changedValues(initial.values, form.values);
  const dirty =
    Object.keys(changes).length > 0 ||
    form.enabled !== initial.enabled ||
    form.name !== undefined;
  // Where the provider returns to: nothing to register before the provider of a social sign-in is chosen.
  const callbackId = form.type === 'social' ? provider : name;
  const hints =
    form.type === 'social' || (creating && form.type === 'oidc')
      ? typeof callbackId === 'string' && callbackId
        ? [
            {
              label: t('authenticatorUi.form.callbackUrl'),
              value: ssoCallbackUrl(authBase, callbackId),
            },
          ]
        : []
      : (authenticator?.callbackHints ?? []);
  const settingsForm = clientTypes.get(form.type)?.settingsForm;
  const enabledHint =
    form.type === 'username' ? t('authenticatorUi.form.usernameHint') : null;
  const testable = editable && type?.testable === true;
  const restorable = editable && authenticator?.restorable === true;

  const change = (next: Partial<FormState>): void => {
    setError(undefined);
    setOutcome(undefined);
    setForm((current) => ({ ...current, ...next }));
  };
  const close = (): void => {
    if (saving) return;
    if (editable && dirty) setDiscarding(true);
    else onClose();
  };
  const valid = (): boolean => {
    setSubmitted(true);
    setError(undefined);
    return !nameProblem && !missing.length;
  };

  const save = async ({
    restoring = false,
    confirmIdentityChange = false,
  } = {}): Promise<void> => {
    setSaving(true);
    setError(undefined);
    try {
      const values = Object.keys(changes).length ? { values: changes } : {};
      const saved = creating
        ? await api.create({
            revision,
            name,
            type: form.type,
            enabled: form.enabled,
            ...values,
          })
        : await api.update(name, {
            revision,
            ...(restoring
              ? { restore: true }
              : {
                  ...(form.enabled === initial.enabled
                    ? {}
                    : { enabled: form.enabled }),
                  ...values,
                }),
            ...(confirmIdentityChange ? { confirmIdentityChange } : {}),
          });
      showChange(
        toaster,
        t(
          restoring
            ? 'authenticatorUi.restore.done'
            : 'authenticatorUi.form.saved',
          { name: title },
        ),
        saved,
      );
      onSaved();
    } catch (cause) {
      const accounts = identityChangeAccounts(cause);
      if (accounts !== undefined) setConfirming({ accounts, restoring });
      else
        setError(refusalMessage(cause, t('authenticatorUi.form.saveFailed')));
      if (
        cause instanceof ApiClientError &&
        cause.reason === 'CONFIG_REVISION_CONFLICT'
      )
        onConflict();
    } finally {
      setSaving(false);
    }
  };
  const submit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    event.stopPropagation();
    if (saving || !editable || !valid()) return;
    if (!creating && !dirty) {
      onClose();
      return;
    }
    void save();
  };
  const test = async (): Promise<void> => {
    if (!valid()) return;
    setTesting(true);
    setOutcome(undefined);
    try {
      setOutcome(await api.test(name, { type: form.type, values: changes }));
    } catch (cause) {
      setOutcome({
        ok: false,
        code: 'FAILED',
        message: refusalMessage(cause, t('authenticatorUi.form.testFailed')),
      });
    } finally {
      setTesting(false);
    }
  };

  const problemOf = (path: string): string | undefined =>
    submitted && missing.includes(path)
      ? t('authenticatorUi.form.errors.required')
      : undefined;

  return (
    <Dialog
      open
      disablePointerDismissal={saving}
      onOpenChange={(open) => {
        if (!open) close();
      }}
    >
      <DialogContent className='flex flex-col sm:max-w-xl'>
        <DialogHeader>
          <DialogTitle>
            {creating
              ? t('authenticatorUi.form.addTitle')
              : editable && title === name
                ? t('authenticatorUi.form.editTitle', { name })
                : title}
          </DialogTitle>
          {creating || title === name ? (
            <DialogDescription>
              {creating
                ? t('authenticatorUi.form.addDescription')
                : authenticator.typeLabel}
            </DialogDescription>
          ) : null}
        </DialogHeader>
        <form
          id={formId}
          noValidate
          className='-mx-6 -mb-5 grid min-h-0 gap-4 overflow-y-auto px-6 pb-5'
          onSubmit={submit}
        >
          {!editable ? (
            <Notice tone='info'>
              {canConfigure
                ? t('settings.form.storeDisabled')
                : t('settings.form.viewOnly')}
            </Notice>
          ) : null}
          {authenticator?.diagnostic ? (
            <Notice tone='warning'>{authenticator.diagnostic}</Notice>
          ) : null}
          {creating ? (
            <div className='grid items-start gap-4 sm:grid-cols-2'>
              <FormField
                id={`${formId}-type`}
                label={t('authenticatorUi.columns.type')}
              >
                <OptionSelect
                  id={`${formId}-type`}
                  disabled={saving}
                  options={addable.map((item) => ({
                    value: item.type,
                    label: item.label,
                  }))}
                  value={form.type}
                  onChange={(next) => {
                    const fresh = start(typeOf(next));
                    setInitial(fresh);
                    setForm(fresh);
                    setSubmitted(false);
                    setError(undefined);
                    setOutcome(undefined);
                  }}
                />
              </FormField>
              <FormField
                id={`${formId}-name`}
                label={t('authenticatorUi.columns.name')}
                required
                hint={t('authenticatorUi.form.nameHint')}
                problem={
                  submitted && nameProblem
                    ? t(`authenticatorUi.form.errors.${nameProblem}`)
                    : undefined
                }
              >
                <Input
                  id={`${formId}-name`}
                  autoComplete='off'
                  aria-invalid={submitted && nameProblem ? true : undefined}
                  disabled={saving}
                  value={form.name ?? suggested}
                  onChange={(event) => change({ name: event.target.value })}
                />
              </FormField>
            </div>
          ) : null}
          <div className='flex items-start gap-3'>
            <Switch
              id={`${formId}-enabled`}
              aria-describedby={
                enabledHint ? `${formId}-enabled-hint` : undefined
              }
              checked={form.enabled}
              disabled={!editable || saving || readonly.has('enabled')}
              onCheckedChange={(enabled) => change({ enabled })}
            />
            <div className='grid gap-1'>
              <Label htmlFor={`${formId}-enabled`}>
                {t('authenticatorUi.form.enabled')}
              </Label>
              {enabledHint ? (
                <p
                  id={`${formId}-enabled-hint`}
                  className='text-xs text-muted-foreground'
                >
                  {enabledHint}
                </p>
              ) : null}
            </div>
          </div>
          {hints.map((hint) => (
            <div key={hint.label} className='grid gap-1.5'>
              <p className='text-sm font-medium'>{hint.label}</p>
              <CopyValue value={hint.value} label={hint.label} />
              <p className='text-xs text-muted-foreground'>
                {t('authenticatorUi.form.callbackHint')}
              </p>
            </div>
          ))}
          {settingsForm ? (
            <LazyComponent
              loader={settingsForm}
              props={{
                name: creating && nameProblem ? '' : name,
                value: form.values,
                disabled: !editable || saving,
                onChange: (values) => change({ values }),
              }}
            />
          ) : (
            fields.map((field) => (
              <SettingField
                key={field.path}
                id={`${formId}-${field.path}`}
                field={field}
                disabled={!editable || saving || readonly.has(field.path)}
                locked={editable && readonly.has(field.path)}
                problem={problemOf(field.path)}
                secretSet={authenticator?.secrets[field.path] ?? false}
                value={valueAt(form.values, field.path)}
                onChange={(value) =>
                  change({ values: withValue(form.values, field.path, value) })
                }
              />
            ))
          )}
        </form>
        {/* Beside the buttons that ask for it, so it shows wherever the form is scrolled to. */}
        {error || outcome ? (
          <div className='grid gap-2'>
            {error ? <Notice tone='error'>{error}</Notice> : null}
            {outcome ? (
              <Notice tone={outcome.ok ? 'success' : 'error'}>
                {outcome.message ?? t('authenticatorUi.form.testPassed')}
              </Notice>
            ) : null}
          </div>
        ) : null}
        <DialogFooter>
          {/* On the left, away from Cancel and Save. */}
          {restorable ? (
            <Button
              className={testable ? undefined : 'sm:mr-auto'}
              variant='outline'
              disabled={testing || saving}
              onClick={() => setAskingRestore(true)}
            >
              <RotateCcwIcon aria-hidden />
              {t('authenticatorUi.restore.action')}
            </Button>
          ) : null}
          {testable ? (
            <Button
              className='sm:mr-auto'
              variant='outline'
              disabled={testing || saving}
              onClick={() => void test()}
            >
              {testing ? <Spinner /> : <PlugIcon aria-hidden />}
              {t('authenticatorUi.form.test')}
            </Button>
          ) : null}
          {editable ? (
            <>
              <Button variant='outline' disabled={saving} onClick={close}>
                {t('account.cancel')}
              </Button>
              <Button type='submit' form={formId} disabled={saving}>
                {saving ? <Spinner /> : null}
                {t('settings.form.save')}
              </Button>
            </>
          ) : (
            <Button onClick={onClose}>{t('authenticatorUi.close')}</Button>
          )}
        </DialogFooter>
      </DialogContent>
      <ConfirmDialog
        open={confirming !== undefined}
        title={t('authenticatorUi.identityChange.title')}
        description={t('authenticatorUi.identityChange.description', {
          name: title,
          total: confirming?.accounts ?? 0,
        })}
        action={t('authenticatorUi.identityChange.action')}
        onCancel={() => setConfirming(undefined)}
        onConfirm={() => {
          setConfirming(undefined);
          void save({
            restoring: confirming?.restoring,
            confirmIdentityChange: true,
          });
        }}
      />
      <ConfirmDialog
        open={askingRestore}
        title={t('authenticatorUi.restore.title', { name: title })}
        description={t('authenticatorUi.restore.description')}
        action={t('authenticatorUi.restore.action')}
        onCancel={() => setAskingRestore(false)}
        onConfirm={() => {
          setAskingRestore(false);
          void save({ restoring: true });
        }}
      />
      <ConfirmDialog
        open={discarding}
        title={t('settings.form.discardTitle')}
        description={t('settings.form.discardDescription')}
        action={t('settings.form.discard')}
        cancel={t('settings.form.keepEditing')}
        onCancel={() => setDiscarding(false)}
        onConfirm={onClose}
      />
    </Dialog>
  );
}

const NOTICE_TONES = {
  error: 'border-destructive/30 bg-destructive/5 text-destructive',
  warning:
    'border-(--status-warning)/30 bg-(--status-warning-background) text-(--status-warning)',
  success:
    'border-(--status-success)/30 bg-(--status-success-background) text-(--status-success)',
  info: 'bg-muted/40 text-muted-foreground',
} as const;

function Notice({
  tone,
  children,
}: {
  readonly tone: keyof typeof NOTICE_TONES;
  readonly children: ReactNode;
}): ReactElement {
  const Icon =
    tone === 'success'
      ? CircleCheckIcon
      : tone === 'info'
        ? InfoIcon
        : TriangleAlertIcon;
  return (
    <div
      role={tone === 'error' ? 'alert' : tone === 'success' ? 'status' : 'note'}
      className={`flex items-start gap-2 rounded-lg border px-4 py-2.5 text-sm ${NOTICE_TONES[tone]}`}
    >
      <Icon aria-hidden className='mt-0.5 size-4 shrink-0' />
      <span className='min-w-0 break-words'>{children}</span>
    </div>
  );
}

function FormField({
  id,
  label,
  required = false,
  hint,
  problem,
  children,
}: {
  readonly id: string;
  readonly label: string;
  readonly required?: boolean;
  readonly hint?: ReactNode;
  readonly problem?: string;
  readonly children: ReactNode;
}): ReactElement {
  return (
    <div className='grid gap-1.5'>
      <Label htmlFor={id}>
        {label}
        {required ? (
          <span aria-hidden className='-ml-1 text-destructive'>
            *
          </span>
        ) : null}
      </Label>
      {children}
      {hint ? (
        <p id={`${id}-hint`} className='text-xs text-muted-foreground'>
          {hint}
        </p>
      ) : null}
      {problem ? (
        <p role='alert' className='text-xs text-destructive'>
          {problem}
        </p>
      ) : null}
    </div>
  );
}

/** One setting, drawn as its type asks for. */
function SettingField({
  id,
  field,
  value,
  onChange,
  disabled,
  locked,
  problem,
  secretSet,
}: {
  readonly id: string;
  readonly field: AuthenticatorFieldView;
  readonly value: unknown;
  readonly onChange: (value: unknown) => void;
  readonly disabled: boolean;
  /** The deployment sets this field, so it cannot be changed here. */
  readonly locked: boolean;
  readonly problem?: string;
  readonly secretSet: boolean;
}): ReactElement {
  const { t } = useAuthenticationTranslation();
  const hint = [
    field.description,
    locked ? t('authenticatorUi.form.locked') : undefined,
  ]
    .filter(Boolean)
    .join(' ');
  const common = {
    id,
    disabled,
    'aria-invalid': problem ? (true as const) : undefined,
    'aria-describedby': hint ? `${id}-hint` : undefined,
  };
  if (field.type === 'boolean')
    return (
      <div className='flex items-start gap-3'>
        <Switch
          {...common}
          checked={value === true}
          onCheckedChange={(checked) => onChange(checked)}
        />
        <div className='grid gap-1'>
          <Label htmlFor={id}>{field.label}</Label>
          {hint ? (
            <p id={`${id}-hint`} className='text-xs text-muted-foreground'>
              {hint}
            </p>
          ) : null}
        </div>
      </div>
    );
  const text =
    typeof value === 'string' || typeof value === 'number' ? `${value}` : '';
  return (
    <FormField
      id={id}
      label={field.label}
      required={field.required && !disabled && !(field.secret && secretSet)}
      hint={
        field.type === 'array'
          ? [hint, t('authenticatorUi.form.onePerLine')]
              .filter(Boolean)
              .join(' ')
          : hint
      }
      problem={problem}
    >
      {field.options ? (
        <OptionSelect
          {...common}
          options={field.options}
          value={text}
          placeholder={t('authenticatorUi.form.choose')}
          onChange={onChange}
        />
      ) : field.type === 'array' ? (
        <textarea
          {...common}
          rows={3}
          className='w-full rounded-lg border border-input bg-transparent px-2.5 py-1.5 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm dark:bg-input/30'
          value={Array.isArray(value) ? value.join('\n') : ''}
          onChange={(event) => onChange(event.target.value.split('\n'))}
        />
      ) : (
        <Input
          {...common}
          type={
            field.secret
              ? 'password'
              : field.type === 'number'
                ? 'number'
                : 'text'
          }
          autoComplete={field.secret ? 'new-password' : 'off'}
          placeholder={
            field.secret && secretSet
              ? t('authenticatorUi.form.keepSecret')
              : field.placeholder
          }
          value={text}
          onChange={(event) =>
            onChange(
              field.type === 'number' && event.target.value !== ''
                ? Number(event.target.value)
                : event.target.value,
            )
          }
        />
      )}
    </FormField>
  );
}

function OptionSelect({
  options,
  value,
  placeholder,
  onChange,
  disabled,
  ...trigger
}: {
  readonly id: string;
  readonly options: readonly {
    readonly value: string;
    readonly label: string;
  }[];
  readonly value: string;
  readonly placeholder?: string;
  readonly onChange: (value: string) => void;
  readonly disabled?: boolean;
  readonly 'aria-invalid'?: true;
  readonly 'aria-describedby'?: string;
}): ReactElement {
  return (
    <Select
      items={[...options]}
      value={options.some((option) => option.value === value) ? value : null}
      disabled={disabled}
      onValueChange={(next) => {
        if (typeof next === 'string') onChange(next);
      }}
    >
      <SelectTrigger {...trigger} className='w-full font-normal'>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
