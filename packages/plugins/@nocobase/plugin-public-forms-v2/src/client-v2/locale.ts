/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { tExpr as flowExpr } from '@nocobase/flow-engine';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { NAMESPACE } from '../common/constants';

export type Translate = (key: string, options?: Record<string, unknown>) => string;

// The result is rendered as text. Escaping the values as well would show "&#39;" instead of an apostrophe.
const withoutEscaping = (options?: Record<string, unknown>) =>
  options && { interpolation: { escapeValue: false }, ...options };

export function useT(): Translate {
  const { t } = useTranslation([NAMESPACE, 'client'], { nsMode: 'fallback' });
  return useMemo(() => {
    const translate = t as unknown as Translate;
    return (key, options) => translate(key, withoutEscaping(options));
  }, [t]);
}

/** The same for flow models, which have a context instead of hooks. */
export function translatorOf(ctx: object): Translate {
  const { i18n } = ctx as { i18n: { t: Translate } };
  return (key, options) => i18n.t(key, { ns: [NAMESPACE, 'client'], nsMode: 'fallback', ...withoutEscaping(options) });
}

/** A text of this plugin inside the settings of a flow model. It is translated when it is shown. */
export const tExpr = (key: string) => flowExpr(key, { ns: NAMESPACE });

const TEMPLATE = /\{\{\s*t\(\s*(["'`])(.+?)\1\s*(?:,\s*\{\s*"?ns"?:\s*(["'`])(.+?)\3[^}]*\}\s*)?\)\s*\}\}/g;

/** Titles of built-in fields and options are stored as {{t("...")}} and have to be translated for display. */
export function translateTitle(title: string, t: Translate) {
  return title.replace(TEMPLATE, (_match, _quote, key: string, _nsQuote, ns?: string) =>
    t(key, ns ? { ns } : undefined),
  );
}
