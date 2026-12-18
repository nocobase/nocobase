/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This program is offered under a commercial license.
 * For more information, see <https://www.nocobase.com/agreement>
 */

import { useField, useForm } from '@formily/react';
import {
  isVariable,
  Plugin,
  REGEX_OF_VARIABLE_IN_EXPRESSION,
  useAPIClient,
  useApp,
  useLocalVariablesWithoutCustomVariable,
  useVariables,
} from '@nocobase/client';
import { flatten } from '@nocobase/utils/client';
import type { DefaultOptionType } from 'antd/es/cascader';
import { escape } from 'lodash';
import React, { useCallback, useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { NAMESPACE } from '../locale';
import { registerAdminLayoutMenuBadgeStep } from './adminLayoutMenuBadgeStep';
import {
  clearCustomVariableRequestCache,
  getCustomVariableConfig,
  parseCustomVariable,
} from './customVariableRequestCache';
import EditBadge from './EditBadge';
import { variableInitializer } from './variableInitializer';

class PluginCustomVariablesClient extends Plugin {
  async load() {
    this.app.schemaInitializerManager.add(variableInitializer);

    registerAdminLayoutMenuBadgeStep(this.t.bind(this));

    this.app.schemaSettingsManager.addItem('PageTabSettings', 'badge', {
      Component: EditBadge,
      sort: 201,
    });

    this.app.apiClient.axios.interceptors.response.use((response) => {
      const url = response.config.url.split('?')[0];
      if (['customVariables:create', 'customVariables:update', 'customVariables:destroy'].includes(url)) {
        clearCustomVariableRequestCache();
      }
      this.app.eventBus.dispatchEvent(new CustomEvent(`collection:${url}`));
      return response;
    });

    this.app.registerVariable({
      name: '$customVariables',
      // 旧配置只回显已引用的变量，创建和选择入口由徽章编辑器提供。
      useOption() {
        const api = useAPIClient();
        const { t } = useTranslation(NAMESPACE);
        const field = useField();
        const form = useForm();
        // 联动条件的左右值分别放在自己的表单中，普通字段则直接持有表达式。
        const value = field && 'value' in field ? field.value : undefined;
        const expression = typeof value === 'string' ? value : value?.value ?? form?.values?.value;
        const prefix = '$customVariables.';
        if (typeof expression !== 'string' || !expression.includes(prefix)) {
          return { option: { value: '$customVariables' }, visible: false };
        }
        const names = new Set<string>();
        for (const [, path] of expression.matchAll(REGEX_OF_VARIABLE_IN_EXPRESSION)) {
          if (path.startsWith(prefix)) names.add(path.slice(prefix.length));
        }
        return {
          visible: names.size > 0,
          option: {
            label: t('Custom Variables'),
            value: '$customVariables',
            disabled: true,
            deprecated: true,
            async loadChildren(option: DefaultOptionType) {
              option.children = await Promise.all(
                Array.from(names, async (name) => {
                  const config = await getCustomVariableConfig(api, name).catch(() => undefined);
                  // Variable.TextArea 会把标签拼入 HTML。
                  const label = config?.label || name;
                  return { value: name, label: label.includes('<') ? escape(label) : label, disabled: true };
                }),
              );
            },
          },
        };
      },
      useCtx() {
        const api = useAPIClient();
        const app = useApp();
        const localVariablesWithoutCustomVariable = useLocalVariablesWithoutCustomVariable();
        const variables = useVariables();
        const [refreshId, setRefreshId] = React.useState(0);
        // Use ref to track added event names
        const eventNamesRef = React.useRef<Set<string>>(new Set());

        const refresh = useCallback(() => {
          clearCustomVariableRequestCache();
          setRefreshId((id) => id + 1);
        }, []);

        const getFilterCtx = useCallback(
          async (filter) => {
            const ctx = {};
            flatten(filter, {
              breakOn({ key }) {
                return key.startsWith('$') && key !== '$and' && key !== '$or';
              },
              transformValue(value) {
                if (!isVariable(value)) {
                  return value;
                }
                const result = variables
                  ?.parseVariable(value, localVariablesWithoutCustomVariable)
                  .then(({ value }) => value);
                ctx[value] = result;
                return result;
              },
            });

            const keys = Object.keys(ctx);
            const values = await Promise.all(keys.map((key) => ctx[key]));

            values.forEach((value, index) => {
              ctx[keys[index]] = value;
            });

            return ctx;
          },
          [localVariablesWithoutCustomVariable, variables?.parseVariable],
        );

        // Clean up all registered event listeners
        useEffect(() => {
          return () => {
            // Remove all event listeners when component unmounts
            eventNamesRef.current.forEach((eventName) => {
              app.eventBus.removeEventListener(eventName, refresh);
            });
          };
        }, []);

        return useMemo(() => {
          return async ({ variableName }) => {
            const name = variableName.replace('$customVariables.', '');
            const variable = await getCustomVariableConfig(api, name);
            const filterCtx = await getFilterCtx(variable.options.params.filter);

            // Define event names to listen to
            const eventNames = [
              `collection:${variable.options.collection}:create`,
              `collection:${variable.options.collection}:update`,
              `collection:${variable.options.collection}:destroy`,
            ];

            // Remove previously added event listeners first
            eventNamesRef.current.forEach((eventName) => {
              app.eventBus.removeEventListener(eventName, refresh);
            });

            // Add new event listeners
            eventNames.forEach((eventName) => {
              eventNamesRef.current.add(eventName);
              app.eventBus.addEventListener(eventName, refresh);
            });

            return parseCustomVariable(api, name, filterCtx);
          };
        }, [refreshId]);
      },
    });
  }
}

export { registerAdminLayoutMenuBadgeStep };
export default PluginCustomVariablesClient;
