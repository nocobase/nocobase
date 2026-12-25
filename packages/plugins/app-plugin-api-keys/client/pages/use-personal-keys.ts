import type { Dispatch, SetStateAction } from 'react';
import { useToaster } from '@nocobase/app-client';
import type { useTranslation } from '@nocobase/i18n/client';
import { useCallback, useEffect, useState } from 'react';
import { useLocation } from 'react-router';
import type { ApiKeyView, CreatedApiKey } from '../../shared/scopes.js';
import { useApiKeysApi, type OwnKeysMeta } from '../lib/api.js';
import { IDLE_REMINDER_DAYS, idleDays } from '../lib/format.js';

/** What the list's outlet gives the create and detail pages: a way to refresh the list after a change. */
export interface PersonalKeysOutletContext {
  readonly reload: () => void;
}
interface PersonalKeysState {
  state: {
    keys?: ApiKeyView[];
    meta?: OwnKeysMeta;
    error?: unknown;
  };
  keys: ApiKeyView[] | undefined;
  /** The list is being read again, such as after Retry. */
  reloading: boolean;
  mayCreate: boolean;
  reminders: string[];
  reload: () => void;
  revoking: ApiKeyView | undefined;
  setRevoking: Dispatch<SetStateAction<ApiKeyView | undefined>>;
  rotating: ApiKeyView | undefined;
  setRotating: Dispatch<SetStateAction<ApiKeyView | undefined>>;
  rotated: CreatedApiKey | undefined;
  setRotated: Dispatch<SetStateAction<CreatedApiKey | undefined>>;
  revokeKey: () => Promise<void>;
  rotateKey: () => Promise<void>;
}

/** Loads the signed-in person’s keys and coordinates revocation, rotation and list refresh. */
export function usePersonalKeys(
  t: ReturnType<typeof useTranslation>['t'],
): PersonalKeysState {
  const api = useApiKeysApi();
  const toaster = useToaster();
  const location = useLocation();
  const [state, setState] = useState<{
    keys?: ApiKeyView[];
    meta?: OwnKeysMeta;
    error?: unknown;
  }>({});
  const [revision, setRevision] = useState(0);
  const [reloading, setReloading] = useState(false);
  const reload = useCallback(() => {
    setReloading(true);
    setRevision((value) => value + 1);
  }, []);
  const [revoking, setRevoking] = useState<ApiKeyView>();
  const [rotating, setRotating] = useState<ApiKeyView>();
  const [rotated, setRotated] = useState<CreatedApiKey>();

  useEffect(() => {
    let active = true;
    api.list().then(
      (result) => {
        if (!active) return;
        setState({ keys: result.data, meta: result.meta });
        setReloading(false);
      },
      (error: unknown) => {
        if (!active) return;
        setState((current) => ({ ...current, error }));
        setReloading(false);
      },
    );
    return () => {
      active = false;
    };
    // The list reads again when a child page closes, so a key made or revoked there shows.
  }, [api, revision, location.pathname]);

  const keys = state.keys;
  const mayCreate = state.meta?.mayCreate ?? false;
  const reminders: string[] = [];
  for (const key of keys ?? []) {
    if (key.permissions === null)
      reminders.push(t('personal.reminderSameAsMe', { name: key.name ?? '' }));
    else if (idleDays(key) >= IDLE_REMINDER_DAYS)
      reminders.push(
        t('personal.reminderIdle', {
          name: key.name ?? '',
          days: idleDays(key),
        }),
      );
  }

  const revokeKey = async () => {
    if (!revoking) return;
    try {
      await api.revoke(revoking.id);
      toaster.show({ type: 'success', title: t('personal.revoked') });
      setRevoking(undefined);
      reload();
    } catch {
      toaster.show({ type: 'error', title: t('personal.revokeFailed') });
    }
  };
  const rotateKey = async () => {
    if (!rotating) return;
    try {
      setRotated(await api.rotate(rotating.id));
      setRotating(undefined);
      reload();
    } catch {
      toaster.show({ type: 'error', title: t('personal.rotateFailed') });
    }
  };
  return {
    state,
    keys,
    reloading,
    mayCreate,
    reminders,
    reload,
    revoking,
    setRevoking,
    rotating,
    setRotating,
    rotated,
    setRotated,
    revokeKey,
    rotateKey,
  };
}
