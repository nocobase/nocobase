/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

type TemplateLayoutOptions = {
  columns: { title?: string; defaultTitle?: string; description?: string }[];
  explain?: string;
};

export function getTemplateExplanationLines({ columns, explain }: TemplateLayoutOptions) {
  const descriptions = columns
    .filter((column) => column.description)
    .map((column) => `${column.title || column.defaultTitle}：${column.description}`)
    .join('\n');
  const text = [typeof explain === 'string' && explain.trim() ? explain : '', descriptions]
    .filter(Boolean)
    .join('\n\n');
  return text ? text.split('\n') : [];
}

export function getTemplateHeaderRowNumber(options: TemplateLayoutOptions) {
  return getTemplateExplanationLines(options).length + 1;
}
