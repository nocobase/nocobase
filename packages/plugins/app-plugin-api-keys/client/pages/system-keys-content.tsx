import type { Dispatch, SetStateAction } from 'react';
import { useCan } from '@nocobase/app-plugin-authorization/client';
import { useCallback, useEffect, useState } from 'react';
import { useLocation } from 'react-router';
import {
  SYSTEM_KEYS_PAGE,
  useApiKeysAdminApi,
  type SystemKey,
} from '../lib/admin-api.js';

const API_KEYS = { type: 'settings', id: 'apiKeys' } as const;

/** What the list's outlet gives a key's pages: a way to refresh the list after a change. */
export interface SystemKeysOutletContext {
  readonly reload: () => void;
}
interface SystemKeysState {
  mayManage: boolean;
  search: string;
  setSearch: Dispatch<SetStateAction<string>>;
  keys: SystemKey[] | undefined;
  page: number;
  setPage: Dispatch<SetStateAction<number>>;
  error: unknown;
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
  const { can: mayManage } = useCan({ resource: API_KEYS, action: 'manage' });
  const [search, setSearch] = useState('');
  const [keys, setKeys] = useState<SystemKey[]>();
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [error, setError] = useState<unknown>();
  const [revision, setRevision] = useState(0);
  const [moreOpen, setMoreOpen] = useState(false);
  const reload = useCallback(() => {
    setError(undefined);
    setRevision((value) => value + 1);
  }, []);
  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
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
          },
          (failure: unknown) => {
            if (active) setError(failure);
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

  return {
    mayManage,
    search,
    setSearch,
    keys,
    page,
    setPage,
    error,
    reload,
    pages,
    shown,
    moreOpen,
    setMoreOpen,
  };
}
