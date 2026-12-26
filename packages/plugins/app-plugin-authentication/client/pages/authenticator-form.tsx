import { ApiClientError, useService, useToaster } from '@nocobase/app-client';
import { cn } from 'cn';
import { ChevronRightIcon, PlugIcon, RotateCcwIcon } from 'lucide-react';
import {
  useEffect,
  useId,
  useState,
  type FormEvent,
  type ReactElement,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';

import { LazyComponent } from '../components/lazy-component.js';
import { Button } from '../components/ui/button.js';
import { Input } from '../components/ui/input.js';
import { Spinner } from '../components/ui/spinner.js';
import {
  identityChangeAccounts,
  refusalMessage,
  showChange,
  useAuthenticatorApi,
  type AuthenticatorChange,
  type AuthenticatorFieldView,
  type AuthenticatorListMeta,
  type AuthenticatorTypeView,
  type AuthenticatorView,
} from '../settings/authenticators.js';
import { clientAuthenticatorTypesToken } from '../tokens.js';
import { FieldPair, FormField, SettingField } from './authenticator-fields.js';
import {
  AUTHENTICATOR_NAME,
  changedValues,
  fieldRows,
  initialValues,
  isFieldUsed,
  missingFields,
  rebasedValues,
  valueAt,
  withoutUnused,
  withValue,
  type AuthenticatorValues,
} from './authenticator-values.js';
import { authenticatorTitle } from './authenticator-items.js';
import { ConfirmDialog } from './confirm-dialog.js';
import { CopyValue } from './copy-value.js';
import { useAuthenticationTranslation } from './i18n.js';
import { SaveBar } from './save-bar.js';
import { CompanionRow, SettingsGroup } from './settings-rows.js';
import { ssoCallbackUrl } from './sso-config.js';
import { useCompanionSwitch } from './use-companion-switch.js';
import { useLeaveGuard } from './use-leave-guard.js';

/** What both adding and changing an authenticator need. */
interface AuthenticatorFormProps {
  readonly type: AuthenticatorTypeView;
  /** Chooses the type of a new authenticator, beside its name. */
  readonly typeField?: ReactNode;
  /** The authenticator to change or show; absent to add one. */
  readonly authenticator?: AuthenticatorView;
  /** The bearer tokens the command line calls the API with, turned on or off with the settings of its sign-in. */
  readonly bearer?: AuthenticatorView;
  /** What the reader knows it by. */
  readonly title?: string;
  /** The names in use, which a new authenticator cannot take. */
  readonly names: readonly string[];
  readonly configuration: AuthenticatorListMeta['configuration'];
  /** The authenticators are being read again: a save waits for their revision. */
  readonly reloading: boolean;
  /** Better Auth's public address, which the callback URL of a new provider starts with. */
  readonly authBase: string;
  /** After a save. */
  readonly onSaved: (saved: Pick<AuthenticatorView, 'name' | 'type'>) => void;
  /** Where the button that tests the draft goes, in the header above the form; `null` until that is there. */
  readonly testSlot: HTMLElement | null;
  /** Leaves adding an authenticator. */
  readonly onCancel?: () => void;
  /** Somebody else saved first: read the authenticators again. */
  readonly onConflict: () => void;
}

/**
 * The settings of an authenticator, new or saved. Its type's fields are drawn as the server describes them, unless the
 * type brings its own form. A draft can be tested before it is saved; what the server has can change under it, such as
 * when the authenticator is turned on or off, and the draft stays.
 */
export function AuthenticatorForm({
  type,
  typeField,
  authenticator,
  bearer,
  title,
  names,
  configuration,
  reloading,
  authBase,
  onSaved,
  testSlot,
  onCancel,
  onConflict,
}: AuthenticatorFormProps): ReactElement {
  const { t } = useAuthenticationTranslation();
  const api = useAuthenticatorApi();
  const toaster = useToaster();
  const settingsForm = useService(clientAuthenticatorTypesToken).get(
    type.type,
  )?.settingsForm;
  const formId = useId();
  const creating = authenticator === undefined;
  const { fields } = type;
  const { canConfigure, storeEnabled, revision } = configuration;
  const editable = canConfigure && storeEnabled;
  const readonly = new Set(authenticator?.readonlyFields);

  const saved = initialValues(fields, authenticator?.values);
  const [read, setRead] = useState(saved);
  /** What the draft is a change of: what the server has, or what was just saved until that is read. */
  const [base, setBase] = useState(saved);
  const [values, setValues] = useState(saved);
  // The server's values changed under the form: the draft keeps what was changed here over them.
  if (JSON.stringify(saved) !== JSON.stringify(read)) {
    setRead(saved);
    setBase(saved);
    setValues(rebasedValues(base, values, saved));
  }
  const companion = useCompanionSwitch(bearer);
  /** `undefined` while the suggested name is used. */
  const [typedName, setTypedName] = useState<string>();
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  /** The authenticator that was added, which leaves the form. */
  const [added, setAdded] = useState<string>();
  const [confirming, setConfirming] = useState<{
    readonly accounts: number;
    readonly restoring: boolean;
  }>();
  const [askingRestore, setAskingRestore] = useState(false);

  // A social provider returns to its own address, whatever the authenticator is called.
  const provider =
    type.type === 'social' ? valueAt(values, 'provider') : undefined;
  const wanted =
    typeof provider === 'string' && provider ? provider : type.type;
  let suggested = wanted;
  for (let index = 2; names.includes(suggested); index += 1)
    suggested = `${wanted}-${index}`;
  const name = authenticator?.name ?? (typedName ?? suggested).trim();
  const shownName =
    title ?? authenticatorTitle({ name, typeLabel: type.label, values }, type);
  const nameProblem = !creating
    ? undefined
    : !AUTHENTICATOR_NAME.test(name)
      ? 'name'
      : names.includes(name)
        ? 'nameTaken'
        : undefined;
  // A setting the others leave without use, such as the tenant of another provider than Microsoft, is not shown and is
  // removed by the next save. The draft keeps it, in case the choice is taken back.
  const used = (from: AuthenticatorValues): AuthenticatorValues =>
    withoutUnused(type.type, fields, from, readonly);
  const missing = missingFields(fields, used(values), authenticator?.secrets);
  const changes = changedValues(base, used(values));
  const changed =
    Object.keys(changedValues(used(base), used(values))).length > 0;
  const dirty =
    added === undefined &&
    (changed || typedName !== undefined || companion?.dirty === true);
  const { dialog: leaveDialog } = useLeaveGuard(editable && dirty);
  // Once the form reports itself clean, so leaving it does not ask about what was just saved.
  useEffect(() => {
    if (added !== undefined) onSaved({ name: added, type: type.type });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [added]);

  // Where the provider returns to: nothing to register before the provider of a social sign-in is chosen.
  const callbackId = type.type === 'social' ? provider : name;
  const hints =
    type.type === 'social' || (creating && type.type === 'oidc')
      ? typeof callbackId === 'string' && callbackId
        ? [
            {
              label: t('authenticatorUi.form.callbackUrl'),
              value: ssoCallbackUrl(authBase, callbackId),
            },
          ]
        : []
      : (authenticator?.callbackHints ?? []).map((hint) =>
          // Without a public origin the server knows only the path; the provider needs the whole address.
          hint.value.startsWith('/')
            ? { ...hint, value: `${window.location.origin}${hint.value}` }
            : hint,
        );
  // A form of the type's own shows the address itself while one is added: only the type knows whether it needs one.
  const callbackUrl =
    hints[0]?.value ??
    (creating && type.type !== 'social' && !nameProblem
      ? ssoCallbackUrl(authBase, name)
      : undefined);
  const testable = editable && type.testable;
  const restorable = editable && authenticator?.restorable === true;
  const visible = fields.filter(({ path }) =>
    isFieldUsed(type.type, path, values),
  );
  const shown = visible.filter(({ advanced }) => !advanced);
  const advanced = visible.filter((field) => field.advanced);

  const problems = submitted
    ? Object.fromEntries(
        missing.map((path) => [
          path,
          t('authenticatorUi.form.errors.required'),
        ]),
      )
    : {};
  const valid = (): boolean => {
    setSubmitted(true);
    if (!nameProblem && !missing.length) return true;
    const first = nameProblem ? 'name' : missing[0];
    // Rendered open by then, when the field is among the advanced ones.
    requestAnimationFrame(() =>
      document.getElementById(`${formId}-${first}`)?.focus(),
    );
    return false;
  };
  const discard = (): void => {
    setValues(base);
    setTypedName(undefined);
    companion?.discard();
    setSubmitted(false);
  };

  const save = async ({
    restoring = false,
    confirmIdentityChange = false,
  } = {}): Promise<void> => {
    setSaving(true);
    /** The settings were saved, so a refusal after that is only about the switch. */
    let partly = false;
    try {
      const input = changed ? { values: changes } : {};
      let result: AuthenticatorChange | undefined;
      if (creating)
        result = await api.create({
          revision,
          name,
          type: type.type,
          enabled: true,
          ...input,
        });
      else if (restoring || changed) {
        result = await api.update(name, {
          revision,
          ...(restoring ? { restore: true } : input),
          ...(confirmIdentityChange ? { confirmIdentityChange } : {}),
        });
        // What was saved is what the server has until it is read again; a typed secret is not shown any longer.
        const next = initialValues(fields, restoring ? base : used(values));
        setBase(next);
        setValues(next);
        setSubmitted(false);
      }
      if (companion?.dirty && !restoring) {
        partly = result !== undefined;
        // The first save moved the configuration on, so the switch is saved over what it is now.
        const switched = await companion.save(
          partly ? await api.revision() : revision,
        );
        if (!result?.hint) result = switched;
      }
      if (result)
        showChange(
          toaster,
          t(
            restoring
              ? 'authenticatorUi.restore.done'
              : creating
                ? 'authenticatorUi.form.added'
                : 'authenticatorUi.form.saved',
            { name: shownName },
          ),
          result,
        );
      if (creating) setAdded(name);
      else onSaved({ name, type: type.type });
    } catch (cause) {
      const accounts = identityChangeAccounts(cause);
      if (accounts !== undefined) setConfirming({ accounts, restoring });
      else {
        const reason = refusalMessage(
          cause,
          t('authenticatorUi.form.saveFailed'),
        );
        toaster.show({
          type: 'error',
          title: partly ? t('settings.form.errors.partial') : reason,
          ...(partly ? { description: reason } : {}),
        });
      }
      if (
        partly ||
        (cause instanceof ApiClientError &&
          cause.reason === 'CONFIG_REVISION_CONFLICT')
      )
        onConflict();
    } finally {
      setSaving(false);
    }
  };
  const submit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    event.stopPropagation();
    if (saving || reloading || !editable || (!creating && !dirty) || !valid())
      return;
    void save();
  };
  const test = async (): Promise<void> => {
    if (!valid()) return;
    setTesting(true);
    try {
      const outcome = await api.test(name, {
        type: type.type,
        values: changes,
      });
      toaster.show({
        type: outcome.ok ? 'success' : 'error',
        title: outcome.message ?? t('authenticatorUi.form.testPassed'),
      });
    } catch (cause) {
      toaster.show({
        type: 'error',
        title: refusalMessage(cause, t('authenticatorUi.form.testFailed')),
      });
    } finally {
      setTesting(false);
    }
  };

  const change = (next: AuthenticatorValues): void => {
    if (
      type.type !== 'social' ||
      valueAt(next, 'provider') === valueAt(values, 'provider')
    ) {
      setValues(next);
      return;
    }
    // Another provider: the name on the sign-in page follows it while it is still the provider's own, and an emptied
    // name is suggested again. Typed ones stay.
    const label = valueAt(next, 'label');
    setValues(
      label === providerName(fields, values) && !readonly.has('label')
        ? withValue(next, 'label', providerName(fields, next))
        : next,
    );
    if (typedName?.trim() === '') setTypedName(undefined);
  };
  const settingField = (field: AuthenticatorFieldView): ReactElement => (
    <SettingField
      key={field.path}
      id={`${formId}-${field.path}`}
      field={field}
      disabled={!editable || saving || readonly.has(field.path)}
      locked={editable && readonly.has(field.path)}
      problem={problems[field.path]}
      secretSet={authenticator?.secrets[field.path] ?? false}
      value={valueAt(values, field.path)}
      onChange={(value) => change(withValue(values, field.path, value))}
    />
  );
  const rowsOf = (list: readonly AuthenticatorFieldView[]): ReactElement[] =>
    fieldRows(list).map((row) =>
      row.length > 1 ? (
        <FieldPair key={row[0].path}>{row.map(settingField)}</FieldPair>
      ) : (
        settingField(row[0])
      ),
    );
  const empty =
    !creating &&
    !fields.length &&
    !hints.length &&
    !restorable &&
    !testable &&
    !companion;
  if (empty && !settingsForm) return <></>;

  const nameField =
    creating && type.multiple ? (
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
          aria-describedby={`${formId}-name-hint`}
          className='font-mono'
          disabled={saving}
          value={typedName ?? suggested}
          onChange={(event) => setTypedName(event.target.value)}
        />
      </FormField>
    ) : null;

  return (
    <>
      <form
        id={formId}
        noValidate
        className='relative flex flex-col gap-5'
        aria-label={shownName}
        onSubmit={submit}
      >
        {nameField ? (
          <FieldPair>
            {typeField}
            {nameField}
          </FieldPair>
        ) : (
          typeField
        )}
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
              value: values,
              disabled: !editable || saving,
              onChange: change,
              isCreate: creating,
              readOnly: !editable,
              typeMeta: type,
              fields,
              secrets: authenticator?.secrets ?? {},
              problems,
              authBase,
              ...(authenticator ? { authenticator } : {}),
              ...(callbackUrl ? { callbackUrl } : {}),
            }}
          />
        ) : (
          <>
            {rowsOf(shown)}
            {advanced.length ? (
              <AdvancedSettings
                open={
                  advanced.some(({ path }) => problems[path]) ||
                  // Settings that are in use are not hidden.
                  (!creating && differFromDefaults(advanced, base))
                }
              >
                {rowsOf(advanced)}
              </AdvancedSettings>
            ) : null}
          </>
        )}
        {companion ? (
          <div className={cn(fields.length > 0 && 'border-t pt-2')}>
            <SettingsGroup>
              <CompanionRow
                companion={companion}
                disabled={!editable || saving}
                hint={t('authenticatorUi.commandLine.bearerHint')}
                label={t('authenticatorUi.commandLine.bearer')}
              />
            </SettingsGroup>
          </div>
        ) : null}
        {editable ? (
          <SaveBar
            dirty={dirty}
            saving={saving}
            waiting={reloading}
            onDiscard={discard}
            actions={
              restorable ? (
                <Button
                  variant='outline'
                  disabled={testing || saving || reloading}
                  onClick={() => setAskingRestore(true)}
                >
                  <RotateCcwIcon aria-hidden />
                  {t('authenticatorUi.restore.action')}
                </Button>
              ) : undefined
            }
          >
            {creating ? (
              <>
                <Button variant='outline' disabled={saving} onClick={onCancel}>
                  {t('account.cancel')}
                </Button>
                <Button type='submit' disabled={saving || reloading}>
                  {saving ? <Spinner /> : null}
                  {t('authenticatorUi.form.create')}
                </Button>
              </>
            ) : null}
          </SaveBar>
        ) : null}
      </form>
      {testable && testSlot
        ? createPortal(
            <Button
              variant='outline'
              aria-busy={testing || undefined}
              disabled={testing || saving}
              onClick={() => void test()}
            >
              {testing ? <Spinner /> : <PlugIcon aria-hidden />}
              {t('authenticatorUi.form.test')}
            </Button>,
            testSlot,
          )
        : null}
      {leaveDialog}
      <ConfirmDialog
        open={confirming !== undefined}
        title={t('authenticatorUi.identityChange.title')}
        description={t('authenticatorUi.identityChange.description', {
          name: shownName,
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
        title={t('authenticatorUi.restore.title', { name: shownName })}
        description={t('authenticatorUi.restore.description')}
        action={t('authenticatorUi.restore.action')}
        onCancel={() => setAskingRestore(false)}
        onConfirm={() => {
          setAskingRestore(false);
          void save({ restoring: true });
        }}
      />
    </>
  );
}

/** What the chosen social provider calls itself; empty before one is chosen. */
function providerName(
  fields: readonly AuthenticatorFieldView[],
  values: AuthenticatorValues,
): string {
  const chosen = valueAt(values, 'provider');
  return (
    fields
      .find(({ path }) => path === 'provider')
      ?.options?.find(({ value }) => value === chosen)?.label ?? ''
  );
}

/** Whether a setting is in use that a person would not expect under the collapsed heading. */
function differFromDefaults(
  fields: readonly AuthenticatorFieldView[],
  values: AuthenticatorValues,
): boolean {
  return (
    Object.keys(changedValues(initialValues(fields), pick(fields, values)))
      .length > 0
  );
}

function pick(
  fields: readonly AuthenticatorFieldView[],
  values: AuthenticatorValues,
): AuthenticatorValues {
  return fields.reduce<AuthenticatorValues>(
    (picked, { path }) => withValue(picked, path, valueAt(values, path)),
    {},
  );
}

/** The settings most providers do not need, collapsed until they are asked for or need attention. */
function AdvancedSettings({
  open,
  children,
}: {
  /** Opens it; closing it again is up to the reader. */
  readonly open: boolean;
  readonly children: readonly ReactElement[];
}): ReactElement {
  const { t } = useAuthenticationTranslation();
  const [chosen, setChosen] = useState(open);
  const [asked, setAsked] = useState(open);
  if (asked !== open) {
    setAsked(open);
    if (open) setChosen(true);
  }
  return (
    <details
      className='group/advanced'
      open={chosen}
      onToggle={(event) => setChosen(event.currentTarget.open)}
    >
      <summary className='flex w-fit cursor-pointer list-none items-center gap-1 rounded-md text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden'>
        <ChevronRightIcon
          aria-hidden
          className='size-4 text-muted-foreground transition-transform group-open/advanced:rotate-90'
        />
        {t('authenticatorUi.form.advanced')}
      </summary>
      <div className='mt-4 grid gap-5'>{children}</div>
    </details>
  );
}
