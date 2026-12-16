/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { sqlParser } from '@nocobase/database';
import { checkSQL, UnsafeSQLError } from '../utils';
import type { SQLModel } from './sql-model';

// Check every expression, including those in CTEs, subqueries and UNION branches.
const expressionTypes = new Set([
  'select',
  'expr',
  'expr_list',
  'column_ref',
  'star',
  'number',
  'bigint',
  'bool',
  'null',
  'single_quote_string',
  'double_quote_string',
  'string',
  'hex_string',
  'binary_expr',
  'unary_expr',
  'case',
  'when',
  'else',
  'cast',
  'interval',
  'date',
  'time',
  'timestamp',
  'extract',
  'window',
  'default',
  'ASC',
  'DESC',
  'DISTINCT',
  'DISTINCT ON',
  'function',
  'aggr_func',
  'window_func',
]);

const reportingFunctions = new Set(
  `count sum avg min max stddev stddev_pop stddev_samp variance var_pop var_samp
   row_number rank dense_rank ntile lag lead first_value last_value nth_value percent_rank cume_dist
   abs ceil ceiling floor round mod pow power sqrt sign greatest least coalesce nullif
   concat concat_ws substring substr left right length char_length character_length lower upper trim ltrim rtrim
   replace reverse lpad rpad position format now current_date current_time current_timestamp extract date exists`.split(
    /\s+/,
  ),
);

const mysqlFunctions = new Set(
  `group_concat truncate if ifnull locate instr substring_index time year quarter month monthname day
   dayofmonth dayofweek dayofyear weekday week weekofyear yearweek hour minute second curdate curtime date_format
   datediff timestampdiff timestampadd date_add date_sub last_day unix_timestamp from_unixtime json_extract
   json_unquote json_length json_object json_array json_arrayagg json_objectagg`.split(/\s+/),
);

const postgresFunctions = new Set(
  `string_agg array_agg trunc date_trunc date_part to_char to_date to_timestamp json_agg json_build_object`.split(' '),
);

function checkNode(value: unknown, functions: Set<string>) {
  if (!value || typeof value !== 'object') {
    return;
  }
  const node = value as Record<string, unknown>;
  if (node.type != null && !expressionTypes.has(String(node.type))) {
    throw new UnsafeSQLError();
  }
  if (node.type === 'function' || node.type === 'aggr_func' || node.type === 'window_func') {
    const name = typeof node.name === 'string' && node.name.toLowerCase();
    if (!name || node.db || node.schema || !(reportingFunctions.has(name) || functions.has(name))) {
      throw new UnsafeSQLError();
    }
  }
  if (node.type === 'select') {
    // node-sql-parser emits { position: null } even for a plain SELECT.
    if (node.locking_read || (node.into && Object.values(node.into).some((item) => item != null))) {
      throw new UnsafeSQLError();
    }
  }
  Object.values(node).forEach((child) => checkNode(child, functions));
}

export function checkQuery(sql: string, dialect: string) {
  try {
    checkSQL(sql);
    if (/\/\*(?:!|M!)/i.test(sql)) {
      throw new UnsafeSQLError();
    }
    const database = dialect === 'postgres' || dialect === 'kingbase' ? 'PostgreSQL' : 'MySQL';
    const ast = sqlParser.astify(sql, { database });
    if (Array.isArray(ast) || ast.type !== 'select') {
      throw new UnsafeSQLError();
    }
    checkNode(ast, database === 'PostgreSQL' ? postgresFunctions : mysqlFunctions);
  } catch {
    // Do not execute unknown syntax or return parser diagnostics containing the SQL.
    throw new UnsafeSQLError();
  }
}

const validated = new WeakMap<typeof SQLModel, { sql: string; dialect: string }>();

// Preview and saved collections share this generator. Cache a successful check only for
// the exact definition and dialect so pagination and repeated reads do not reparse it.
export function validatedSQL(model: typeof SQLModel) {
  const sql = model.sql;
  const dialect = model.database?.options?.dialect || model.sequelize.getDialect();
  if (!['postgres', 'kingbase', 'mysql', 'mariadb', 'oceanbase'].includes(dialect)) {
    return sql;
  }
  const previous = validated.get(model);
  if (previous?.sql !== sql || previous?.dialect !== dialect) {
    checkQuery(sql, dialect);
    validated.set(model, { sql, dialect });
  }
  return sql;
}
