/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

export const NAMESPACE = 'sql-manager';

export const SQL_TITLE_MAX_LENGTH = 255;

export type SavedSql = {
  uid: string;
  title: string | null;
  dataSourceKey: string | null;
  sql: string;
  updatedAt: string | null;
  isChart: boolean;
  roles: string[];
};

export type SqlValues = {
  uid?: string;
  title?: string;
  dataSourceKey?: string;
  sql?: string;
  previous?: { sql: string; dataSourceKey: string | null };
};

export type Option = { value: string; label: string };

export type SqlOptions = { canEdit: boolean; canRun: boolean; roles: Option[]; dataSources: Option[] };
