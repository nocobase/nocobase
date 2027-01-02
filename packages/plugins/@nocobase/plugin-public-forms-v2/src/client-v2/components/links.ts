/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { useApp } from '@nocobase/client-v2';
import { App } from 'antd';
import { useMemo } from 'react';
import { useHref } from 'react-router-dom';
import { ROUTE_NAME } from '../../common/constants';
import { useT } from '../locale';

export function usePublicLink() {
  const base = useHref(`/${ROUTE_NAME}`);
  return (key: string) => `${window.location.origin}${base}/${key}`;
}

export function useSettingsPath() {
  const app = useApp();
  return useMemo(() => `${app.pluginSettingsManager.getRoutePath(ROUTE_NAME)}`, [app]);
}

export function useCopy() {
  const t = useT();
  const { message } = App.useApp();
  return async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      message.success(t('Copied'));
    } catch {
      // The clipboard is only available on HTTPS pages.
      message.error(t('Copying is not available here. Please select the text and copy it.'));
    }
  };
}
