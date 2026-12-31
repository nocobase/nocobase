import type { Dispatch, SetStateAction } from 'react';
import { useSettingsData, useRolePermission } from './hooks.js';
import type { useTranslation } from '@nocobase/i18n/client';
import type { PermissionSet, LocalizedText } from '../authorization-client.js';
import { resolveListState, useToaster } from '@nocobase/app-client';
import { useCallback, useState } from 'react';
import {
  matchPath,
  useLocation,
  useNavigate,
  useResolvedPath,
} from 'react-router';
import { announceDataChange } from '../hooks/use-data-changes.js';
import { type RoleAction } from './role-dialog.js';
import type { RolesOutletContext } from './role-form.js';

interface RolesState {
  roles: PermissionSet[];
  rows: PermissionSet[];
  current: PermissionSet | undefined;
  context: RolesOutletContext;
  selected: string | undefined;
  atList: boolean;
  first: PermissionSet | undefined;
  base: string;
  canCreate: boolean;
  canUpdate: boolean;
  canDelete: boolean;
  editorLocked: boolean;
  action: RoleAction | undefined;
  setAction: Dispatch<SetStateAction<RoleAction | undefined>>;
  saved: (result: PermissionSet | null) => Promise<void>;
  listState: ReturnType<typeof resolveListState>;
  request: Pick<
    ReturnType<typeof useSettingsData<{ data: readonly PermissionSet[] }>>,
    'loading' | 'reload'
  >;
  search: string;
  setSearch: Dispatch<SetStateAction<string>>;
  text: (value: LocalizedText) => string;
  navigate: ReturnType<typeof useNavigate>;
}

/** Loads, sorts and filters the role list and refreshes the selected role after changes. */
export function useRoles(
  t: ReturnType<typeof useTranslation>['t'],
  language: string,
): RolesState {
  const location = useLocation();
  const navigate = useNavigate();
  const toaster = useToaster();
  const base = useResolvedPath('.').pathname.replace(/\/$/, '');
  // Kept out of the URL: changing the URL would ask to discard the editor's unsaved changes.
  const [search, setSearch] = useState('');
  const request = useSettingsData<{ data: readonly PermissionSet[] }>(
    'authorization/permissionSets',
    true,
  );
  const canCreate = useRolePermission('create');
  const text = (value: LocalizedText): string =>
    typeof value === 'string'
      ? value
      : t(value.key, {
          ns: value.ns,
          defaultValue: value.defaultValue ?? value.key,
        });
  const roles = [...(request.data?.data ?? [])].sort(
    (a, b) =>
      Number(Boolean(b.unrestricted)) - Number(Boolean(a.unrestricted)) ||
      text(a.title ?? a.key).localeCompare(text(b.title ?? b.key), language),
  );
  const query = search.trim().toLocaleLowerCase();
  const rows = roles.filter(
    (role) =>
      !query ||
      text(role.title ?? role.key)
        .toLocaleLowerCase()
        .includes(query) ||
      role.key.toLocaleLowerCase().includes(query),
  );
  const listState = resolveListState(
    {
      data: request.data,
      error: request.error,
      isPending: request.loading && !request.data,
    },
    rows.length,
    Boolean(query),
  );
  const selected =
    matchPath(`${base}/:key/edit`, location.pathname)?.params.key ?? undefined;
  const first = roles[0];
  const canUpdate = useRolePermission('edit');
  const canDelete = useRolePermission('delete');
  const [action, setAction] = useState<RoleAction>();
  // The visit that is being left for a role just created.
  const [leaving, setLeaving] = useState<string>();
  // It is over once the address changes: going back to the list later is a visit of its own.
  if (leaving !== undefined && leaving !== location.key) setLeaving(undefined);
  // Only the bare list opens the first role; any other child route keeps its own content. An open dialog holds it back,
  // since moving on would ask to discard what is typed, and so does a new role that is about to open instead.
  const atList =
    !action &&
    leaving !== location.key &&
    Boolean(matchPath(base || '/', location.pathname));
  const [editorLocked, setEditorLocked] = useState(false);
  // The New role address opens the same dialog as the list's New role button, over the list.
  const openCreate = useCallback(() => {
    setAction((current) =>
      current?.kind === 'create' ? current : { kind: 'create' },
    );
  }, [setAction]);
  const context: RolesOutletContext = {
    reload: request.reload,
    base,
    setEditorLocked,
    openCreate,
  };
  // The dialog waits until the New role address has moved on to the list: a phone gives an open dialog a history entry
  // at the current address, and going back to that address would open the dialog again.
  const atCreate = Boolean(matchPath(`${base}/create`, location.pathname));
  const current = roles.find((role) => role.key === selected);
  async function saved(result: PermissionSet | null) {
    setAction(undefined);
    request.reload();
    // Every role operation confirms itself, as saving a role's permissions does.
    if (action) {
      const name = text(
        result?.title ??
          (action.kind === 'create'
            ? ''
            : (action.role.title ?? action.role.key)),
      );
      toaster.show({
        type: 'success',
        title: t(
          {
            create: 'settings.roleCreated',
            edit: 'settings.roleRenamed',
            copy: 'settings.roleDuplicated',
            delete: 'settings.roleDeleted',
          }[action.kind],
          { name },
        ),
      });
    }
    if (action?.kind === 'edit' && result) {
      const path = `authorization/permissionSets/${encodeURIComponent(result.key)}`;
      announceDataChange({
        scopes: [path],
        results: { [path]: { data: result } },
      });
    } else if (result) {
      setSearch('');
      setLeaving(location.key);
      await navigate(`${base}/${encodeURIComponent(result.key)}/edit`);
    } else if (action?.kind === 'delete' && selected === action.role.key) {
      request.replaceData({
        data: roles.filter((role) => role.key !== selected),
      });
      await navigate(base, { replace: true });
    }
  }

  return {
    roles,
    rows,
    current,
    context,
    selected,
    atList,
    first,
    base,
    canCreate,
    canUpdate,
    canDelete,
    editorLocked,
    action: atCreate ? undefined : action,
    setAction,
    saved,
    listState,
    request,
    search,
    setSearch,
    text,
    navigate,
  };
}
