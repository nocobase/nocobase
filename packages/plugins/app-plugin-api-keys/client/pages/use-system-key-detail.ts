import type { Dispatch, SetStateAction } from 'react';
import { useToaster } from '@nocobase/app-client';
import { useCan } from '@nocobase/app-plugin-authorization/client';
import { useTranslation } from '@nocobase/i18n/client';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useOutletContext, useParams } from 'react-router';
import type {
  CreatedApiKey,
  GrantablePermissions,
} from '../../shared/scopes.js';
import type { SystemKeysOutletContext } from './system-keys.js';
import { useApiKeysAdminApi, type SystemKey } from '../lib/admin-api.js';
import { useApiKeysApi } from '../lib/api.js';

const API_KEYS = { type: 'settings', id: 'apiKeys' } as const;
interface SystemKeyDetailState {
  identityId: string;
  key: SystemKey | undefined;
  error: unknown;
  managed: SystemKey['managedBy'];
  mayManage: boolean;
  mayCheck: boolean;
  tab: 'activity' | 'permissions';
  setTab: Dispatch<SetStateAction<'activity' | 'permissions'>>;
  revision: number;
  editing: boolean;
  setEditing: Dispatch<SetStateAction<boolean>>;
  rotating: boolean;
  setRotating: Dispatch<SetStateAction<boolean>>;
  rotated: CreatedApiKey | undefined;
  setRotated: Dispatch<SetStateAction<CreatedApiKey | undefined>>;
  disabling: boolean;
  setDisabling: Dispatch<SetStateAction<boolean>>;
  deleting: boolean;
  setDeleting: Dispatch<SetStateAction<boolean>>;
  grantable: GrantablePermissions | undefined;
  reload: () => void;
  enableKey: () => Promise<void>;
  rotateKey: () => Promise<void>;
  disableKey: () => Promise<void>;
  deleteKey: () => Promise<void>;
}

/** Loads the selected system key and coordinates its lifecycle actions. */
export function useSystemKeyDetail(
  t: ReturnType<typeof useTranslation>['t'],
): SystemKeyDetailState {
  const { identityId = '' } = useParams();
  const admin = useApiKeysAdminApi();
  const api = useApiKeysApi();
  const toaster = useToaster();
  const navigate = useNavigate();
  const outlet = useOutletContext<SystemKeysOutletContext | undefined>();
  const { can: mayManage } = useCan({ resource: API_KEYS, action: 'manage' });
  // Permission check reads anyone's permissions, so it opens for an unrestricted role only.
  const { can: mayCheck } = useCan('unrestricted');
  const [key, setKey] = useState<SystemKey>();
  const [error, setError] = useState<unknown>();
  const [revision, setRevision] = useState(0);
  const [tab, setTab] = useState<'permissions' | 'activity'>('permissions');
  const [editing, setEditing] = useState(false);
  const [rotating, setRotating] = useState(false);
  const [rotated, setRotated] = useState<CreatedApiKey>();
  const [disabling, setDisabling] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [grantable, setGrantable] = useState<GrantablePermissions>();
  const reload = useCallback(() => {
    setError(undefined);
    setRevision((value) => value + 1);
    outlet?.reload();
  }, [outlet]);
  useEffect(() => {
    let active = true;
    admin.systemKey(identityId).then(
      (found) => {
        if (active) setKey(found);
      },
      (failure: unknown) => {
        if (active) setError(failure);
      },
    );
    return () => {
      active = false;
    };
  }, [admin, identityId, revision]);
  useEffect(() => {
    if (!mayManage) return;
    let active = true;
    api.grantable().then(
      (found) => {
        if (active) setGrantable(found);
      },
      () => undefined,
    );
    return () => {
      active = false;
    };
  }, [api, mayManage]);
  const managed = key?.managedBy ?? null;
  const act = async (run: () => Promise<unknown>, done: string) => {
    try {
      await run();
      toaster.show({ type: 'success', title: done });
      reload();
    } catch {
      toaster.show({ type: 'error', title: t('system.failed') });
    }
  };

  const rotateKey = async () => {
    try {
      setRotated(await admin.rotate(identityId));
      setRotating(false);
      reload();
    } catch {
      toaster.show({ type: 'error', title: t('personal.rotateFailed') });
    }
  };
  const disableKey = async () => {
    await act(() => admin.setEnabled(identityId, false), t('system.disabled'));
    setDisabling(false);
  };
  const deleteKey = async () => {
    try {
      await admin.remove(identityId);
      toaster.show({ type: 'success', title: t('system.deleted') });
      setDeleting(false);
      outlet?.reload();
      void navigate('..', { relative: 'path' });
    } catch {
      toaster.show({ type: 'error', title: t('system.failed') });
    }
  };
  const enableKey = () =>
    act(() => admin.setEnabled(identityId, true), t('system.enabled'));
  return {
    identityId,
    key,
    error,
    managed,
    mayManage,
    mayCheck,
    tab,
    setTab,
    revision,
    editing,
    setEditing,
    rotating,
    setRotating,
    rotated,
    setRotated,
    disabling,
    setDisabling,
    deleting,
    setDeleting,
    grantable,
    reload,
    enableKey,
    rotateKey,
    disableKey,
    deleteKey,
  };
}
