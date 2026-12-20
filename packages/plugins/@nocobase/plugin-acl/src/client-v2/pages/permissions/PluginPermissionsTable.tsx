/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { Table, type PluginSettingsPageType } from '@nocobase/client-v2';
import { useFlowContext } from '@nocobase/flow-engine';
import { useRequest } from 'ahooks';
import { Checkbox } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import React, { useMemo, useState } from 'react';
import { useT } from '../../locale';
import type { Role } from '../../registries';
import { getSettingsChildren, toRoleSnippetsPayload, translateTitle } from './utils';

const classicTemplatePermissions = [
  { key: 'ui-templates.reference-v1', title: 'Reference template (v1)' },
  { key: 'ui-templates.inherited-v1', title: 'Inherited template (v1)' },
];

interface PluginPermissionsTableProps {
  active: boolean;
  role: Role;
  onSnippetsChange?: (snippets: string[]) => void;
}

function normalizeSettingsItem(item: PluginSettingsPageType): PluginSettingsPageType {
  const children = (item.children ?? [])
    .filter((child) => {
      if (child.key === item.key || (item.aclSnippet && child.aclSnippet === item.aclSnippet)) return false;
      // A tab may share the group title but have its own permission. Keep default pages folded.
      return child.title !== item.title || (item.showTabs === true && !!item.aclSnippet && !!child.aclSnippet);
    })
    .map((child) => normalizeSettingsItem(child));

  if (!children.length) {
    return { ...item, children: undefined };
  }
  return { ...item, children };
}

function normalizeSettingsItems(items: PluginSettingsPageType[]): PluginSettingsPageType[] {
  return items.map((item) => normalizeSettingsItem(item));
}

function getChildrenAclSnippets(item: PluginSettingsPageType, result: string[] = []) {
  getSettingsChildren(item).forEach((child) => {
    if (child.aclSnippet) {
      result.push(child.aclSnippet);
    }
    getChildrenAclSnippets(child, result);
  });
  return result;
}

function getDeniedSnippets(item: PluginSettingsPageType) {
  const snippets = [item.aclSnippet, ...getChildrenAclSnippets(item)].filter((snippet): snippet is string =>
    Boolean(snippet),
  );
  return Array.from(new Set(snippets.map((snippet) => `!${snippet}`)));
}

export default function PluginPermissionsTable(props: PluginPermissionsTableProps) {
  const ctx = useFlowContext();
  const t = useT();
  const settings = useMemo(() => normalizeSettingsItems(ctx.app.pluginSettingsManager.getList(false)), [ctx.app]);
  const templates = settings.find(
    (item) => item.key === 'ui-templates' && item.aclSnippet === 'pm.ui-templates.templates',
  );
  // Block templates have a Classic client only, so they are absent from the V2 plugin manager.
  const classic = useRequest(
    async () => {
      const response = await ctx.api.request({ url: 'pm:listEnabled' });
      return response.data.data.some(
        (plugin: { packageName: string }) => plugin.packageName === '@nocobase/plugin-block-template',
      );
    },
    { ready: props.active && !!templates },
  );
  const { extraTemplates, allAclSnippets } = useMemo(() => {
    const registered = ctx.app.pluginSettingsManager.getAclSnippets();
    const extraTemplates =
      templates && classic.data
        ? classicTemplatePermissions.filter(({ key }) => !registered.includes('pm.' + key))
        : [];
    return { extraTemplates, allAclSnippets: [...registered, ...extraTemplates.map(({ key }) => 'pm.' + key)] };
  }, [ctx.app, templates, classic.data]);
  const [snippets, setSnippets] = useState<string[]>(props.role.snippets ?? []);
  const resource = ctx.api.resource('roles.snippets', props.role.name);

  const { loading, refreshAsync } = useRequest(
    async () => {
      const response = await resource.list({ paginate: false });
      return toRoleSnippetsPayload(response?.data).data ?? [];
    },
    {
      ready: props.active && !!props.role.name,
      refreshDeps: [props.role.name],
      onSuccess(data) {
        setSnippets(data);
        props.onSnippetsChange?.(data);
      },
    },
  );

  const allChecked = snippets.includes('pm.*') && allAclSnippets.every((snippet) => !snippets.includes(`!${snippet}`));

  const columns = useMemo<ColumnsType<PluginSettingsPageType>>(
    () => [
      {
        dataIndex: 'title',
        title: t('Plugin name'),
        render: (value) => translateTitle(value, t),
      },
      {
        dataIndex: 'accessible',
        title: (
          <Checkbox
            disabled={classic.loading || !!classic.error}
            checked={allChecked}
            onChange={async () => {
              const values = allAclSnippets.map((snippet) => `!${snippet}`);
              if (allChecked) {
                await resource.add({ values });
              } else {
                await resource.remove({ values });
              }
              await refreshAsync();
              ctx.message.success(t('Saved successfully'));
            }}
          >
            {t('Allow access')}
          </Checkbox>
        ),
        render: (_, record) => {
          const deniedSnippets = getDeniedSnippets(record);
          const accessible = record.aclSnippet
            ? !snippets.includes(`!${record.aclSnippet}`)
            : deniedSnippets.every((snippet) => !snippets.includes(snippet));
          return (
            <Checkbox
              disabled={record.key === 'ui-templates' && (classic.loading || !!classic.error)}
              checked={accessible}
              onChange={async () => {
                if (accessible) {
                  await resource.add({ values: deniedSnippets });
                } else {
                  await resource.remove({ values: deniedSnippets });
                }
                await refreshAsync();
                ctx.message.success(t('Saved successfully'));
              }}
            />
          );
        },
      },
    ],
    [allAclSnippets, allChecked, classic.loading, classic.error, ctx.message, refreshAsync, resource, snippets, t],
  );

  const dataSource = settings
    .filter((item) => item.isTopLevel !== false)
    .map((item) => {
      if (item === templates && extraTemplates.length) {
        const children = extraTemplates.map(({ key, title }) => ({
          ...item,
          key,
          name: key,
          title,
          aclSnippet: 'pm.' + key,
          isTopLevel: false,
          children: undefined,
        }));
        return { ...item, children: [...(item.children ?? []), ...children] };
      }
      if (item.showTabs !== false) {
        return item;
      }
      const { children, ...rest } = item;
      return rest;
    });

  return (
    <Table<PluginSettingsPageType>
      loading={loading}
      rowKey="key"
      pagination={false}
      expandable={{ defaultExpandAllRows: true }}
      columns={columns}
      dataSource={dataSource}
    />
  );
}
