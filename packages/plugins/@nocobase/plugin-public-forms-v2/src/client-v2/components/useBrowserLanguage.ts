/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { useApp } from '@nocobase/client-v2';
import { useMemoizedFn } from 'ahooks';
import type { ConfigProviderProps } from 'antd';
import dayjs from 'dayjs';
import { useRef, useState } from 'react';
import type { VisitorLocale } from '../../common/types';
import type { VisitorApi } from '../api';

type AppLike = ReturnType<typeof useApp>;

/** The names of months and weekdays. Without them a calendar shows the English ones. */
async function loadCalendar(lang: string) {
  const names = [lang.toLowerCase(), lang.split('-')[0].toLowerCase()];
  for (const name of names) {
    try {
      await import(`dayjs/locale/${name}.js`);
      dayjs.locale(name);
      return;
    } catch {
      // There is no such file. English is built in and has none either.
    }
  }
  dayjs.locale('en');
}

/** Switches this page, but not what the application remembers: an administrator may use the same browser. */
export async function switchLanguage({ i18n, apiClient }: AppLike, { lang, resources = {} }: VisitorLocale) {
  for (const [namespace, texts] of Object.entries(resources)) {
    i18n.addResources(lang, namespace, texts);
  }
  const remembered = apiClient.auth.getLocale();
  await loadCalendar(lang);
  await i18n.changeLanguage(lang);
  apiClient.auth.setLocale(remembered ?? '');
}

/** The language of the browser instead of the one of the system. Without an answer the page stays as it is. */
export function useBrowserLanguage(api: VisitorApi) {
  const app = useApp();
  const [antd, setAntd] = useState<ConfigProviderProps['locale']>();
  const pending = useRef<Promise<void>>();
  const load = useMemoizedFn(async () => {
    try {
      const locale = await api.locale(app.i18n.language);
      if (locale.resources) {
        await switchLanguage(app, locale);
        setAntd(locale.antd as ConfigProviderProps['locale']);
      }
    } catch (error) {
      console.warn('[public-forms-v2] the language of the browser could not be loaded', error);
    }
  });
  /** Settles once the texts are there, and never fails. */
  const ready = useMemoizedFn(() => (pending.current ??= load()));
  return { antd, ready };
}
