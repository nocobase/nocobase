import { actionAccess } from '@nocobase/authorization/core/access';
import type { Dispatch, SetStateAction } from 'react';
import { useToaster } from '@nocobase/app-client';
import { useCan } from '@nocobase/app-plugin-authorization/client';
import type { useTranslation } from '@nocobase/i18n/client';
import { useCallback, useEffect, useState } from 'react';
import { useApiKeysAdminApi, type MemberKey } from '../lib/admin-api.js';

export type { MemberKey } from '../lib/admin-api.js';

const IDLE_DAYS = 90;
const MEMBER_KEYS_PAGE = 20;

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
  /** Nothing is known about the current search and filter: they have not been read, or reading them failed. */
  unread: boolean;
  /** The search or filter applies to the shown answer or to the one being read. */
  filtered: boolean;
  clearFilters: () => void;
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
  const [readQuery, setReadQuery] = useState('');
  const [error, setError] = useState<unknown>();
  const [loading, setLoading] = useState(true);
  const [revision, setRevision] = useState(0);
  const [revoking, setRevoking] = useState<MemberKey>();
  const reload = useCallback(() => {
    // The last failure stays on the page until this read settles.
    setLoading(true);
    setRevision((value) => value + 1);
  }, []);
  // Empty while neither a search nor a filter applies.
  const query =
    search.trim() || filter !== 'all' ? `${filter}:${search.trim()}` : '';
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
            const lastPage = Math.max(
              1,
              Math.ceil(answer.total / MEMBER_KEYS_PAGE),
            );
            if (page > lastPage) {
              setPage(lastPage);
              return;
            }
            setError(undefined);
            setFound(answer);
            setReadQuery(query);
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
  }, [admin, search, filter, page, revision, query]);
  const pages = found
    ? Math.max(1, Math.ceil(found.total / MEMBER_KEYS_PAGE))
    : 1;
  const clearFilters = () => {
    setSearch('');
    setFilter('all');
    setPage(1);
  };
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
    unread: !found || (Boolean(error) && readQuery !== query),
    filtered: query !== '' || readQuery !== '',
    clearFilters,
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
