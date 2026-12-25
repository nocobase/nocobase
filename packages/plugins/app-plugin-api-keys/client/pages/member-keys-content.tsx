import { actionAccess } from '@nocobase/authorization/core/access';
import type { Dispatch, SetStateAction } from 'react';
import { useToaster } from '@nocobase/app-client';
import { useCan } from '@nocobase/app-plugin-authorization/client';
import type { useTranslation } from '@nocobase/i18n/client';
import { useCallback, useEffect, useState } from 'react';
import { useApiKeysAdminApi, type MemberKey } from '../lib/admin-api.js';

const IDLE_DAYS = 90;

type Filter = 'all' | 'sameAsMember' | 'idle';
interface MemberKeysState {
  mayManage: boolean;
  search: string;
  setSearch: Dispatch<SetStateAction<string>>;
  filter: Filter;
  setFilter: Dispatch<SetStateAction<Filter>>;
  page: number;
  setPage: Dispatch<SetStateAction<number>>;
  found:
    | {
        data: MemberKey[];
        total: number;
      }
    | undefined;
  error: unknown;
  loading: boolean;
  reload: () => void;
  revoking: MemberKey | undefined;
  setRevoking: Dispatch<SetStateAction<MemberKey | undefined>>;
  idleDays: number;
  pages: number;
  revokeKey: () => Promise<void>;
}

/** Loads member keys with filters and pagination, and revokes the selected key. */
export function useMemberKeys(
  t: ReturnType<typeof useTranslation>['t'],
): MemberKeysState {
  const admin = useApiKeysAdminApi();
  const toaster = useToaster();
  const { can: mayManage } = useCan(actionAccess('apiKeys', 'manage'));
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [page, setPage] = useState(1);
  const [found, setFound] = useState<{ data: MemberKey[]; total: number }>();
  const [error, setError] = useState<unknown>();
  const [loading, setLoading] = useState(true);
  const [revision, setRevision] = useState(0);
  const [revoking, setRevoking] = useState<MemberKey>();
  const reload = useCallback(() => {
    setError(undefined);
    setLoading(true);
    setRevision((value) => value + 1);
  }, []);
  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      setLoading(true);
      admin
        .memberKeys({
          ...(search.trim() ? { search: search.trim() } : {}),
          ...(filter === 'sameAsMember' ? { sameAsMember: true } : {}),
          ...(filter === 'idle' ? { idleDays: IDLE_DAYS } : {}),
          page,
        })
        .then(
          (answer) => {
            if (!active) return;
            setFound(answer);
            setLoading(false);
          },
          (failure: unknown) => {
            if (!active) return;
            setError(failure);
            setLoading(false);
          },
        );
    }, 150);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [admin, search, filter, page, revision]);
  const pageSize = 20;
  const pages = found ? Math.max(1, Math.ceil(found.total / pageSize)) : 1;
  const revokeKey = async () => {
    if (!revoking) return;
    try {
      await admin.revokeMemberKey(revoking.id);
      toaster.show({ type: 'success', title: t('members.revoked') });
      reload();
    } catch {
      toaster.show({ type: 'error', title: t('system.failed') });
    }
    setRevoking(undefined);
  };
  return {
    mayManage,
    search,
    setSearch,
    filter,
    setFilter,
    page,
    setPage,
    found,
    error,
    loading,
    reload,
    revoking,
    setRevoking,
    pages,
    revokeKey,
    idleDays: IDLE_DAYS,
  };
}
