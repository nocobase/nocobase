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
import { useLatest, useMemoizedFn } from 'ahooks';
import { Checkbox, message } from 'antd';
import React, { useContext, useMemo, useRef } from 'react';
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
  const { role, setRole } = useContext(RolesManagerContext);
  const { t } = useACLTranslation();
  const api = useAPIClient();
  const enabled = enabledSystemSnippets(role?.snippets);
  const pm = enabled.includes('pm.*');

  const currentRole = useLatest(role);
  const pending = useRef(Promise.resolve());
  const update = useMemoizedFn((snippet: string, enabled: boolean) => {
    const name = role.name;
    const save = pending.current.then(async () => {
      let snippets: string[];
      try {
        const response = await api.resource('roles').setSystemSnippet({
          filterByTk: name,
          values: { snippet, enabled },
        });
        snippets = response.data.data;
        if (currentRole.current?.name === name) message.success(t('Saved successfully'));
      } catch {
        // The API client reports the error. Restore the persisted switches.
        if (currentRole.current?.name !== name) return;
        try {
          const response = await api.resource('roles.snippets', name).list({ paginate: false });
          snippets = response.data.data;
        } catch {
          snippets = role.snippets;
        }
      }
      if (currentRole.current?.name === name && pending.current === save) {
        setRole({ ...currentRole.current, snippets });
      }
    });
    pending.current = save;
  });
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
          if (snippet) update(snippet, next.includes(snippet));
        });
      },
    });
  }, [role, update]);

  return (
    <SchemaComponent
      components={{ SnippetCheckboxGroup, StrategyActions, PluginPermissions }}
      scope={{ pm }}
      schema={{
        type: 'void',
        name: uid(),
        'x-component': 'div',
        properties: {
          general: {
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
                'x-visible': '{{pm}}',
              },
            },
          },
        },
      }}
    />
  );
};
