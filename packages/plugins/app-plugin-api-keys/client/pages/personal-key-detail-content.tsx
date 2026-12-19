import type { Dispatch, SetStateAction } from 'react';
import { useToaster } from '@nocobase/app-client';
import type { useTranslation } from '@nocobase/i18n/client';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useOutletContext, useParams } from 'react-router';
import { useCan } from '@nocobase/app-plugin-authorization/client';
import type { ApiKeyDetailView, CreatedApiKey } from '../../shared/scopes.js';
import { useApiKeysApi } from '../lib/api.js';
import type { PersonalKeysOutletContext } from './personal-keys.js';

interface PersonalKeyDetailState {
  keyId: string;
  key: ApiKeyDetailView | undefined;
  error: unknown;
  mayCreate: boolean;
  reload: () => void;
  revoking: boolean;
  setRevoking: Dispatch<SetStateAction<boolean>>;
  rotating: boolean;
  setRotating: Dispatch<SetStateAction<boolean>>;
  rotated: CreatedApiKey | undefined;
  setRotated: Dispatch<SetStateAction<CreatedApiKey | undefined>>;
  mayCheck: boolean;
  lapsedCount: number;
  revokeKey: () => Promise<void>;
  rotateKey: () => Promise<void>;
}

/** Loads the selected personal key and coordinates its rotation or revocation. */
export function usePersonalKeyDetail(
  t: ReturnType<typeof useTranslation>['t'],
): PersonalKeyDetailState {
  const { keyId = '' } = useParams();
  const api = useApiKeysApi();
  const toaster = useToaster();
  const navigate = useNavigate();
  const outlet = useOutletContext<PersonalKeysOutletContext | undefined>();
  const [key, setKey] = useState<ApiKeyDetailView>();
  const [error, setError] = useState<unknown>();
  const [mayCreate, setMayCreate] = useState(false);
  const [revision, setRevision] = useState(0);
  const [revoking, setRevoking] = useState(false);
  const [rotating, setRotating] = useState(false);
  const [rotated, setRotated] = useState<CreatedApiKey>();
  const reload = useCallback(() => {
    setError(undefined);
    setRevision((value) => value + 1);
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([api.get(keyId), api.list()]).then(
      ([detail, list]) => {
        if (!active) return;
        setKey(detail);
        setMayCreate(list.meta.mayCreate);
      },
      (failure: unknown) => {
        if (active) setError(failure);
      },
    );
    return () => {
      active = false;
    };
  }, [api, keyId, revision]);

  // Permission check reads anyone's permissions, so it opens for an unrestricted role only.
  const { can: mayCheck } = useCan('unrestricted');
  const lapsedCount = (key?.lapsed ?? []).reduce(
    (total, grant) => total + grant.actions.length,
    0,
  );

  const revokeKey = async () => {
    try {
      await api.revoke(keyId);
      toaster.show({ type: 'success', title: t('personal.revoked') });
      setRevoking(false);
      outlet?.reload();
      void navigate('..', { relative: 'path' });
    } catch {
      toaster.show({ type: 'error', title: t('personal.revokeFailed') });
    }
  };
  const rotateKey = async () => {
    try {
      setRotated(await api.rotate(keyId));
      setRotating(false);
      reload();
      outlet?.reload();
    } catch {
      toaster.show({ type: 'error', title: t('personal.rotateFailed') });
    }
  };
  return {
    keyId,
    key,
    error,
    mayCreate,
    reload,
    revoking,
    setRevoking,
    rotating,
    setRotating,
    rotated,
    setRotated,
    mayCheck,
    lapsedCount,
    revokeKey,
    rotateKey,
  };
}
