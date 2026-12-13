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
import { useApiKeysApi } from '../lib/api.js';
import type { PersonalKeysOutletContext } from './personal-keys.js';
import type { CreateKeyInput } from '../lib/api.js';

const EXPIRY_DAYS = [30, 90, 180, 365] as const;

const NEVER = 'never' as const;

type Mode = 'custom' | 'sameAsMe';

/**
 * Everything the person may give a key, without high-risk actions — those the server marks and those the table marks
 * (`risky`, as `<type>:<id>/<action>`) — which are turned on one by one after a warning.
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
          action.risk !== 'high' &&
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
  max: number | null;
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
  const [error, setError] = useState<string>();
  const [submitting, setSubmitting] = useState(false);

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
    setTemplate(id);
    setTouched(true);
    setGrants(found.permissions.grants);
    setObjects(found.permissions.objects ?? {});
    if (found.expiresInDays !== null)
      setExpiry(
        max === null ? found.expiresInDays : Math.min(found.expiresInDays, max),
      );
  };

  const submit = async (): Promise<void> => {
    setError(undefined);
    if (!name.trim()) {
      setError(t('create.errors.INVALID_NAME'));
      return;
    }
    let permissions: KeyPermissions | null = null;
    if (scoped) {
      if (!grants.length) {
        setError(t('create.nothingSelected'));
        return;
      }
      const picked = Object.fromEntries(
        Object.entries(objects).filter(([business]) => granted.has(business)),
      );
      const missing = Object.entries(picked).find(([, ids]) => !ids.length);
      if (missing) {
        setError(t('create.pickRequired', { name: missing[0] }));
        return;
      }
      permissions = {
        grants,
        ...(Object.keys(picked).length ? { objects: picked } : {}),
      };
    }
    const input: CreateKeyInput = {
      name: name.trim(),
      description: description.trim() || null,
      expiresInDays: shownExpiry === NEVER ? null : shownExpiry,
      permissions,
    };
    const validationError = validate?.(input);
    if (validationError) {
      setError(validationError);
      return;
    }
    setSubmitting(true);
    try {
      onCreated(await api.create(input));
    } catch (failure) {
      const reason =
        failure instanceof ApiClientError ? failure.reason : undefined;
      setError(
        reason
          ? t(`create.errors.${reason}`, { defaultValue: t('create.failed') })
          : t('create.failed'),
      );
    } finally {
      setSubmitting(false);
    }
  };

  const selectEverything = () => {
    setTemplate('');
    setTouched(true);
    setGrants(everything(grantable, risky));
    setObjects({});
  };
  const clearGrants = () => {
    setTemplate('');
    setTouched(true);
    setGrants([]);
    setObjects({});
  };
  const changeGrants = (next: readonly KeyPermissionGrant[]) => {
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
    setName,
    description,
    setDescription,
    mode,
    setMode,
    grants,
    objects,
    setObjects,
    template,
    changeGrants,
    updateRisky,
    max,
    error,
    submitting,
    scoped,
    choices,
    neverAllowed,
    shownExpiry,
    setExpiry,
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
