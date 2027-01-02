import { USERS_ACTIONS } from '../../../shared/access.js';
import { useAuthentication } from '@nocobase/app-plugin-authentication/client';
import { useCan } from '@nocobase/app-plugin-authorization/client';
import {
  ApiClientError,
  useApiClient,
  useSubmission,
  useToaster,
} from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactElement,
  type RefObject,
} from 'react';
import {
  useLocation,
  useNavigate,
  useOutletContext,
  useParams,
  useResolvedPath,
  type To,
} from 'react-router';

import { USERNAME_MESSAGES, usernameProblem } from '../../lib/username.js';
import { USERS_NAMESPACE } from '../../namespace.js';
import {
  UsersClient,
  type CreateUserInput,
  type ManagedUser,
  type UpdateUserInput,
  type UserRoleScopeOption,
  type UserRoleValue,
  type UsersOptions,
} from '../../user-client.js';
import { roleKeys } from './role-keys.js';
import {
  useSettingsData,
  useSettingsLeave,
  useUserPermission,
} from './hooks.js';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const OWN_FIELDS: ReadonlySet<string> = new Set([
  'name',
  'username',
  'email',
  'password',
]);

/** The field a refusal's reason names, and the message shown under it. */
const FIELD_REASONS: Readonly<
  Record<
    string,
    {
      readonly field: 'email' | 'username' | 'password';
      readonly message: string;
    }
  >
> = {
  USER_EMAIL_CONFLICT: {
    field: 'email',
    message: 'management.errors.emailConflict',
  },
  USER_USERNAME_CONFLICT: {
    field: 'username',
    message: 'management.errors.usernameConflict',
  },
  INVALID_USERNAME: { field: 'username', message: USERNAME_MESSAGES.invalid },
  PASSWORD_TOO_SHORT: {
    field: 'password',
    message: 'management.passwordPolicy',
  },
  PASSWORD_TOO_LONG: {
    field: 'password',
    message: 'management.passwordPolicy',
  },
};

/**
 * Refusals that prove a save under its original key was never made: they depend only on the request itself, or on
 * another account already holding the email or username, which the original save would have claimed under that key.
 */
const NOT_SAVED_REASONS: ReadonlySet<string> = new Set([
  ...Object.keys(FIELD_REASONS),
  'USER_IDENTITY_CONFLICT',
]);

/**
 * A retry under the original key was refused for one of {@link NOT_SAVED_REASONS}: the server looks the key up before
 * the write and records it in the same transaction, so the original save was never made. Any other refusal, such as one
 * about the key itself (`OPERATION_CLOCK_SKEW`, `OPERATION_EXPIRED`), a 400 without a reason, a 403 or a server error,
 * says nothing about the original save, which stays unknown.
 */
function refusedAsNotSaved(error: unknown): boolean {
  return (
    error instanceof ApiClientError &&
    (error.status === 400 || error.status === 409) &&
    NOT_SAVED_REASONS.has(error.reason ?? '')
  );
}

/**
 * A refusal the same request cannot change: a 4xx other than one about the idempotency key itself or a rate limit, as
 * `SubmissionController.run` decides for a first attempt.
 */
function definiteRefusal(error: unknown): boolean {
  return (
    error instanceof ApiClientError &&
    error.status >= 400 &&
    error.status < 500 &&
    error.status !== 429 &&
    !['OPERATION_EXPIRED', 'OPERATION_CONFLICT', 'REQUEST_TIMEOUT'].includes(
      error.reason ?? '',
    )
  );
}

/** One save as it was sent, which "Retry" sends again while its result is unknown. */
interface SaveAttempt<TValues> {
  readonly request: {
    readonly userId: string | undefined;
    readonly creating: boolean;
    readonly input: object;
  };
  /** The fields and role selections the request was built from, which a retry shows again. */
  readonly fields: TValues;
  readonly roleDraft: Record<string, UserRoleValue>;
}

/** A text field's value; a field still holding `null` or `undefined` shows as empty. */
function textValue(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

/** What a list route passes its user form through `<Outlet context>`. */
export interface UserFormOutletContext<
  TUser extends ManagedUser = ManagedUser,
> {
  /** Refreshes the list, showing `updated` in place at once when given. */
  readonly reload: (updated?: TUser) => void;
  /**
   * The list's own read of `GET /users/options`, which the form then uses instead of reading the options again. A list
   * that passes none leaves the form to read them itself.
   */
  readonly options?: UserOptionsRequest;
}

/** One read of `GET /users/options`, as a list shares it with its forms. */
export interface UserOptionsRequest {
  readonly data: UsersOptions | undefined;
  readonly loading: boolean;
  readonly error: unknown;
  readonly reload: () => void;
}

/** The form's own fields. `password` is sent only when creating. */
export interface UserFormValues {
  readonly name: string;
  readonly username: string;
  readonly email: string;
  readonly password: string;
}

/** No fields beyond the plugin's own. */
export type NoExtraUserFields = Readonly<Record<never, never>>;

/** The names of a form's fields whose values are text, which `UserFormTextField` can edit. */
export type UserFormTextFieldName<TValues> = {
  [K in keyof TValues]: TValues[K] extends string ? K : never;
}[keyof TValues] &
  string;

export interface UserFormOptions<
  TUser extends ManagedUser = ManagedUser,
  TExtra extends object = NoExtraUserFields,
> {
  /**
   * The initial values of fields an application adds, from the user being edited (`undefined` while creating, or
   * before the user has loaded). Their current values are sent with the rest of the form, in the same create or update
   * request; an update sends them whenever it sends the name and email.
   */
  readonly extraFields?: (user: TUser | undefined) => TExtra;
  /** Checks the added fields before saving: a message for each invalid one. The plugin checks its own fields. */
  readonly validate?: (
    values: UserFormValues & TExtra,
  ) => Partial<Record<keyof TExtra & string, string>> | undefined;
}

/** What a text control needs to edit one field of the form. */
export interface UserFormFieldState {
  /** The control's id, `<formId>-<name>`. */
  readonly id: string;
  readonly name: string;
  readonly value: string;
  readonly disabled: boolean;
  /** Shown once the viewer tried to save: the plugin's check, `validate`'s, or the server's. */
  readonly error: string | undefined;
  /** The id of the error message, for `aria-describedby`. */
  readonly errorId: string;
  readonly onChange: (value: string) => void;
}

/** The role scopes the form offers and their selection, which `UserFormRoleFields` renders. */
export interface UserFormRoles {
  readonly scopes: readonly UserRoleScopeOption[];
  /** The scope's current selection: the user's, a creation default, or what the viewer chose. */
  readonly value: (scope: UserRoleScopeOption) => UserRoleValue;
  readonly set: (scopeKey: string, value: UserRoleValue) => void;
  readonly error: (scopeKey: string) => string | undefined;
  /** The id of the scope's control. */
  readonly fieldId: (scopeKey: string) => string;
  /** The viewer may not assign roles, or the form is saving. */
  readonly disabled: boolean;
  /** The scope must have a role: only when creating, and only for a scope that requires one then. */
  readonly required: (scope: UserRoleScopeOption) => boolean;
}

/** What `UserFormFrame` renders around the fields: the dialog or drawer, its states, footer and confirmations. */
export interface UserFormFrameState {
  /** Where closing goes: the list, with its query. */
  readonly closeTo: To;
  /** Runs before every way out; asks "Discard changes?" while the form has unsaved input. */
  readonly beforeClose: () => boolean | Promise<boolean>;
  /** The "Discard changes?" dialog while it is open. */
  readonly leaveDialog: ReactElement | null;
  /** The user being edited is loading. */
  readonly loading: boolean;
  readonly loadError: unknown;
  readonly reloadUser: () => void;
  readonly optionsError: unknown;
  readonly reloadOptions: () => void;
  /** A save is running. */
  readonly busy: boolean;
  /** Why the last save failed, when it was not a field's fault. */
  readonly error: unknown;
  /**
   * The last save failed without a known result (a server error, a lost response or a timeout), so it may have been
   * saved: the form explains this instead of `error` and offers `retry`.
   */
  readonly outcomeUnknown: boolean;
  /**
   * Sends the save whose result is unknown again, exactly as it was sent, under the same idempotency key, so a save the
   * server already made is not made twice. Absent when that save is no longer known to this form, such as after a
   * reload.
   */
  readonly retry: (() => void) | undefined;
  /**
   * An earlier save of this form has an unknown result and its input is gone, as when the form was closed and opened
   * again: the form asks the viewer to check whether it was saved, and sends nothing until `resolve`, which the viewer
   * uses once they have checked that it was not. Saving then starts a new operation.
   */
  readonly unresolved:
    | {
        readonly id: string;
        /**
         * Why the result stays unknown: the save's input is gone (`inputLost`), or its retry was definitely refused for
         * a reason that does not say whether it was made (`retryRefused`), which `error` then shows.
         */
        readonly reason: 'inputLost' | 'retryRefused';
        readonly resolve: () => void;
      }
    | undefined;
  /** The viewer may save this form at all. */
  readonly allowed: boolean;
  /** The viewer may see the user but change neither them nor their roles, once both permissions are known. */
  readonly readOnly: boolean;
  /**
   * Creating a user also assigns their roles: the viewer may create users but not assign roles, so the form explains
   * that instead of showing fields that cannot be saved.
   */
  readonly assignRoleRequired: boolean;
  readonly submitDisabled: boolean;
  readonly formRef: RefObject<HTMLFormElement | null>;
  /** Validates and saves; the form element is where an invalid field is focused. */
  readonly submit: (form: HTMLFormElement) => void;
  readonly cancel: () => void;
  /** Saving removes roles from the user, which the viewer confirms first. */
  readonly roleRemoval: {
    readonly open: boolean;
    /** The removed roles' names. */
    readonly roles: readonly string[];
    readonly confirm: () => void;
    readonly cancel: () => void;
  };
}

/** The New user or Edit user form's state, from {@link useUserForm}. */
export interface UserFormState<
  TUser extends ManagedUser = ManagedUser,
  TExtra extends object = NoExtraUserFields,
> {
  /** The route has no `:userId`: the New user dialog. */
  readonly creating: boolean;
  readonly userId: string | undefined;
  /** The form element's id, and the prefix of its controls' ids. */
  readonly formId: string;
  /** The user being edited, as `GET /users/:userId` returned it, extra fields included. */
  readonly user: TUser | undefined;
  /** The current values: the plugin's fields and those `extraFields` adds. */
  readonly values: UserFormValues & TExtra;
  /** Changes one field, as a control does, which makes the form unsaved. */
  readonly setValue: <K extends keyof (UserFormValues & TExtra) & string>(
    name: K,
    value: (UserFormValues & TExtra)[K],
  ) => void;
  /** Binds a text control to a field. */
  readonly field: (
    name: UserFormTextFieldName<UserFormValues & TExtra>,
  ) => UserFormFieldState;
  readonly roles: UserFormRoles;
  readonly frame: UserFormFrameState;
  /** The password lengths the application accepts, when the server reports them, for the password field's hint. */
  readonly passwordPolicy: UsersOptions['passwordPolicy'];
}

/**
 * The New user form (a route without `:userId`) or the Edit user form (a route with `:userId`): loads the user and
 * the role scopes, checks the viewer's permissions, validates, asks before removing roles, saves once per submission
 * with an idempotency key, maps the server's field errors, guards unsaved input, closes back to the list and refreshes it
 * through the list's `<Outlet context={{ reload }} />` when one is given.
 *
 * `extraFields` adds fields of an application's own, which load with the user and are saved in the same request:
 * `useUserForm<ManagedUser & { phone: string | null }, { phone: string }>({ extraFields: (user) => ({ phone: user?.phone ?? '' }) })`.
 * Mount the form under a `key` of the user id so that each user starts from a fresh state.
 */
export function useUserForm<
  TUser extends ManagedUser = ManagedUser,
  TExtra extends object = NoExtraUserFields,
>(options: UserFormOptions<TUser, TExtra> = {}): UserFormState<TUser, TExtra> {
  type Values = UserFormValues & TExtra;
  const { userId } = useParams();
  const creating = !userId;
  const { t } = useTranslation(USERS_NAMESPACE);
  const api = useApiClient();
  const toaster = useToaster();
  const client = useMemo(() => new UsersClient(api), [api]);
  const navigate = useNavigate();
  const location = useLocation();
  // The list's `<Outlet context={{ reload }} />`. A replacement list may pass no context, or a context of its own
  // without `reload`; the form then saves and closes without refreshing it.
  const outlet: unknown = useOutletContext();
  const reloadParent =
    outlet &&
    typeof outlet === 'object' &&
    typeof (outlet as Partial<UserFormOutletContext<TUser>>).reload ===
      'function'
      ? (outlet as UserFormOutletContext<TUser>).reload
      : undefined;
  // Only the Edit user form reads a user; the New user form reads nothing but the options below.
  const data = useSettingsData<{ data: TUser }>(
    `users/${encodeURIComponent(userId ?? '')}`,
    { active: !creating },
  );
  const userLoading = !creating && data.loading;
  const missingRef = useRef<unknown>(undefined);
  useEffect(() => {
    if (
      data.error instanceof ApiClientError &&
      data.error.status === 404 &&
      missingRef.current !== data.error
    ) {
      missingRef.current = data.error;
      reloadParent?.();
    }
  }, [data.error, reloadParent]);
  const sharedOptions =
    outlet &&
    typeof outlet === 'object' &&
    typeof (outlet as Partial<UserFormOutletContext<TUser>>).options ===
      'object'
      ? (outlet as UserFormOutletContext<TUser>).options
      : undefined;
  // Read the options only when the list did not hand over its own read, so opening a form never reads them twice.
  const ownOptions = useSettingsData<{ data: UsersOptions }>('users/options', {
    active: !sharedOptions,
  });
  const usersOptions: UserOptionsRequest = sharedOptions ?? {
    data: ownOptions.data?.data,
    loading: ownOptions.loading,
    error: ownOptions.error,
    reload: ownOptions.reload,
  };
  const canCreate = useUserPermission('create');
  const assignCheck = useCan(USERS_ACTIONS.assignRole);
  const canAssign = assignCheck.can;
  const editCheck = useCan(USERS_ACTIONS.edit);
  const canUpdate = editCheck.can;
  const [draftFields, setDraftFields] = useState<Values>();
  const initial = !creating ? data.data?.data : undefined;
  const fields: Values =
    draftFields ??
    ({
      ...options.extraFields?.(initial),
      name: initial?.name ?? '',
      username: initial?.username ?? '',
      email: initial?.email ?? '',
      password: '',
    } as Values);
  const [roleDraft, setRoleDraft] = useState<Record<string, UserRoleValue>>({});
  const roleScopes = usersOptions.data?.roleScopes ?? [];
  const defaults = creating
    ? Object.fromEntries(
        roleScopes
          .filter((scope) => scope.defaultValue !== undefined)
          .map((scope) => [scope.key, scope.defaultValue!]),
      )
    : {};
  const roles = { ...defaults, ...(initial?.roleScopes ?? {}), ...roleDraft };
  // A cleared single selection is left out: the server keeps that scope as it is rather than refusing an empty role.
  const changedRoles = Object.fromEntries(
    Object.entries(roleDraft).filter(
      ([key, value]) =>
        value !== '' &&
        JSON.stringify(value) !==
          JSON.stringify(
            initial?.roleScopes[key] ?? (typeof value === 'string' ? '' : []),
          ),
    ),
  );
  const removedRoles = roleScopes.flatMap((scope) => {
    const before = roleKeys(initial?.roleScopes[scope.key]);
    const sent = Object.hasOwn(changedRoles, scope.key)
      ? changedRoles[scope.key]
      : initial?.roleScopes[scope.key];
    const after = roleKeys(sent);
    return before
      .filter((key) => !after.includes(key))
      .map((key) => {
        const option = scope.options.find((item) => item.value === key);
        return option?.labelI18nKey
          ? t(option.labelI18nKey, {
              ns: option.labelI18nNs,
              defaultValue: option.label,
            })
          : (option?.label ?? key);
      });
  });
  const [confirmRoles, setConfirmRoles] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const [dirty, setDirty] = useState(false);
  const { session } = useAuthentication();
  const submission = useSubmission({
    scope: `${session?.user.id}:settings:user:${userId}`,
  });
  const [requestBusy, setRequestBusy] = useState(false);
  const busy = requestBusy || submission.submitting;
  const leave = useSettingsLeave(dirty, busy);
  const [error, setError] = useState<unknown>();
  const [serverErrors, setServerErrors] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);
  // The last save sent, which "Retry" sends again while its result is unknown.
  const [lastAttempt, setLastAttempt] = useState<SaveAttempt<Values>>();
  // The retry of a save whose result was unknown was definitely refused for a reason that does not say whether the
  // original save was made, such as a lost permission: the form shows the refusal itself and lets the viewer, once they
  // have checked the list, mark the save not made and continue.
  const [retryRefused, setRetryRefused] = useState(false);
  // `acknowledgeOutcome` does not notify the controller's subscribers, so the form renders again itself to read the
  // released state.
  const [, setAcknowledged] = useState(0);
  // "Retry" submits the form like Create or Save, so the form's own feedback starts a new attempt, then sends the
  // retained request instead of the fields.
  const retryRequested = useRef(false);
  const acknowledgeNotCommitted = () => {
    submission.acknowledgeOutcome('not-committed');
    setAcknowledged((count) => count + 1);
  };
  const formId = creating ? 'new-user' : 'edit-user';
  const allowed = creating ? canCreate && canAssign : canUpdate || canAssign;

  const listPath = useResolvedPath('..').pathname;
  const closeTo = { pathname: listPath, search: location.search };
  const clientErrors = (values: Values): Record<string, string> => {
    const errors: Record<string, string> = {};
    for (const [name, message] of Object.entries(
      options.validate?.(values) ?? {},
    ))
      if (typeof message === 'string' && message) errors[name] = message;
    if (!values.name.trim()) errors.name = t('management.required');
    if (!EMAIL.test(values.email.trim()))
      errors.email = t('management.invalidEmail');
    if (creating && !values.password.trim())
      errors.password = t('management.required');
    // An existing username that predates the rules may stay as it is; only a new one is checked.
    const username = values.username.trim();
    const problem =
      username &&
      username.toLowerCase() !== (initial?.username ?? '').toLowerCase()
        ? usernameProblem(username)
        : undefined;
    if (problem) errors.username = t(USERNAME_MESSAGES[problem]);
    return errors;
  };
  const fieldError = (name: string): string | undefined => {
    if (!submitted) return;
    return serverErrors[name] || clientErrors(fields)[name] || undefined;
  };
  const save = async (form: HTMLFormElement, confirmed = false) => {
    if (busy || !allowed) return;
    if (retryRequested.current) {
      retryRequested.current = false;
      if (submission.pending && lastAttempt) {
        // Show what is being sent again, in case the viewer edited the form since.
        setDraftFields(lastAttempt.fields);
        setRoleDraft(lastAttempt.roleDraft);
        await send(form, lastAttempt);
        return;
      }
    }
    setSubmitted(true);
    const invalid = clientErrors(fields);
    if (Object.keys(invalid).length) {
      // The first invalid control in the order the page lays them out.
      for (const element of Array.from(form.elements))
        if (
          element instanceof HTMLElement &&
          Object.hasOwn(invalid, element.getAttribute('name') ?? '')
        ) {
          element.focus();
          break;
        }
      return;
    }
    if (
      data.error ||
      userLoading ||
      (canAssign &&
        (usersOptions.loading || usersOptions.error || !usersOptions.data))
    )
      return;
    if (creating) {
      const missing = roleScopes.filter(
        (scope) =>
          scope.requiredOnCreate && roleKeys(roles[scope.key]).length === 0,
      );
      if (missing.length) {
        setServerErrors(
          Object.fromEntries(
            missing.map((scope) => [scope.key, t('management.required')]),
          ),
        );
        document
          .getElementById(
            `${formId}-roles-${encodeURIComponent(missing[0].key)}`,
          )
          ?.focus();
        return;
      }
    }
    if (!creating && !canUpdate && Object.keys(changedRoles).length === 0)
      return;
    if (!creating && removedRoles.length > 0 && !confirmed) {
      setConfirmRoles(true);
      return;
    }
    const { name, username, email } = fields;
    const extra = Object.fromEntries(
      Object.entries(fields).filter(([key]) => !OWN_FIELDS.has(key)),
    );
    const input = creating
      ? {
          ...fields,
          name: name.trim(),
          email: email.trim(),
          ...(username.trim()
            ? { username: username.trim() }
            : { username: undefined }),
          roleScopes: Object.fromEntries(
            Object.entries(roles).filter(([, value]) => value !== ''),
          ),
        }
      : {
          ...(canUpdate
            ? {
                ...extra,
                // Send only the profile fields the viewer changed: the endpoint is a PATCH
                // where omitted fields stay untouched, so a stale copy held by another open
                // tab cannot overwrite a concurrent edit when this save goes through.
                ...(name.trim() === (initial?.name ?? '')
                  ? {}
                  : { name: name.trim() }),
                ...(email.trim() === (initial?.email ?? '')
                  ? {}
                  : { email: email.trim() }),
                ...((username.trim() || null) === (initial?.username ?? null)
                  ? {}
                  : { username: username.trim() || null }),
              }
            : {}),
          ...(canAssign && Object.keys(changedRoles).length
            ? { roleScopes: changedRoles }
            : {}),
        };
    const attempt: SaveAttempt<Values> = {
      request: { userId, creating, input },
      fields,
      roleDraft,
    };
    // An earlier save's result is unknown but its input is gone (the form was reopened): the notice above the form asks
    // the viewer to check the list first, and nothing is sent until they confirm.
    if (submission.pending && !lastAttempt) {
      document.getElementById(`${formId}-unresolved`)?.focus();
      return;
    }
    // While an earlier save's result is unknown, it stays the one "Retry" sends, and the controller refuses this one.
    if (!submission.pending) setLastAttempt(attempt);
    await send(form, attempt);
  };
  /** Sends one save; a retry sends the same attempt again. */
  const send = async (form: HTMLFormElement, attempt: SaveAttempt<Values>) => {
    const recovering = submission.pending;
    setRequestBusy(true);
    setError(undefined);
    setRetryRefused(false);
    setServerErrors({});
    try {
      // The snapshot the controller hands back is the request it first saw, so a retry cannot send edited values.
      const updated = await submission.run(
        attempt.request,
        (idempotencyKey, signal, request) =>
          request.creating
            ? client.create<TUser>(
                request.input as unknown as CreateUserInput,
                idempotencyKey,
                signal,
              )
            : client.update<TUser>(
                request.userId!,
                request.input as UpdateUserInput,
                idempotencyKey,
                signal,
              ),
      );
      if (!updated) return;
      setLastAttempt(undefined);
      setDirty(false);
      reloadParent?.(updated);
      toaster.show({
        type: 'success',
        title: t(creating ? 'management.created' : 'management.saved', {
          name: updated.name,
        }),
      });
      setConfirmRoles(false);
      leave.allow();
      void navigate(closeTo, { replace: true });
    } catch (next) {
      setConfirmRoles(false);
      // The original save is known not to have been made, so the form is free again: the viewer corrects the input and
      // saves it as a new operation.
      if (recovering && refusedAsNotSaved(next)) {
        acknowledgeNotCommitted();
        setLastAttempt(undefined);
      } else if (recovering && definiteRefusal(next)) setRetryRefused(true);
      // A refusal that names one field marks that field; `USER_IDENTITY_CONFLICT` cannot tell the email from the
      // username apart, so it stays a message for the whole form.
      const field =
        next instanceof ApiClientError
          ? FIELD_REASONS[next.reason ?? '']
          : undefined;
      if (field && (field.field !== 'password' || creating)) {
        setServerErrors({ [field.field]: t(field.message) });
        form
          .querySelector<HTMLInputElement>(`[name="${field.field}"]`)
          ?.focus();
      } else {
        setError(next);
      }
    } finally {
      setRequestBusy(false);
    }
  };
  const focusedRef = useRef(false);
  useEffect(() => {
    if (creating || userLoading || data.error || focusedRef.current) return;
    focusedRef.current = true;
    const frame = requestAnimationFrame(() =>
      document.getElementById(`${formId}-name`)?.focus(),
    );
    return () => cancelAnimationFrame(frame);
  }, [creating, data.error, userLoading, formId]);
  const change = (name: string, value: unknown) => {
    // Several changes in one event each build on the last, so none is lost.
    setDraftFields((old) => ({ ...(old ?? fields), [name]: value }));
    setServerErrors((old) => ({ ...old, [name]: '' }));
    setDirty(true);
  };
  const optionsUnavailable =
    usersOptions.loading || Boolean(usersOptions.error) || !usersOptions.data;
  return {
    creating,
    userId,
    formId,
    user: initial,
    values: fields,
    setValue: change,
    field: (name) => ({
      id: `${formId}-${name}`,
      name,
      value: textValue((fields as Record<string, unknown>)[name]),
      disabled: !(creating ? allowed : canUpdate) || busy,
      error: fieldError(name),
      errorId: `${formId}-${name}-error`,
      onChange: (value) => change(name, value),
    }),
    roles: {
      scopes: roleScopes,
      value: (scope) =>
        roles[scope.key] ?? (scope.selection === 'single' ? '' : []),
      set: (scopeKey, value) => {
        setRoleDraft((old) => ({ ...old, [scopeKey]: value }));
        setServerErrors((old) => ({ ...old, [scopeKey]: '' }));
        setDirty(true);
      },
      error: (scopeKey) => serverErrors[scopeKey] || undefined,
      fieldId: (scopeKey) => `${formId}-roles-${encodeURIComponent(scopeKey)}`,
      disabled: !canAssign || busy,
      required: (scope) => creating && scope.requiredOnCreate,
    },
    frame: {
      closeTo,
      beforeClose: leave.guard,
      leaveDialog: leave.dialog,
      loading: userLoading,
      loadError: data.error,
      reloadUser: data.reload,
      optionsError: usersOptions.error,
      reloadOptions: usersOptions.reload,
      busy,
      error,
      outcomeUnknown: Boolean(error) && submission.pending && !retryRefused,
      unresolved:
        submission.pending && (!lastAttempt || retryRefused) && !busy
          ? {
              id: `${formId}-unresolved`,
              reason: retryRefused ? 'retryRefused' : 'inputLost',
              resolve: () => {
                acknowledgeNotCommitted();
                setLastAttempt(undefined);
                setRetryRefused(false);
                setError(undefined);
              },
            }
          : undefined,
      retry:
        submission.pending && lastAttempt
          ? () => {
              if (!formRef.current || busy) return;
              retryRequested.current = true;
              formRef.current.requestSubmit();
            }
          : undefined,
      allowed,
      readOnly:
        !creating && !allowed && !editCheck.isPending && !assignCheck.isPending,
      assignRoleRequired:
        creating && canCreate && !assignCheck.isPending && !canAssign,
      submitDisabled:
        busy ||
        (!creating &&
          (!dirty || (!canUpdate && Object.keys(changedRoles).length === 0))) ||
        Boolean(data.error) ||
        (!creating && (userLoading || (canAssign && optionsUnavailable))) ||
        (creating && optionsUnavailable),
      formRef,
      submit: (form) => void save(form),
      cancel: () => void navigate(closeTo, { replace: true }),
      roleRemoval: {
        open: confirmRoles,
        roles: removedRoles,
        confirm: () => {
          if (formRef.current) void save(formRef.current, true);
        },
        cancel: () => setConfirmRoles(false),
      },
    },
    passwordPolicy: usersOptions.data?.passwordPolicy,
  };
}
