import { actionAccess } from '@nocobase/authorization/core/access';
import type { Dispatch, SetStateAction } from 'react';
import { useCan } from '@nocobase/app-plugin-authorization/client';
import { useCallback, useEffect, useState } from 'react';
import { useLocation } from 'react-router';
import {
  SYSTEM_KEYS_PAGE,
  useApiKeysAdminApi,
  type SystemKey,
} from '../lib/admin-api.js';

export type { SystemKey } from '../lib/admin-api.js';

/** What the list's outlet gives a key's pages: a way to refresh the list after a change. */
export interface SystemKeysOutletContext {
  readonly reload: () => void;
}
interface SystemKeysState {
  mayManage: boolean;
  search: string;
  setSearch: Dispatch<SetStateAction<string>>;
  keys: SystemKey[] | undefined;
  /** Nothing is known about the current search: it has not been read, or reading it failed. */
  unread: boolean;
  /** The search applies to the shown answer or to the one being read. */
  filtered: boolean;
  clearFilters: () => void;
  page: number;
  setPage: Dispatch<SetStateAction<number>>;
  error: unknown;
  loading: boolean;
  reload: () => void;
  pages: number;
  shown: SystemKey[];
  moreOpen: boolean;
  setMoreOpen: Dispatch<SetStateAction<boolean>>;
}

/** Loads system keys with search, pagination and the current settings grant. */
export function useSystemKeys(): SystemKeysState {
  const admin = useApiKeysAdminApi();
  const location = useLocation();
  const { can: mayManage } = useCan(actionAccess('apiKeys', 'manage'));
  const [search, setSearch] = useState('');
  const [keys, setKeys] = useState<SystemKey[]>();
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [readSearch, setReadSearch] = useState('');
  const [error, setError] = useState<unknown>();
  const [loading, setLoading] = useState(true);
  const [revision, setRevision] = useState(0);
  const [moreOpen, setMoreOpen] = useState(false);
  const reload = useCallback(() => {
    // The last failure stays on the page until this read settles.
    setLoading(true);
    setRevision((value) => value + 1);
  }, []);
  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      setLoading(true);
      admin
        .systemKeys({
          page,
          ...(search.trim() ? { search: search.trim() } : {}),
        })
        .then(
          (found) => {
            if (!active) return;
            const lastPage = Math.max(
              1,
              Math.ceil(found.total / SYSTEM_KEYS_PAGE),
            );
            if (page > lastPage) {
              setPage(lastPage);
              return;
            }
            setError(undefined);
            setKeys(found.data);
            setTotal(found.total);
            setReadSearch(search.trim());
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
  }, [admin, search, page, revision, location.pathname]);
  const pages = Math.max(1, Math.ceil(total / SYSTEM_KEYS_PAGE));
  const shown = keys ?? [];
  const sought = search.trim();
  const unread = !keys || (Boolean(error) && readSearch !== sought);
  const clearFilters = () => {
    setSearch('');
    setPage(1);
  };

  return {
    mayManage,
    search,
    setSearch,
    keys,
    unread,
    filtered: sought !== '' || readSearch !== '',
    clearFilters,
    page,
    setPage,
    error,
    loading,
    reload,
    pages,
    shown,
    moreOpen,
    setMoreOpen,
  };
}
