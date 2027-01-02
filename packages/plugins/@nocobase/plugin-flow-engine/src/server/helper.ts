/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

export function sqlTitleValues(title: unknown) {
  // Older scripts omit the title. Keep the stored name when updating the SQL.
  if (typeof title !== 'string') return {};
  // Chart titles can be longer than the string column. Keep the SQL save independent of their length.
  return { title: Array.from(title.trim()).slice(0, 255).join('') || null };
}
