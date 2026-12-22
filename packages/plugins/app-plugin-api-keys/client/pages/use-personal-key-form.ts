import type { Dispatch, SetStateAction } from 'react';
import type { KeyTemplateView } from '../../shared/scopes.js';
import type { PermissionTable } from '../components/permission-table.js';
import type { ComponentProps } from 'react';
import { ApiClientError } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useOutletContext } from 'react-router';
import type {
  CreatedApiKey,
  GrantablePermissions,
  KeyPermissionGrant,
  KeyPermissions,
  LocalizedText,
} from '../../shared/scopes.js';
import {
  isNameMissing,
  serverErrorField,
  withoutError,
  type KeyFieldErrors,
} from '../lib/key-form-errors.js';
import { useApiKeysApi } from '../lib/api.js';
import type { PersonalKeysOutletContext } from './personal-keys.js';
import type { CreateKeyInput } from '../lib/api.js';

const EXPIRY_DAYS = [30, 90, 180, 365] as const;

const NEVER = 'never' as const;

type Mode = 'custom' | 'sameAsMe';

/**
 * Everything the person may give a key, without sensitive and high-risk actions — those the server marks, and the
 * high-risk ones the table marks (`risky`, as `<type>:<id>/<action>`) — which are turned on one by one.
 */
export function everything(
  grantable: Pick<GrantablePermissions, 'grants'>,
  risky: ReadonlySet<string> = new Set(),
): KeyPermissionGrant[] {
  return grantable.grants.flatMap((grant) => {
    if (
      grant.resource.type === 'page' ||
      grant.resource.type === 'user' ||
      (grant.resource.type === 'resource' && grant.resource.id === 'users')
    )
      return [];
    const key = `${grant.resource.type}:${grant.resource.id}`;
    const actions = grant.actions
      .filter(
        (action) =>
          action.humanOnly === null &&
          !action.risk &&
          !risky.has(`${key}/${action.action}`),
      )
      // A composite action keeps the records the person holds now, so the key does not widen with their roles later.
      .map((action) =>
        action.policy
          ? { action: action.action, policy: action.policy }
          : { action: action.action },
      );
    return actions.length ? [{ resource: grant.resource, actions }] : [];
  });
}
interface PersonalKeyCreationState {
  grantable: GrantablePermissions | undefined;
  loadError: unknown;
  created: CreatedApiKey | undefined;
  setCreated: Dispatch<SetStateAction<CreatedApiKey | undefined>>;
  close: () => void;
  cancel: () => undefined;
}

/** Loads the grants available for a new key and handles returning to the key list or detail. */
export function usePersonalKeyCreation(): PersonalKeyCreationState {
  const api = useApiKeysApi();
  const navigate = useNavigate();
  const outlet = useOutletContext<PersonalKeysOutletContext | undefined>();
  const [grantable, setGrantable] = useState<GrantablePermissions>();
  const [loadError, setLoadError] = useState<unknown>();
  const [created, setCreated] = useState<CreatedApiKey>();

  useEffect(() => {
    let active = true;
    api.grantable().then(
      (value) => {
        if (active) setGrantable(value);
      },
      (error: unknown) => {
        if (active) setLoadError(error);
      },
    );
    return () => {
      active = false;
    };
  }, [api]);

  const close = (): void => {
    outlet?.reload();
    void navigate('..', { relative: 'path' });
  };

  const cancel = () => void navigate('..', { relative: 'path' });
  return { grantable, loadError, created, setCreated, close, cancel };
}

interface PersonalKeyFormModel {
  text: (value: LocalizedText) => string;
  name: string;
  setName: Dispatch<SetStateAction<string>>;
  description: string;
  setDescription: Dispatch<SetStateAction<string>>;
  mode: Mode;
  setMode: Dispatch<SetStateAction<Mode>>;
  grants: readonly KeyPermissionGrant[];
  objects: Readonly<Record<string, readonly string[]>>;
  setObjects: Dispatch<
    SetStateAction<Readonly<Record<string, readonly string[]>>>
  >;
  template: string;
  changeGrants: (grants: readonly KeyPermissionGrant[]) => void;
  updateRisky: NonNullable<ComponentProps<typeof PermissionTable>['onRisky']>;
  /** Picks the records a business is limited to, or every record with `undefined`. */
  pickRecords: (business: string, next: readonly string[] | undefined) => void;
  max: number | null;
  /** What the last submission found wrong, by field; see `KeyFieldErrors`. Editing a field clears its error. */
  fieldErrors: KeyFieldErrors;
  /** Why the last submission failed when no field is to blame, shown at the top of the form. */
  formError: string | undefined;
  /** How many submissions have failed, so the page can move focus to the first error after each one. */
  failures: number;
  /** @deprecated The form error, or else the first field error; show `formError` and `fieldErrors` instead. */
  error: string | undefined;
  submitting: boolean;
  scoped: boolean;
  choices: (30 | 90 | 180 | 365)[];
  neverAllowed: boolean;
  shownExpiry: number | 'never';
  setExpiry: Dispatch<SetStateAction<number | 'never'>>;
  sources: Set<string>;
  granted: Set<string>;
  readOnlyTemplate: KeyTemplateView | undefined;
  confirming:
    | {
        readonly id: string;
        readonly actions: readonly string[];
      }
    | undefined;
  setConfirming: Dispatch<
    SetStateAction<
      | {
          readonly id: string;
          readonly actions: readonly string[];
        }
      | undefined
    >
  >;
  chooseTemplate: (id: string) => void;
  applyTemplate: (id: string) => void;
  submit: () => Promise<void>;
  selectEverything: () => void;
  clearGrants: () => void;
}

/** Manages the draft and creates a key. A validator can return a message to prevent submission. */
export function usePersonalKeyForm(
  t: ReturnType<typeof useTranslation>['t'],
  {
    grantable,
    onCreated,
    validate,
  }: {
    readonly grantable: GrantablePermissions;
    readonly onCreated: (created: CreatedApiKey) => void;
    readonly validate?: (input: Readonly<CreateKeyInput>) => string | undefined;
  },
): PersonalKeyFormModel {
  const api = useApiKeysApi();
  const text = (value: LocalizedText): string =>
    typeof value === 'string'
      ? value
      : t(value.key, {
          ns: value.ns,
          defaultValue: value.key,
        });
  const max = grantable.maxScopedKeyDays;
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [mode, setMode] = useState<Mode>('custom');
  const [expiry, setExpiry] = useState<number | typeof NEVER>(
    grantable.defaultExpiresInDays,
  );
  const [grants, setGrants] = useState<readonly KeyPermissionGrant[]>(() =>
    everything(grantable),
  );
  const [objects, setObjects] = useState<
    Readonly<Record<string, readonly string[]>>
  >({});
  const [template, setTemplate] = useState<string>('');
  // High-risk actions as the table marks them; until the person changes anything, the default leaves them out too.
  const [risky, setRisky] = useState<ReadonlySet<string>>(() => new Set());
  const [touched, setTouched] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<KeyFieldErrors>({});
  const [formError, setFormError] = useState<string>();
  const [failures, setFailures] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const clearError = (...fields: string[]): void =>
    setFieldErrors((current) => fields.reduce(withoutError, current));
  const clearGrantErrors = (): void =>
    setFieldErrors((current) =>
      Object.keys(current)
        .filter(
          (field) => field === 'permissions' || field.startsWith('records:'),
        )
        .reduce(withoutError, current),
    );
  const changeName: Dispatch<SetStateAction<string>> = (value) => {
    setName(value);
    clearError('name');
  };
  const changeMode: Dispatch<SetStateAction<Mode>> = (value) => {
    setMode(value);
    clearError('scope');
    clearGrantErrors();
  };
  const changeExpiry: Dispatch<SetStateAction<number | 'never'>> = (value) => {
    setExpiry(value);
    clearError('expiry');
  };
  const changeObjects: Dispatch<
    SetStateAction<Readonly<Record<string, readonly string[]>>>
  > = (value) => {
    setObjects(value);
    clearGrantErrors();
  };
  const pickRecords = (
    business: string,
    next: readonly string[] | undefined,
  ): void => {
    setObjects((current) => {
      const { [business]: _removed, ...rest } = current;
      return next === undefined ? rest : { ...rest, [business]: next };
    });
    clearError(`records:${business}`);
  };

  const scoped = mode === 'custom';
  const choices = EXPIRY_DAYS.filter((days) => max === null || days <= max);
  const neverAllowed = !scoped || max === null;
  // A choice no longer offered, such as Never after switching to Custom, falls back to the default.
  const shownExpiry =
    expiry === NEVER
      ? neverAllowed
        ? NEVER
        : grantable.defaultExpiresInDays
      : expiry;
  const sources = useMemo(
    () => new Set(grantable.objectSources),
    [grantable.objectSources],
  );
  const granted = new Set(grants.map((grant) => grant.resource.id));
  const readOnlyTemplate = grantable.templates.find(
    (entry) => entry.id === 'read-only',
  );

  // A template's high-risk actions, by the server's marks and the table's; applying one asks first.
  const riskyIn = (id: string): string[] => {
    const found = grantable.templates.find((entry) => entry.id === id);
    if (!found) return [];
    return found.permissions.grants.flatMap((grant) => {
      const key = `${grant.resource.type}:${grant.resource.id}`;
      const offered = grantable.grants.find(
        (entry) =>
          entry.resource.type === grant.resource.type &&
          entry.resource.id === grant.resource.id,
      );
      return grant.actions
        .filter(
          ({ action }) =>
            risky.has(`${key}/${action}`) ||
            offered?.actions.some(
              (entry) => entry.action === action && entry.risk === 'high',
            ),
        )
        .map(({ action }) => {
          const title = offered?.actions.find(
            (entry) => entry.action === action,
          )?.title;
          return title ? text(title) : action;
        });
    });
  };
  const [confirming, setConfirming] = useState<{
    readonly id: string;
    readonly actions: readonly string[];
  }>();
  const chooseTemplate = (id: string): void => {
    const actions = riskyIn(id);
    if (actions.length) setConfirming({ id, actions });
    else applyTemplate(id);
  };

  const applyTemplate = (id: string): void => {
    const found = grantable.templates.find((entry) => entry.id === id);
    if (!found) return;
    clearGrantErrors();
    setTemplate(id);
    setTouched(true);
    setGrants(found.permissions.grants);
    setObjects(found.permissions.objects ?? {});
    if (found.expiresInDays !== null)
      changeExpiry(
        max === null ? found.expiresInDays : Math.min(found.expiresInDays, max),
      );
  };

  const fail = (errors: KeyFieldErrors, message?: string): void => {
    setFieldErrors(errors);
    setFormError(message);
    setFailures((count) => count + 1);
  };

  const submit = async (): Promise<void> => {
    // Every field is checked at once, so all its problems show together.
    const errors: Record<string, string> = {};
    if (isNameMissing(name)) errors.name = t('create.errors.NAME_REQUIRED');
    let permissions: KeyPermissions | null = null;
    if (scoped) {
      const picked = Object.fromEntries(
        Object.entries(objects).filter(([business]) => granted.has(business)),
      );
      if (!grants.length) errors.permissions = t('create.nothingSelected');
      for (const [business, ids] of Object.entries(picked)) {
        if (ids.length) continue;
        const title = grantable.grants.find(
          (grant) => grant.resource.id === business,
        )?.title;
        errors[`records:${business}`] = t('create.pickRequired', {
          name: title ? text(title) : business,
        });
      }
      permissions = {
        grants,
        ...(Object.keys(picked).length ? { objects: picked } : {}),
      };
    }
    if (Object.keys(errors).length) {
      fail(errors);
      return;
    }
    const input: CreateKeyInput = {
      name: name.trim(),
      description: description.trim() || null,
      expiresInDays: shownExpiry === NEVER ? null : shownExpiry,
      permissions,
    };
    const validationError = validate?.(input);
    if (validationError) {
      fail({}, validationError);
      return;
    }
    setFieldErrors({});
    setFormError(undefined);
    setSubmitting(true);
    try {
      onCreated(await api.create(input));
    } catch (failure) {
      const reason =
        failure instanceof ApiClientError ? failure.reason : undefined;
      const message = reason
        ? t(`create.errors.${reason}`, { defaultValue: t('create.failed') })
        : t('create.failed');
      const field = serverErrorField(
        reason,
        scoped
          ? ['name', 'scope', 'expiry', 'permissions']
          : ['name', 'scope', 'expiry'],
      );
      if (field) fail({ [field]: message });
      else fail({}, message);
    } finally {
      setSubmitting(false);
    }
  };

  const selectEverything = () => {
    clearGrantErrors();
    setTemplate('');
    setTouched(true);
    setGrants(everything(grantable, risky));
    setObjects({});
  };
  const clearGrants = () => {
    clearGrantErrors();
    setTemplate('');
    setTouched(true);
    setGrants([]);
    setObjects({});
  };
  const changeGrants = (next: readonly KeyPermissionGrant[]) => {
    // A row keeps its records error while it stays granted: its records are unchanged.
    const still = new Set(next.map((grant) => grant.resource.id));
    setFieldErrors((current) =>
      Object.keys(current)
        .filter(
          (field) =>
            field === 'permissions' ||
            (field.startsWith('records:') &&
              !still.has(field.slice('records:'.length))),
        )
        .reduce(withoutError, current),
    );
    setTemplate('');
    setTouched(true);
    setGrants(next);
  };
  const updateRisky: NonNullable<
    ComponentProps<typeof PermissionTable>['onRisky']
  > = (actions) => {
    const next = new Set(
      actions.map(
        (entry) =>
          `${entry.resource.type}:${entry.resource.id}/${entry.action}`,
      ),
    );
    setRisky(next);
    if (!touched) setGrants(everything(grantable, next));
  };

  return {
    text,
    name,
    setName: changeName,
    description,
    setDescription,
    mode,
    setMode: changeMode,
    grants,
    objects,
    setObjects: changeObjects,
    template,
    changeGrants,
    updateRisky,
    pickRecords,
    max,
    fieldErrors,
    formError,
    failures,
    error: formError ?? Object.values(fieldErrors)[0],
    submitting,
    scoped,
    choices,
    neverAllowed,
    shownExpiry,
    setExpiry: changeExpiry,
    sources,
    granted,
    readOnlyTemplate,
    confirming,
    setConfirming,
    chooseTemplate,
    applyTemplate,
    submit,
    selectEverything,
    clearGrants,
  };
}
