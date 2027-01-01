/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { createForm, onFormValuesChange } from '@formily/core';
import { uid } from '@formily/shared';
import {
  css,
  SchemaComponent,
  useAllAccessDesktopRoutes,
  useAPIClient,
  useCompile,
  useRequest,
} from '@nocobase/client';
import { useLatest, useMemoizedFn, useUnmountedRef } from 'ahooks';
import { Checkbox, message, Table, TableProps } from 'antd';
import { uniq } from 'lodash';
import React, { createContext, FC, useContext, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { RolesManagerContext } from '../RolesManagerProvider';

interface MenuItem {
  title: string;
  hidden?: boolean;
  id: number;
  children?: MenuItem[] | null;
  parent?: MenuItem;
}

const toItems = (items: MenuItem[] | null | undefined, parent?: MenuItem): MenuItem[] => {
  if (!Array.isArray(items)) {
    return [];
  }

  const visible = items.filter((item) => !item.hidden);
  return visible.map((item) => {
    const children = toItems(item.children, { ...item, parent });
    const hideChildren = children.length === 0;

    return {
      title: item.title,
      id: item.id,
      children: hideChildren ? null : children,
      hideChildren,
      firstTabId: children[0]?.id,
      parent,
    };
  });
};

const getAllChildrenId = (items: MenuItem[] | null | undefined): number[] => {
  if (!Array.isArray(items)) {
    return [];
  }
  const IDList: number[] = [];
  for (const item of items) {
    IDList.push(item.id);
    IDList.push(...getAllChildrenId(item.children));
  }
  return IDList;
};

const style = css`
  .ant-table-cell {
    > .ant-space-horizontal {
      .ant-space-item-split:has(+ .ant-space-item:empty) {
        display: none;
      }
    }
  }
`;

const translateTitle = (menus: any[], t, compile) => {
  return menus.map((menu) => {
    const title =
      (menu.title?.match(/^\s*\{\{\s*.+?\s*\}\}\s*$/) ? compile(menu.title) : t(menu.title)) || t('Unnamed');
    if (menu.children) {
      return {
        ...menu,
        title,
        children: translateTitle(menu.children, t, compile),
      };
    }
    return {
      ...menu,
      title,
    };
  });
};

const DesktopRoutesContext = createContext<{ routeList: MenuItem[]; unavailable: boolean }>({
  routeList: [],
  unavailable: true,
});

const useDesktopRoutes = () => {
  return useContext(DesktopRoutesContext);
};

const DEFAULT_ADMIN_UI_LAYOUT_UID = 'admin-layout-model';

const DesktopRoutesProvider: FC<{
  refreshRef?: any;
}> = ({ children, refreshRef }) => {
  const api = useAPIClient();
  const resource = useMemo(() => api.resource('desktopRoutes'), [api]);
  const {
    data,
    run: refresh,
    loading,
    error,
  } = useRequest<{ data: MenuItem[] }>(
    () => resource.listRolePermissionTargets({ layout: DEFAULT_ADMIN_UI_LAYOUT_UID }).then((res) => res.data),
    { manual: true },
  );

  if (refreshRef) {
    refreshRef.current = refresh;
  }

  const routeList = useMemo(() => data?.data || [], [data]);

  const value = useMemo(() => ({ routeList, unavailable: loading || !!error }), [routeList, loading, error]);

  return <DesktopRoutesContext.Provider value={value}>{children}</DesktopRoutesContext.Provider>;
};

export const DesktopAllRoutesProvider: React.FC<{ active: boolean }> = ({ children, active }) => {
  const refreshRef = React.useRef(() => {});

  useEffect(() => {
    if (active) {
      refreshRef.current?.();
    }
  }, [active]);

  return <DesktopRoutesProvider refreshRef={refreshRef}>{children}</DesktopRoutesProvider>;
};

export const MenuPermissions: React.FC<{
  active: boolean;
}> = ({ active }) => {
  const { routeList, unavailable } = useDesktopRoutes();
  const items = toItems(routeList);
  const { role, setRole } = useContext(RolesManagerContext);
  const api = useAPIClient();
  const { t } = useTranslation();
  const allIDList = getAllChildrenId(items);
  const [IDList, setIDList] = useState<number[]>([]);
  const { loading, error, refresh } = useRequest(
    {
      resource: 'roles.desktopRoutes',
      resourceOf: role.name,
      action: 'list',
      params: {
        paginate: false,
        filter: {
          hidden: { $ne: true },
          'uiLayouts.uid': DEFAULT_ADMIN_UI_LAYOUT_UID,
        },
      },
    },
    {
      ready: !!role && active,
      refreshDeps: [role?.name],
      onSuccess(data) {
        setIDList(data?.data?.map((item) => item['id']) || []);
      },
    },
  );
  const resource = api.resource('roles.desktopRoutes', role.name);
  const selected = new Set(IDList);
  const allChecked = allIDList.length > 0 && allIDList.every((id) => selected.has(id));
  const disabled = unavailable || loading || !!error || !allIDList.length;
  const { refresh: refreshDesktopRoutes } = useAllAccessDesktopRoutes();
  const currentRole = useLatest(role);
  const unmounted = useUnmountedRef();
  const rowEdits = React.useRef(new Map<string, { pending: number; failed: boolean }>()).current;

  const handleChange = async (checked: boolean, menuItem: MenuItem) => {
    let nextIds: number[];
    let values: number[];
    if (checked) {
      let newIDList = IDList.filter((id) => id !== menuItem.id);
      const shouldRemove = [menuItem.id];

      let parent = menuItem.parent;
      while (parent) {
        if (parent.children?.some((item) => newIDList.includes(item.id))) {
          break;
        }
        newIDList = newIDList.filter((id) => id !== parent.id);
        shouldRemove.push(parent.id);
        parent = parent.parent;
      }

      if (menuItem.children) {
        newIDList = newIDList.filter((id) => !getAllChildrenId(menuItem.children).includes(id));
        shouldRemove.push(...getAllChildrenId(menuItem.children));
      }

      nextIds = newIDList;
      values = shouldRemove;
    } else {
      const newIDList = [...IDList, menuItem.id];
      const shouldAdd = [menuItem.id];

      let parent = menuItem.parent;
      while (parent) {
        if (!newIDList.includes(parent.id)) {
          newIDList.push(parent.id);
          shouldAdd.push(parent.id);
        }
        parent = parent.parent;
      }

      if (menuItem.children) {
        const childrenIDList = getAllChildrenId(menuItem.children);
        newIDList.push(...childrenIDList);
        shouldAdd.push(...childrenIDList);
      }

      nextIds = uniq(newIDList);
      values = uniq(shouldAdd).filter((id) => !IDList.includes(id));
    }

    const edits = rowEdits.get(role.name) ?? { pending: 0, failed: false };
    rowEdits.set(role.name, edits);
    edits.pending++;
    setIDList(nextIds);
    try {
      if (checked) {
        await resource.remove({ values });
      } else {
        await resource.add({ values });
      }
    } catch {
      edits.failed = true;
      if (!unmounted.current && currentRole.current?.name === role.name) {
        setIDList((current) => (current === nextIds ? IDList : current));
      }
      return;
    } finally {
      // An earlier failure must not reload a snapshot that predates a later write.
      edits.pending--;
      if (edits.pending === 0) {
        rowEdits.delete(role.name);
        if (edits.failed && !unmounted.current && currentRole.current?.name === role.name) {
          refresh();
        }
      }
    }
    refreshDesktopRoutes();
    message.success(t('Saved successfully'));
  };

  const update = useMemoizedFn(async (name: string, allowNewMenu: boolean) => {
    await api.resource('roles').update({
      filterByTk: name,
      values: { allowNewMenu },
    });
    if (currentRole.current?.name !== name) return;
    setRole({ ...currentRole.current, allowNewMenu });
    message.success(t('Saved successfully'));
  });
  const form = useMemo(() => {
    return createForm({
      values: { allowNewMenu: role.allowNewMenu },
      effects() {
        onFormValuesChange((form) => update(role.name, form.values.allowNewMenu));
      },
    });
  }, [role.name, role.allowNewMenu, update]);

  const compile = useCompile();

  return (
    <>
      <SchemaComponent
        schema={{
          type: 'void',
          name: uid(),
          'x-component': 'FormV2',
          'x-component-props': {
            form,
          },
          properties: {
            allowNewMenu: {
              title: t('Route permissions'),
              'x-decorator': 'FormItem',
              'x-component': 'Checkbox',
              'x-content': t('New routes are allowed to be accessed by default'),
            },
          },
        }}
      />
      <Table<MenuItem>
        className={style}
        loading={loading}
        rowKey={'id'}
        pagination={false}
        expandable={{
          defaultExpandAllRows: false,
        }}
        columns={
          [
            {
              dataIndex: 'title',
              title: t('Route name'),
            },
            {
              dataIndex: 'accessible',
              title: (
                <>
                  <Checkbox
                    checked={allChecked}
                    disabled={disabled}
                    onChange={async () => {
                      // A full replacement would revoke routes assigned in other layouts.
                      if (allChecked) {
                        await resource.remove({ values: allIDList });
                      } else {
                        await resource.add({ values: allIDList.filter((id) => !selected.has(id)) });
                      }
                      refresh();
                      refreshDesktopRoutes();
                      message.success(t('Saved successfully'));
                    }}
                  />{' '}
                  {t('Accessible')}
                </>
              ),
              render: (_, schema) => {
                const checked = IDList.includes(schema.id);
                return (
                  <Checkbox disabled={disabled} checked={checked} onChange={() => handleChange(checked, schema)} />
                );
              },
            },
          ] as TableProps<MenuItem>['columns']
        }
        dataSource={translateTitle(items, t, compile)}
      />
    </>
  );
};
