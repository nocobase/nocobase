/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { createForm, onFormValuesChange } from '@formily/core';
import { connect } from '@formily/react';
import { uid } from '@formily/shared';
import { SchemaComponent, useAPIClient } from '@nocobase/client';
import { useLatest, useMemoizedFn, useUnmountedRef } from 'ahooks';
import { Checkbox, message } from 'antd';
import React, { useContext, useEffect, useMemo, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { enabledSystemSnippets, systemSnippets } from '../../common/settings-snippets';
import { useACLTranslation } from '../locale';
import { RolesManagerContext } from '../RolesManagerProvider';
import { PluginPermissions } from './PluginPermissions';
import { StrategyActions } from './StrategyActions';

const SnippetCheckboxGroup = connect((props) => {
  const { t } = useTranslation();
  return (
    <Checkbox.Group
      style={{
        width: '100%',
        display: 'block',
      }}
      value={enabledSystemSnippets(props.value)}
      onChange={props.onChange}
    >
      <div style={{ marginTop: 16 }}>
        <Checkbox value="ui.*">{t('Allows to configure interface')}</Checkbox>
      </div>
      <div style={{ marginTop: 8 }}>
        <Checkbox value="pm">{t('Allows to install, activate, disable plugins')}</Checkbox>
      </div>
      <div style={{ marginTop: 8 }}>
        <Checkbox value="pm.*">{t('Allows to configure plugins')}</Checkbox>
      </div>
      <div style={{ marginTop: 8 }}>
        <Checkbox value="app">{t('Allows to clear cache, reboot application')}</Checkbox>
      </div>
    </Checkbox.Group>
  );
});

export const GeneralPermissions: React.FC = () => {
  const context = useContext(RolesManagerContext);
  // A role may be reopened while a switch is still saving. Keep its write order across visits.
  const writes = useRef(new Map<string, Promise<void>>()).current;
  return <RolePermissions key={context.role?.name} {...context} writes={writes} />;
};

type RolePermissionsProps = React.ContextType<typeof RolesManagerContext> & {
  writes: Map<string, Promise<void>>;
};

const RolePermissions = ({ role, setRole, writes }: RolePermissionsProps) => {
  const { t } = useACLTranslation();
  const api = useAPIClient();
  const enabled = enabledSystemSnippets(role?.snippets);
  const pm = enabled.includes('pm.*');

  // Keep the table mounted for the same role. Only the switches need a new FormV2 when snippets change.
  const { schemaName, scope } = useMemo(() => ({ schemaName: uid(), scope: { pm } }), [pm]);
  const currentRole = useLatest(role);
  const unmounted = useUnmountedRef();
  // Reads wait for earlier writes, but never hold up a later switch. Only the latest result updates this view.
  const latest = useRef<Promise<void>>();
  const update = useMemoizedFn((change?: { snippet: string; enabled: boolean }, notify = true) => {
    const name = role.name;
    const reload = () => api.resource('roles.snippets', name).list({ paginate: false });
    const save = (writes.get(name) ?? Promise.resolve()).then(async () => {
      if (!change && (unmounted.current || latest.current !== save)) return;
      let snippets: string[];
      try {
        const response = change
          ? await api.resource('roles').setSystemSnippet({ filterByTk: name, values: change })
          : await reload();
        snippets = response.data.data;
        if (notify && !unmounted.current) message.success(t('Saved successfully'));
      } catch {
        // The API client reports the error. Restore the persisted switches.
        if (!change || unmounted.current) return;
        try {
          const response = await reload();
          snippets = response.data.data;
        } catch {
          snippets = currentRole.current.snippets;
        }
      } finally {
        if (writes.get(name) === save) writes.delete(name);
      }
      if (!unmounted.current && latest.current === save && Array.isArray(snippets)) {
        setRole({ ...currentRole.current, snippets });
      }
    });
    latest.current = save;
    if (change) writes.set(name, save);
    return save;
  });

  useEffect(() => {
    // The role details may have been loaded before the previous visit's writes finished.
    if (writes.has(role?.name)) update(undefined, false);
  }, [role?.name, update, writes]);

  const form = useMemo(() => {
    // Compare consecutive form events, since a second click can precede the first response.
    let previous = enabledSystemSnippets(role?.snippets);
    return createForm({
      values: role,
      effects() {
        onFormValuesChange((form) => {
          const next = enabledSystemSnippets(form.values.snippets);
          const snippet = systemSnippets.find((key) => previous.includes(key) !== next.includes(key));
          previous = next;
          if (snippet) update({ snippet, enabled: next.includes(snippet) });
        });
      },
    });
  }, [role, update]);

  return (
    <SchemaComponent
      components={{ SnippetCheckboxGroup, StrategyActions, PluginPermissions }}
      scope={scope}
      schema={{
        type: 'void',
        name: schemaName,
        'x-component': 'div',
        properties: {
          [form.id]: {
            'x-component': 'FormV2',
            'x-component-props': {
              form,
            },
            properties: {
              snippets: {
                title: t('Configure permissions'),
                type: 'boolean',
                'x-decorator': 'FormItem',
                'x-component': 'SnippetCheckboxGroup',
              },
            },
          },
          plugins: {
            'x-component': 'FormV2',
            properties: {
              pluginSettings: {
                title: t('Plugin settings'),
                'x-decorator': 'FormItem',
                'x-component': 'PluginPermissions',
                'x-component-props': { onSaved: (notify?: boolean) => update(undefined, notify) },
                'x-visible': '{{pm}}',
              },
            },
          },
        },
      }}
    />
  );
};
