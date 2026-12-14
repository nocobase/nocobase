/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { useForm } from '@formily/react';
import { Action, useActionContext, useAPIClient, useRecord, useRequest } from '@nocobase/client';
import { Alert, Button, Spin } from 'antd';
import React, { createContext, useContext } from 'react';
import { useTranslation } from 'react-i18next';
import type { RoleCollectionRecord } from '../../../../client-v2/pages/permissions/types';
import { PermissionContext } from '../PermisionProvider';

export const RoleResourceContext = createContext<{ ready: boolean; failed?: boolean; retry?: () => void }>({
  ready: false,
});

export function RoleResourceDrawer() {
  const { visible } = useActionContext();
  const { currentDataSource } = useContext(PermissionContext);
  const { roleName, name, exists } = useRecord<RoleCollectionRecord>();
  const dataSourceKey = currentDataSource.key;

  if (!visible) {
    return null;
  }

  // A new drawer instance discards late responses when switching roles, data sources or collections.
  return (
    <ResourceDrawer
      key={JSON.stringify([roleName, dataSourceKey, name, exists])}
      roleName={roleName}
      name={name}
      dataSourceKey={dataSourceKey}
      exists={exists}
    />
  );
}

function ResourceDrawer({ roleName, name, exists, dataSourceKey }: RoleCollectionRecord & { dataSourceKey: string }) {
  const form = useForm();
  const api = useAPIClient();
  const { loading, data, error, refresh } = useRequest<{ usingActionsConfig: boolean }>(
    async () => {
      if (!exists) {
        return { usingActionsConfig: false };
      }
      const response = await api.resource('roles.dataSourceResources', roleName).get({
        appends: ['actions', 'actions.scope'],
        filterByTk: name,
        filter: { dataSourceKey, name },
      });
      return response?.data?.data;
    },
    {
      onSuccess(values) {
        if (typeof values?.usingActionsConfig === 'boolean') {
          form.setInitialValues({ ...values }, 'overwrite');
          form.setValues(values, 'overwrite');
        }
      },
    },
  );
  const ready = !loading && !error && typeof data?.usingActionsConfig === 'boolean';

  return (
    <RoleResourceContext.Provider value={{ ready, failed: !ready && !loading, retry: refresh }}>
      <Action.Drawer />
    </RoleResourceContext.Provider>
  );
}

export function RoleResourceFields({ children }: React.PropsWithChildren) {
  const { t } = useTranslation();
  const { ready, failed, retry } = useContext(RoleResourceContext);
  if (failed) {
    return (
      <Alert
        type="error"
        showIcon
        message={t('Data loading failed')}
        action={<Button onClick={retry}>{t('Try again')}</Button>}
      />
    );
  }
  return ready ? (
    <>{children}</>
  ) : (
    <div role="status">
      <Spin />
    </div>
  );
}
