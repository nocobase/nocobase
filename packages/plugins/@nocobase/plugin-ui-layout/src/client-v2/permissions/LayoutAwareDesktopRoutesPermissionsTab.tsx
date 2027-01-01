/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { Table } from '@nocobase/client-v2';
import { useFlowContext } from '@nocobase/flow-engine';
import { useMemoizedFn, useRequest } from 'ahooks';
import { Checkbox, Input, Space, Typography, theme } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { uniq } from 'lodash';
import React, { useEffect, useMemo, useState } from 'react';
import { DEFAULT_ADMIN_UI_LAYOUT } from '../../constants';
import { useT } from '../locale';
import {
  createDesktopRouteLayoutPermissionFilter,
  getLayoutScopedPermissionChanges,
} from './layoutAwareDesktopRoutesPermissions';

const DEFAULT_MOBILE_UI_LAYOUT_UID = 'mobile-layout-model';

interface Role {
  name: string;
  title: string;
  allowNewMenu?: boolean;
}

interface PermissionTabProps {
  activeKey: string;
  activeRole: Role | null;
  onRoleChange: (role: Role | null) => void;
}

interface RoutePermissionTabProps extends PermissionTabProps {
  layoutUid: string;
  tabKey: string;
  title: string;
}

interface DesktopRoutePayload {
  data?: DesktopRouteRecord[];
}

interface DesktopRouteRecord {
  id: number;
  title?: string;
  type?: string;
  hidden?: boolean;
  parentId?: number;
  options?: DesktopRouteOptions;
  children?: DesktopRouteRecord[];
}

interface DesktopRouteOptions {
  path?: unknown;
}

interface RoutePermissionRecord {
  id: number;
  readOnly: boolean;
  type?: string;
  title?: string;
  hidden?: boolean;
  routePath?: string;
  parentId?: number;
  children?: RoutePermissionRecord[];
}

interface ResourceResponse {
  data?: unknown;
}

interface RouteTargetsResource {
  listRolePermissionTargets: (params: { layout: string }) => Promise<ResourceResponse>;
}

interface ListResource {
  list: (params?: Record<string, unknown>) => Promise<ResourceResponse>;
}

interface RoleDesktopRoutesResource extends ListResource {
  add: (params: { values: number[] }) => Promise<unknown>;
  remove: (params: { values: number[] }) => Promise<unknown>;
}

function toDesktopRoutePayload(responseData: unknown): DesktopRoutePayload {
  if (!responseData || typeof responseData !== 'object') {
    return {};
  }
  const payload = responseData as DesktopRoutePayload;
  return {
    data: Array.isArray(payload.data) ? payload.data : [],
  };
}

function toRouteItems(
  items: DesktopRouteRecord[] | undefined,
  parentId?: number,
  parentReadOnly = false,
  editableLegacyPages = false,
): RoutePermissionRecord[] {
  if (!Array.isArray(items)) {
    return [];
  }
  const visible = items.filter((item) => !item.hidden);
  return visible.map((item) => {
    const readOnly = parentReadOnly || (!editableLegacyPages && item.type === 'page');
    const children = toRouteItems(item.children, item.id, readOnly, editableLegacyPages);
    return {
      id: item.id,
      readOnly,
      type: item.type,
      title: item.title,
      hidden: item.hidden,
      routePath: toRoutePath(item.options),
      parentId,
      children: children.length ? children : undefined,
    };
  });
}

function toRoutePath(options: DesktopRouteOptions | undefined) {
  const path = options?.path;
  return typeof path === 'string' && path.trim() ? path.trim() : undefined;
}

function flattenItems(items: RoutePermissionRecord[]): RoutePermissionRecord[] {
  return items.flatMap((item) => [item, ...flattenItems(item.children ?? [])]);
}

function getEditableRouteIds(items: RoutePermissionRecord[] | undefined): number[] {
  return flattenItems(items ?? [])
    .filter((item) => !item.readOnly)
    .map((item) => item.id);
}

function removeHiddenRouteItems(items: RoutePermissionRecord[], includeLegacyPages = false): RoutePermissionRecord[] {
  return items.reduce<RoutePermissionRecord[]>((visibleItems, item) => {
    if (item.hidden) {
      return visibleItems;
    }

    const children = removeHiddenRouteItems(item.children ?? [], includeLegacyPages);
    if (!includeLegacyPages && item.type === 'page' && !children.length) {
      return visibleItems;
    }
    visibleItems.push({
      ...item,
      children: children.length ? children : undefined,
    });
    return visibleItems;
  }, []);
}

function getRouteIdsWithAllDescendants(items: RoutePermissionRecord[], itemById: Map<number, RoutePermissionRecord>) {
  return items.flatMap((item) => {
    const sourceItem = itemById.get(item.id) ?? item;
    return getEditableRouteIds([sourceItem]);
  });
}

function translateTitle(title: unknown, t: (key: string, options?: Record<string, unknown>) => string) {
  if (typeof title !== 'string') {
    return t('Unnamed');
  }
  return t(title) || t('Unnamed');
}

function filterRouteItems(
  items: RoutePermissionRecord[],
  keyword: string,
  t: (key: string, options?: Record<string, unknown>) => string,
): RoutePermissionRecord[] {
  const normalizedKeyword = keyword.trim().toLowerCase();

  if (!normalizedKeyword) {
    return items;
  }

  return items.reduce<RoutePermissionRecord[]>((filteredItems, item) => {
    const children = filterRouteItems(item.children ?? [], normalizedKeyword, t);
    const title = translateTitle(item.title, t).toLowerCase();
    const routePath = item.routePath?.toLowerCase() ?? '';

    if (title.includes(normalizedKeyword) || routePath.includes(normalizedKeyword) || children.length) {
      filteredItems.push({
        ...item,
        children: children.length ? children : undefined,
      });
    }

    return filteredItems;
  }, []);
}

function RoutePermissionsTab(props: RoutePermissionTabProps) {
  const ctx = useFlowContext();
  const t = useT();
  const { token } = theme.useToken();
  const role = props.activeRole;
  const active = props.activeKey === props.tabKey;
  const layoutFilter = useMemo(() => createDesktopRouteLayoutPermissionFilter(props.layoutUid), [props.layoutUid]);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [routeKeyword, setRouteKeyword] = useState('');
  const desktopRoutesResource = useMemo(
    () => ctx.api.resource('desktopRoutes') as unknown as RouteTargetsResource,
    [ctx.api],
  );
  const roleDesktopRoutesResource = useMemo(
    () =>
      role ? (ctx.api.resource('roles.desktopRoutes', role.name) as unknown as RoleDesktopRoutesResource) : undefined,
    [ctx.api, role],
  );

  const routeService = useRequest(
    async () => {
      const response = await desktopRoutesResource.listRolePermissionTargets({ layout: props.layoutUid });
      return toDesktopRoutePayload(response?.data).data ?? [];
    },
    {
      ready: active,
      refreshDeps: [active, props.layoutUid],
    },
  );
  const routeItems = useMemo(
    () => toRouteItems(routeService.data, undefined, false, props.layoutUid === DEFAULT_ADMIN_UI_LAYOUT.uid),
    [routeService.data, props.layoutUid],
  );
  const flatItems = useMemo(() => flattenItems(routeItems), [routeItems]);
  const allIds = useMemo(() => getEditableRouteIds(routeItems), [routeItems]);
  const displayRouteItems = useMemo(
    () => removeHiddenRouteItems(routeItems, props.layoutUid === DEFAULT_ADMIN_UI_LAYOUT.uid),
    [routeItems, props.layoutUid],
  );
  const visibleRouteItems = useMemo(
    () => filterRouteItems(displayRouteItems, routeKeyword, t),
    [displayRouteItems, routeKeyword, t],
  );
  const itemById = useMemo(() => new Map(flatItems.map((item) => [item.id, item])), [flatItems]);
  const selectedIdSet = useMemo(() => new Set(selectedIds), [selectedIds]);
  const { headerIds, wouldGrantOutsideSearch } = useMemo(() => {
    const ids = getEditableRouteIds(visibleRouteItems);
    if (!routeKeyword.trim()) {
      return { headerIds: ids, wouldGrantOutsideSearch: false };
    }

    const matches = new Set(ids);
    const requiredParents = new Set<number>();
    let wouldGrantOutsideSearch = false;
    for (const id of selectedIdSet) {
      if (matches.has(id)) {
        continue;
      }
      let firstMissingParent: number | undefined;
      let parentId = itemById.get(id)?.parentId;
      while (parentId !== undefined) {
        if (selectedIdSet.has(parentId)) {
          // Clearing the results must preserve the path to grants outside the search.
          requiredParents.add(parentId);
        } else {
          firstMissingParent ??= parentId;
        }
        parentId = itemById.get(parentId)?.parentId;
      }
      // New routes can be assigned without their parents. The filtered tree includes all
      // ancestors of each match, so adding the nearest missing parent would unlock this route.
      if (firstMissingParent !== undefined && matches.has(firstMissingParent)) {
        wouldGrantOutsideSearch = true;
      }
    }
    return { headerIds: ids.filter((id) => !requiredParents.has(id)), wouldGrantOutsideSearch };
  }, [visibleRouteItems, routeKeyword, selectedIdSet, itemById]);
  const headerSelectedCount = headerIds.filter((id) => selectedIdSet.has(id)).length;
  const emptyText = routeService.error
    ? t('Failed to load routes')
    : routeKeyword.trim()
      ? t('No matching routes')
      : t('No routes');

  const roleScopedRouteService = useRequest(
    async () => {
      if (!roleDesktopRoutesResource) {
        return [];
      }
      const response = await roleDesktopRoutesResource.list({
        paginate: false,
        filter: layoutFilter,
      });
      return (toDesktopRoutePayload(response?.data).data ?? []).map((item) => item.id);
    },
    {
      ready: active && !!roleDesktopRoutesResource,
      refreshDeps: [active, role?.name, layoutFilter],
      onSuccess(data) {
        setSelectedIds(data);
      },
    },
  );

  useEffect(() => {
    setSelectedIds([]);
    setRouteKeyword('');
  }, [props.layoutUid, role?.name]);

  const applyPermissionChanges = useMemoizedFn(async (nextSelectedIds: number[]) => {
    if (!roleDesktopRoutesResource) {
      return;
    }
    const nextIds = new Set(nextSelectedIds);
    for (const item of flatItems) {
      if (!item.readOnly || !selectedIds.includes(item.id)) {
        continue;
      }
      let parent = item.parentId === undefined ? undefined : itemById.get(item.parentId);
      while (parent) {
        if (selectedIds.includes(parent.id)) {
          nextIds.add(parent.id);
        }
        parent = parent.parentId === undefined ? undefined : itemById.get(parent.parentId);
      }
    }
    const changes = getLayoutScopedPermissionChanges({
      currentLayoutRouteIds: allIds,
      nextSelectedIds: [...nextIds],
      selectedIds,
    });
    try {
      if (changes.remove.length) {
        await roleDesktopRoutesResource.remove({
          values: changes.remove,
        });
      }
      if (changes.add.length) {
        await roleDesktopRoutesResource.add({
          values: changes.add,
        });
      }
      await roleScopedRouteService.refreshAsync();
      ctx.message.success(t('Saved successfully'));
    } catch {
      await roleScopedRouteService.refreshAsync().catch(() => undefined);
    }
  });

  const updateRoleDefaults = useMemoizedFn(async (values: Pick<Role, 'allowNewMenu'>) => {
    if (!role) {
      return;
    }
    try {
      await ctx.api.resource('roles').update({
        filterByTk: role.name,
        values,
      });
    } catch {
      return;
    }
    props.onRoleChange({ ...role, ...values });
    ctx.message.success(t('Saved successfully'));
  });

  const setAll = useMemoizedFn(async () => {
    const clear = headerSelectedCount === headerIds.length;
    if (!clear && wouldGrantOutsideSearch) {
      ctx.message.warning(
        t(
          'Selecting all would grant access to routes outside the search results. Clear the search to review them first.',
        ),
      );
      return;
    }
    const targets = new Set(
      routeKeyword.trim() ? headerIds : getRouteIdsWithAllDescendants(visibleRouteItems, itemById),
    );
    const nextIds = clear ? selectedIds.filter((id) => !targets.has(id)) : uniq([...selectedIds, ...targets]);
    await applyPermissionChanges(nextIds);
  });

  const toggleItem = useMemoizedFn(async (item: RoutePermissionRecord) => {
    if (item.readOnly) {
      return;
    }
    const checked = selectedIds.includes(item.id);
    const sourceItem = itemById.get(item.id) ?? item;
    const descendantIds = getEditableRouteIds(sourceItem.children);
    let nextIds = checked
      ? selectedIds.filter((id) => id !== item.id && !descendantIds.includes(id))
      : uniq([...selectedIds, item.id, ...descendantIds]);

    let parent = item.parentId === undefined ? undefined : itemById.get(item.parentId);
    while (parent) {
      if (parent.readOnly) {
        break;
      }
      if (checked) {
        if (parent.children?.some((child) => nextIds.includes(child.id))) {
          break;
        }
        nextIds = nextIds.filter((id) => id !== parent.id);
      } else if (!nextIds.includes(parent.id)) {
        nextIds.push(parent.id);
      }
      parent = parent.parentId === undefined ? undefined : itemById.get(parent.parentId);
    }

    await applyPermissionChanges(nextIds);
  });

  const routeColumns = useMemo<ColumnsType<RoutePermissionRecord>>(
    () => [
      {
        dataIndex: 'title',
        title: t('Route name'),
        render: (value) => translateTitle(value, t),
      },
      {
        dataIndex: 'accessible',
        title: (
          <Checkbox
            checked={!!headerIds.length && headerSelectedCount === headerIds.length}
            indeterminate={headerSelectedCount > 0 && headerSelectedCount < headerIds.length}
            disabled={
              !headerIds.length ||
              routeService.loading ||
              roleScopedRouteService.loading ||
              !!routeService.error ||
              !!roleScopedRouteService.error
            }
            onChange={setAll}
          >
            {t('Allow access')}
          </Checkbox>
        ),
        render: (_, item) => {
          const routeTitle = translateTitle(item.title, t);
          return (
            <Checkbox
              aria-label={t('Allow access to {{route}}', { route: routeTitle })}
              disabled={
                item.readOnly ||
                routeService.loading ||
                roleScopedRouteService.loading ||
                !!routeService.error ||
                !!roleScopedRouteService.error
              }
              checked={selectedIds.includes(item.id)}
              onChange={() => toggleItem(item)}
            />
          );
        },
      },
    ],
    [
      selectedIds,
      setAll,
      t,
      toggleItem,
      headerIds.length,
      headerSelectedCount,
      routeService.loading,
      routeService.error,
      roleScopedRouteService.loading,
      roleScopedRouteService.error,
    ],
  );

  if (!role) {
    return <Typography.Text type="secondary">{t('Select a role to configure permissions')}</Typography.Text>;
  }

  return (
    <Space direction="vertical" size={token.marginSM} style={{ width: '100%' }}>
      <Typography.Text strong>{t(props.title)}</Typography.Text>
      <Checkbox
        checked={!!role.allowNewMenu}
        onChange={(event) => {
          updateRoleDefaults({ allowNewMenu: event.target.checked });
        }}
      >
        {t('New routes are allowed to be accessed by default')}
      </Checkbox>
      <Input.Search
        allowClear
        aria-label={t('Search routes')}
        placeholder={t('Search routes')}
        value={routeKeyword}
        onChange={(event) => setRouteKeyword(event.target.value)}
      />
      <Table<RoutePermissionRecord>
        rowKey="id"
        loading={routeService.loading || roleScopedRouteService.loading}
        pagination={false}
        expandable={{
          defaultExpandAllRows: false,
          expandedRowKeys: routeKeyword.trim() ? flattenItems(visibleRouteItems).map((item) => item.id) : undefined,
        }}
        columns={routeColumns}
        dataSource={visibleRouteItems}
        locale={{ emptyText }}
      />
    </Space>
  );
}

export function MobileRoutesPermissionsTab(props: PermissionTabProps) {
  return (
    <RoutePermissionsTab
      {...props}
      layoutUid={DEFAULT_MOBILE_UI_LAYOUT_UID}
      tabKey="mobile-routes"
      title="Mobile routes"
    />
  );
}

export default function LayoutAwareDesktopRoutesPermissionsTab(props: PermissionTabProps) {
  return (
    <RoutePermissionsTab {...props} layoutUid={DEFAULT_ADMIN_UI_LAYOUT.uid} tabKey="menu" title="Desktop routes" />
  );
}
