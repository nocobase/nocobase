import type { Dispatch, SetStateAction } from 'react';
import { ApiClientError, useApiClient } from '@nocobase/app-client';
import { useAuthentication } from '@nocobase/app-plugin-authentication/client';
import { useTranslation } from '@nocobase/i18n/client';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useOutletContext } from 'react-router';
import type {
  GrantablePermissions,
  KeyPermissionGrant,
} from '../../shared/scopes.js';
import type { SystemKeysOutletContext } from './system-keys.js';
import { useApiKeysAdminApi, type SystemKey } from '../lib/admin-api.js';
import {
  isNameMissing,
  serverErrorField,
  withoutError,
  type KeyFieldErrors,
} from '../lib/key-form-errors.js';
import { useApiKeysApi } from '../lib/api.js';
import type { CreateSystemKeyInput } from '../lib/admin-api.js';

import type {
  KeyOption,
  KeyOptionPage,
} from '../components/key-option-picker.js';

const NEVER = 'never' as const;
/** How many people one page of the owner picker lists. */
const USERS_PAGE = 20;

interface UserOption {
  readonly id: string;
  readonly name: string;
  readonly email?: string | null | undefined;
}

function userOption(user: UserOption): KeyOption {
  return {
    id: user.id,
    title: user.name || user.email || user.id,
    ...(user.email ? { description: user.email } : {}),
  };
}
interface SystemKeyCreationState {
  grantable: GrantablePermissions | undefined;
  loadError: unknown;
  created: CreatedSystemKey | undefined;
  setCreated: Dispatch<SetStateAction<CreatedSystemKey | undefined>>;
  back: () => void;
  openCreated: () => void;
}

/** Loads the grants available for a new key and handles returning to the key list or detail. */
export function useSystemKeyCreation(): SystemKeyCreationState {
  const api = useApiKeysApi();
  const navigate = useNavigate();
  const outlet = useOutletContext<SystemKeysOutletContext | undefined>();
  const [grantable, setGrantable] = useState<GrantablePermissions>();
  const [loadError, setLoadError] = useState<unknown>();
  const [created, setCreated] = useState<{
    key: SystemKey;
    secret: string;
  }>();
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
  const back = (): void => {
    outlet?.reload();
    void navigate('..', { relative: 'path' });
  };

  const openCreated = () => {
    if (!created) return;
    outlet?.reload();
    void navigate(`../${encodeURIComponent(created.key.identityId)}`, {
      relative: 'path',
    });
  };
  return { grantable, loadError, created, setCreated, back, openCreated };
}
/** The one-time credential returned when creating a system key. */
export type CreatedSystemKey = { key: SystemKey; secret: string };
interface SystemKeyFormModel {
  name: string;
  setName: Dispatch<SetStateAction<string>>;
  description: string;
  setDescription: Dispatch<SetStateAction<string>>;
  ownerId: string | undefined;
  setOwnerId: Dispatch<SetStateAction<string | undefined>>;
  expiry: number | 'never';
  setExpiry: Dispatch<SetStateAction<number | 'never'>>;
  grants: readonly KeyPermissionGrant[];
  setGrants: Dispatch<SetStateAction<readonly KeyPermissionGrant[]>>;
  objects: Readonly<Record<string, readonly string[]>>;
  setObjects: Dispatch<
    SetStateAction<Readonly<Record<string, readonly string[]>>>
  >;
  /** Picks the records a business is limited to, or every record with `undefined`. */
  pickRecords: (business: string, next: readonly string[] | undefined) => void;
  /** What the last submission found wrong, by field; see `KeyFieldErrors`. Editing a field clears its error. */
  fieldErrors: KeyFieldErrors;
  /** Why the last submission failed when no field is to blame, shown at the top of the form. */
  formError: string | undefined;
  /** How many submissions have failed, so the page can move focus to the first error after each one. */
  failures: number;
  /** @deprecated The form error, or else the first field error; show `formError` and `fieldErrors` instead. */
  error: string | undefined;
  submitting: boolean;
  sources: Set<string>;
  granted: Set<string>;
  searchUsers: (query: string, page: number) => Promise<KeyOptionPage>;
  /** Names an owner by id: the signed-in person from their session, anyone else from the user directory. */
  resolveUser: (id: string) => Promise<KeyOption | undefined>;
  submit: () => Promise<void>;
}

/** Manages the draft and creates a key. A validator can return a message to prevent submission. */
export function useSystemKeyForm(
  t: ReturnType<typeof useTranslation>['t'],
  {
    grantable,
    onCreated,
    validate,
  }: {
    readonly grantable: GrantablePermissions;
    readonly onCreated: (created: CreatedSystemKey) => void;
    readonly validate?: (
      input: Readonly<CreateSystemKeyInput>,
    ) => string | undefined;
  },
): SystemKeyFormModel {
  const admin = useApiKeysAdminApi();
  const client = useApiClient();
  const { session } = useAuthentication();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [ownerId, setOwnerId] = useState<string | undefined>(session?.user.id);
  const [expiry, setExpiry] = useState<number | typeof NEVER>(365);
  const [grants, setGrants] = useState<readonly KeyPermissionGrant[]>([]);
  const [objects, setObjects] = useState<
    Readonly<Record<string, readonly string[]>>
  >({});
  const [fieldErrors, setFieldErrors] = useState<KeyFieldErrors>({});
  const [formError, setFormError] = useState<string>();
  const [failures, setFailures] = useState(0);
  const clearError = (...fields: string[]): void =>
    setFieldErrors((current) => fields.reduce(withoutError, current));
  const changeName: Dispatch<SetStateAction<string>> = (value) => {
    setName(value);
    clearError('name');
  };
  const changeExpiry: Dispatch<SetStateAction<number | 'never'>> = (value) => {
    setExpiry(value);
    clearError('expiry');
  };
  const changeGrants: Dispatch<
    SetStateAction<readonly KeyPermissionGrant[]>
  > = (value) => {
    setGrants(value);
    clearError('permissions');
  };
  const changeObjects: Dispatch<
    SetStateAction<Readonly<Record<string, readonly string[]>>>
  > = (value) => {
    setObjects(value);
    clearError('permissions');
  };
  const pickRecords = (
    business: string,
    next: readonly string[] | undefined,
  ): void =>
    setObjects((current) => {
      const { [business]: _removed, ...rest } = current;
      return next === undefined ? rest : { ...rest, [business]: next };
    });
  const fail = (errors: KeyFieldErrors, message?: string): void => {
    setFieldErrors(errors);
    setFormError(message);
    setFailures((count) => count + 1);
  };
  const [submitting, setSubmitting] = useState(false);
  const sources = new Set(grantable.objectSources);
  const granted = new Set(grants.map((grant) => grant.resource.id));
  const searchUsers = useCallback(
    async (query: string, page: number): Promise<KeyOptionPage> => {
      const answer = await client.request<{
        data: UserOption[];
        meta: { total: number };
      }>({
        path: 'users',
        query: {
          ...(query ? { q: query } : {}),
          page: String(page),
          pageSize: String(USERS_PAGE),
        },
      });
      return { items: answer.data.map(userOption), total: answer.meta.total };
    },
    [client],
  );
  const sessionUser = session?.user;
  const resolveUser = useCallback(
    async (id: string): Promise<KeyOption | undefined> => {
      if (sessionUser?.id === id) return userOption(sessionUser);
      const answer = await client.request<{ data: UserOption }>({
        path: `users/${encodeURIComponent(id)}`,
      });
      return userOption(answer.data);
    },
    [client, sessionUser],
  );

  const submit = async (): Promise<void> => {
    if (isNameMissing(name)) {
      fail({ name: t('create.errors.NAME_REQUIRED') });
      return;
    }
    const picked = Object.fromEntries(
      Object.entries(objects).filter(([business]) => granted.has(business)),
    );
    const input: CreateSystemKeyInput = {
      name: name.trim(),
      description: description.trim() || null,
      ownerId: ownerId ?? null,
      expiresInDays: expiry === NEVER ? null : expiry,
      permissions: {
        grants,
        ...(Object.keys(picked).length ? { objects: picked } : {}),
      },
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
      onCreated(await admin.createSystemKey(input));
    } catch (failure) {
      const reason =
        failure instanceof ApiClientError ? failure.reason : undefined;
      const message = reason
        ? t(`create.errors.${reason}`, { defaultValue: t('create.failed') })
        : t('create.failed');
      const field = serverErrorField(reason, ['name', 'expiry', 'permissions']);
      if (field) fail({ [field]: message });
      else fail({}, message);
    } finally {
      setSubmitting(false);
    }
  };

  return {
    name,
    setName: changeName,
    description,
    setDescription,
    ownerId,
    setOwnerId,
    expiry,
    setExpiry: changeExpiry,
    grants,
    setGrants: changeGrants,
    objects,
    setObjects: changeObjects,
    pickRecords,
    fieldErrors,
    formError,
    failures,
    error: formError ?? Object.values(fieldErrors)[0],
    submitting,
    sources,
    granted,
    searchUsers,
    resolveUser,
    submit,
  };
}
