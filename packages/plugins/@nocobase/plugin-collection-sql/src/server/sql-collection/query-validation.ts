/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { sqlParser } from '@nocobase/database';
import { checkSQL } from '../utils';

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

function isSupportedNode(value: unknown, functions: Set<string>): boolean {
  if (!value || typeof value !== 'object') {
    return true;
  }
  const node = value as Record<string, unknown>;
  if (node.type != null && !expressionTypes.has(String(node.type))) {
    return false;
  }
  if (node.type === 'function' || node.type === 'aggr_func' || node.type === 'window_func') {
    const name = typeof node.name === 'string' && node.name.toLowerCase();
    if (!name || node.db || node.schema || !(reportingFunctions.has(name) || functions.has(name))) {
      return false;
    }
  }
  if (node.type === 'select') {
    // node-sql-parser emits { position: null } even for a plain SELECT.
    if (node.locking_read || (node.into && Object.values(node.into).some((item) => item != null))) {
      return false;
    }
  }
  return Object.values(node).every((child) => isSupportedNode(child, functions));
}

export function checkSQLDefinition(sql: string, dialect: string) {
  const statement = checkSQL(sql);
  if (!['postgres', 'kingbase', 'mysql', 'mariadb', 'oceanbase'].includes(dialect)) {
    return;
  }
  const postgres = dialect === 'postgres' || dialect === 'kingbase';
  try {
    const ast = sqlParser.astify(statement, { database: postgres ? 'PostgreSQL' : 'MySQL' });
    if (
      !Array.isArray(ast) &&
      ast.type === 'select' &&
      !/\/\*(?:!|M!)/i.test(statement) &&
      isSupportedNode(ast, postgres ? postgresFunctions : mysqlFunctions)
    ) {
      return;
    }
  } catch {
    // Parser diagnostics can contain the submitted SQL.
  }
  throw new Error('SQL statements contain dangerous keywords');
}
