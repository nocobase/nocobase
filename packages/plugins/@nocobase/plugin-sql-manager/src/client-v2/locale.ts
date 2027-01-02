/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useApp } from '@nocobase/client-v2';
import { NAMESPACE } from '../common/types';

export type Translate = (key: string, options?: Record<string, unknown>) => string;

export function useT(): Translate {
  const { t } = useTranslation([NAMESPACE, 'client'], { nsMode: 'fallback' });
  return useMemo(() => {
    const translate = t as unknown as Translate;
    // The result is rendered as text. Escaping the values as well would show "&#39;" instead of an apostrophe.
    return (key, options) => translate(key, { interpolation: { escapeValue: false }, ...options });
  }, [t]);
}

/** Titles of built-in roles and data sources can be stored as {{t("...")}}. */
export function useTitle() {
  const app = useApp();
  return (title: string): string => (title.includes('{{') ? app.flowEngine.context.t(title) : title);
}
