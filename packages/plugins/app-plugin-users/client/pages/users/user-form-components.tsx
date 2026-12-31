import { useTranslation } from '@nocobase/i18n/client';
import {
  useId,
  type ChangeEvent,
  type ReactElement,
  type ReactNode,
} from 'react';

import { FeedbackForm } from '../../components/feedback-form.js';
import { PasswordInput } from '../../components/password-input.js';
import { PendingButton } from '../../components/pending-button.js';
import { RouteDialog } from '../../components/route-dialog.js';
import { RouteDrawer } from '../../components/route-drawer.js';
import { Button } from '../../components/ui/button.js';
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  ComboboxTrigger,
} from '../../components/ui/combobox.js';
import { Alert, AlertDescription } from '../../components/ui/alert.js';
import { Input } from '../../components/ui/input.js';
import { Label } from '../../components/ui/label.js';
import { USERS_NAMESPACE } from '../../namespace.js';
import type {
  ManagedUser,
  UserRoleScopeOption,
  UserRoleValue,
} from '../../user-client.js';
import { ConfirmAction, SettingsError, SettingsLoading } from './shared.js';
import type {
  NoExtraUserFields,
  UserFormState,
  UserFormTextFieldName,
  UserFormValues,
} from './use-user-form.js';

/**
 * Selection of one role scope's roles, honoring options that may not be assigned or removed. `required` marks the label;
 * it defaults to the scope's `requiredOnCreate`, so pass `false` where the user already exists.
 */
export function RoleSelection({
  scope,
  value,
  onChange,
  disabled = false,
  id,
  error,
  required = scope.requiredOnCreate,
}: {
  readonly scope: UserRoleScopeOption;
  readonly value: UserRoleValue;
  readonly onChange: (value: UserRoleValue) => void;
  readonly disabled?: boolean;
  readonly id?: string;
  readonly error?: string;
  readonly required?: boolean;
}): ReactElement {
  const { t } = useTranslation(USERS_NAMESPACE);
  const generatedId = useId();
  const triggerId = id ?? generatedId;
  const label = scope.labelI18nKey
    ? t(scope.labelI18nKey, {
        ns: scope.labelI18nNs,
        defaultValue: scope.label,
      })
    : scope.label;
  const text = (option: UserRoleScopeOption['options'][number]) =>
    option.labelI18nKey
      ? t(option.labelI18nKey, {
          ns: option.labelI18nNs,
          defaultValue: option.label,
        })
      : option.label;
  const selected =
    typeof value === 'string' ? (value ? [value] : []) : [...value];
  const items = [
    ...scope.options.map((option) => option.value),
    ...selected.filter(
      (key) => !scope.options.some((option) => option.value === key),
    ),
  ];
  const itemLabel = (key: string) => {
    const option = scope.options.find((item) => item.value === key);
    return option ? text(option) : key;
  };
  const locked =
    disabled ||
    (scope.selection === 'single' &&
      scope.options.some(
        (option) =>
          selected.includes(option.value) && option.removable === false,
      ));
  const summary = selected.length
    ? selected.map(itemLabel).join(', ')
    : t('management.selectRoles');
  return (
    <div className='flex flex-col gap-2'>
      <Label htmlFor={triggerId} required={required}>
        {label}
      </Label>
      <Combobox
        items={items}
        itemToStringLabel={itemLabel}
        multiple={scope.selection === 'multiple'}
        value={scope.selection === 'single' ? (selected[0] ?? null) : selected}
        disabled={locked}
        onValueChange={(next) => {
          const proposed =
            next === null ? [] : typeof next === 'string' ? [next] : next;
          if (
            scope.options.some(
              (option) =>
                (selected.includes(option.value) &&
                  !proposed.includes(option.value) &&
                  option.removable === false) ||
                (!selected.includes(option.value) &&
                  proposed.includes(option.value) &&
                  option.assignable === false),
            )
          )
            return;
          onChange(
            scope.selection === 'single' ? (proposed[0] ?? '') : proposed,
          );
        }}
      >
        <ComboboxTrigger
          id={triggerId}
          aria-label={label}
          aria-required={required || undefined}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${triggerId}-error` : undefined}
          disabled={locked}
          render={
            <Button
              variant='outline'
              className='w-full justify-between font-normal'
            />
          }
        >
          <span className='min-w-0 truncate' title={summary}>
            {summary}
          </span>
        </ComboboxTrigger>
        {/* The anchor is the whole button, so the width the standard minimum adds for an input's buttons is not needed. */}
        <ComboboxContent className='min-w-(--anchor-width)'>
          <ComboboxInput
            aria-label={t('management.searchRoles')}
            placeholder={t('management.searchRoles')}
            showTrigger={false}
          />
          <ComboboxEmpty>{t('management.noRolesFound')}</ComboboxEmpty>
          <ComboboxList>
            {(key: string) => {
              const option = scope.options.find((item) => item.value === key);
              return (
                <ComboboxItem
                  key={key}
                  value={key}
                  disabled={
                    selected.includes(key)
                      ? option?.removable === false
                      : option?.assignable === false
                  }
                >
                  <span className='min-w-0 whitespace-normal break-words'>
                    {itemLabel(key)}
                  </span>
                </ComboboxItem>
              );
            }}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
      {scope.key === 'app' && selected.length === 0 && (
        <p className='text-sm text-muted-foreground'>
          {t(
            // Permissions every signed-in user has still apply when the scope grants them alongside its roles.
            scope.hasAuthenticatedDefaultAccess
              ? 'management.noRoleDefaultAccess'
              : 'management.noRoleAccess',
          )}
        </p>
      )}
    </div>
  );
}

/** A field's error under its control, once the viewer tried to save. */
function FieldError({
  id,
  error,
}: {
  readonly id: string;
  readonly error: string | undefined;
}): ReactElement | null {
  return error ? (
    <p data-feedback-field-error id={id} className='text-xs text-destructive'>
      {error}
    </p>
  ) : null;
}

export interface UserFormTextFieldProps<
  TUser extends ManagedUser = ManagedUser,
  TExtra extends object = NoExtraUserFields,
> {
  readonly form: UserFormState<TUser, TExtra>;
  /** The field: one of the plugin's (`name`, `username`, `email`, `password`) or one `extraFields` adds. */
  readonly name: UserFormTextFieldName<UserFormValues & TExtra>;
  readonly label: ReactNode;
  /** Marks the label and the control as required; what is checked is the plugin's own rules and `validate`. */
  readonly required?: boolean;
  /** `password` adds a button that shows or hides what was typed. */
  readonly type?: 'text' | 'email' | 'password' | 'tel' | 'url' | 'number';
  /** `off` by default; `new-password` for a password. */
  readonly autoComplete?: string;
  /** A hint under the control, such as the password rules. */
  readonly description?: ReactNode;
}

/** A labeled text input bound to one field of the user form, with its error message once the viewer tried to save. */
export function UserFormTextField<
  TUser extends ManagedUser = ManagedUser,
  TExtra extends object = NoExtraUserFields,
>({
  form,
  name,
  label,
  required = false,
  type = 'text',
  autoComplete = 'off',
  description,
}: UserFormTextFieldProps<TUser, TExtra>): ReactElement {
  const field = form.field(name);
  const descriptionId = `${field.id}-description`;
  const describedBy =
    [field.error ? field.errorId : '', description ? descriptionId : '']
      .filter(Boolean)
      .join(' ') || undefined;
  const props = {
    id: field.id,
    name: field.name,
    required,
    'aria-required': required || undefined,
    autoComplete,
    disabled: field.disabled,
    value: field.value,
    'aria-invalid': Boolean(field.error),
    'aria-describedby': describedBy,
    onChange: (event: ChangeEvent<HTMLInputElement>) =>
      field.onChange(event.target.value),
  };
  return (
    <div className='flex flex-col gap-2'>
      <Label htmlFor={field.id} required={required}>
        {label}
      </Label>
      {type === 'password' ? (
        <PasswordInput {...props} />
      ) : (
        <Input {...props} type={type} />
      )}
      {description ? (
        <p id={descriptionId} className='text-xs text-muted-foreground'>
          {description}
        </p>
      ) : null}
      <FieldError id={field.errorId} error={field.error} />
    </div>
  );
}

/** One role selection per role scope the application offers, each with its error. */
export function UserFormRoleFields({
  form,
}: {
  readonly form: Pick<UserFormState, 'roles'>;
}): ReactElement {
  const { roles } = form;
  return (
    <>
      {roles.scopes.map((scope) => (
        <div key={scope.key}>
          <RoleSelection
            scope={scope}
            id={roles.fieldId(scope.key)}
            error={roles.error(scope.key)}
            disabled={roles.disabled}
            required={roles.required(scope)}
            value={roles.value(scope)}
            onChange={(value) => roles.set(scope.key, value)}
          />
          <FieldError
            id={`${roles.fieldId(scope.key)}-error`}
            error={roles.error(scope.key)}
          />
        </div>
      ))}
    </>
  );
}

/**
 * The New user dialog or, with a `:userId`, the Edit user drawer around the form's fields (`children`): loading and
 * failure states, the form element, Cancel and Save, the "Discard changes?" question and the confirmation before
 * removing roles.
 */
export function UserFormFrame<
  TUser extends ManagedUser = ManagedUser,
  TExtra extends object = NoExtraUserFields,
>({
  form,
  children,
}: {
  readonly form: UserFormState<TUser, TExtra>;
  readonly children?: ReactNode;
}): ReactElement {
  const { t } = useTranslation(USERS_NAMESPACE);
  const { creating, formId, frame } = form;
  const actions = (
    <>
      <Button variant='outline' disabled={frame.busy} onClick={frame.cancel}>
        {t(frame.readOnly ? 'management.close' : 'management.cancel')}
      </Button>
      {frame.allowed && (
        <PendingButton
          busy={frame.busy}
          pendingLabel={t('management.saving')}
          form={formId}
          type='submit'
          disabled={frame.submitDisabled}
        >
          {t(creating ? 'management.create' : 'management.save')}
        </PendingButton>
      )}
    </>
  );
  const body = (
    <>
      <SettingsError error={frame.loadError} retry={frame.reloadUser} />
      <SettingsError error={frame.optionsError} retry={frame.reloadOptions} />
      {frame.assignRoleRequired ? (
        <Alert>
          <AlertDescription>
            {t('management.assignRoleRequired')}
          </AlertDescription>
        </Alert>
      ) : frame.loading ? (
        <SettingsLoading />
      ) : (
        !frame.loadError && (
          <>
            {frame.unresolved ? (
              <Alert id={frame.unresolved.id} tabIndex={-1} className='mb-4'>
                <AlertDescription className='flex flex-col items-start gap-2'>
                  {t(
                    frame.unresolved.reason === 'retryRefused'
                      ? 'management.outcomeRetryRefused'
                      : 'management.outcomeUnresolved',
                  )}
                  <div className='flex flex-wrap gap-2'>
                    {frame.retry ? (
                      <Button
                        type='button'
                        variant='outline'
                        size='sm'
                        onClick={frame.retry}
                      >
                        {t('management.retry')}
                      </Button>
                    ) : null}
                    <Button
                      type='button'
                      variant='outline'
                      size='sm'
                      onClick={frame.unresolved.resolve}
                    >
                      {t('management.outcomeNotSaved')}
                    </Button>
                  </div>
                </AlertDescription>
              </Alert>
            ) : null}
            <FeedbackForm
              aria-busy={frame.busy}
              submitting={frame.busy}
              error={frame.error}
              errorContent={
                frame.outcomeUnknown ? (
                  <>
                    {t('management.outcomeUnknown')}
                    {frame.retry ? (
                      <Button
                        type='button'
                        variant='outline'
                        size='sm'
                        onClick={frame.retry}
                      >
                        {t('management.retry')}
                      </Button>
                    ) : null}
                  </>
                ) : (
                  <SettingsError error={frame.error} inline />
                )
              }
              id={formId}
              ref={frame.formRef}
              onSubmit={(event) => {
                event.preventDefault();
                frame.submit(event.currentTarget);
              }}
              noValidate
              className='flex flex-col gap-4'
            >
              {children}
            </FeedbackForm>
          </>
        )
      )}
      {frame.leaveDialog}
    </>
  );
  if (!creating)
    return (
      <RouteDrawer
        title={t(
          frame.readOnly ? 'management.userDetails' : 'management.editUser',
        )}
        description={form.user?.name}
        closeTo={frame.closeTo}
        beforeClose={frame.beforeClose}
        footer={actions}
      >
        {body}
        <ConfirmAction
          open={frame.roleRemoval.open}
          title={t('management.revokeRoleTitle', { name: form.values.name })}
          description={`${t('management.revokeRoleHint')} ${frame.roleRemoval.roles.join(', ')}`}
          confirmLabel={t('management.save')}
          busy={frame.busy}
          onCancel={frame.roleRemoval.cancel}
          onConfirm={frame.roleRemoval.confirm}
        />
      </RouteDrawer>
    );
  return (
    <RouteDialog
      title={t('management.newUser')}
      closeTo={frame.closeTo}
      beforeClose={frame.beforeClose}
      footer={actions}
    >
      {body}
    </RouteDialog>
  );
}
