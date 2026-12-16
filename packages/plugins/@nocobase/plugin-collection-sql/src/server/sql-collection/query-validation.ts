/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { sqlParser } from '@nocobase/database';
import { parse as parsePostgres } from 'pgsql-ast-parser';
import { checkSQL } from '../utils';

const queryTypes = new Set(['select', 'with', 'with recursive', 'union', 'union all']);

// Check every expression, including those in CTEs, subqueries and UNION branches.
const expressionTypes = new Set([
  ...queryTypes,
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
  // Additional expression nodes used by pgsql-ast-parser.
  'call',
  'ref',
  'table',
  'statement',
  'integer',
  'numeric',
  'boolean',
  'keyword',
  'binary',
  'unary',
  'ternary',
  'member',
  'list',
  'array',
  'arrayIndex',
  'array select',
  'substring',
  'overlay',
]);

// The basic keyword checks in checkSQL still apply. These names are checked only on function calls.
const postgresBlockedFunctions = new Set([
  'query_to_xml',
  'query_to_xmlschema',
  'query_to_xml_and_xmlschema',
  'lo_import',
  'lo_export',
  'lo_create',
  'lo_creat',
  'lo_from_bytea',
  'lo_put',
  'lo_unlink',
  'lo_truncate',
  'lo_truncate64',
  'lowrite',
  'nextval',
  'setval',
  'dblink',
  'dblink_exec',
  'dblink_send_query',
  'dblink_connect',
  'dblink_connect_u',
]);

const mysqlBlockedFunctions = new Set([
  'sleep',
  'get_lock',
  'release_lock',
  'release_all_locks',
  'sys_exec',
  'sys_eval',
]);

// node-sql-parser represents the unit in TIMESTAMPADD and TIMESTAMPDIFF as an origin node.
const timeUnit = /^(?:SQL_TSI_)?(?:MICROSECOND|SECOND|MINUTE|HOUR|DAY|WEEK|MONTH|QUARTER|YEAR)$/i;

function isSupportedNode(value: unknown, blocked: ReadonlySet<string>): boolean {
  if (!value || typeof value !== 'object') {
    return true;
  }
  const node = value as Record<string, unknown>;
  if (node.type === 'origin') {
    return typeof node.value === 'string' && timeUnit.test(node.value);
  }
  if (node.type != null && !expressionTypes.has(String(node.type))) {
    return false;
  }
  if (node.type === 'call' || node.type === 'function' || node.type === 'aggr_func' || node.type === 'window_func') {
    // pgsql-ast-parser stores the schema separately. node-sql-parser may include it in the function name.
    const name = node.type === 'call' ? (node.function as { name?: string })?.name : node.name;
    const fn =
      typeof name === 'string' &&
      name
        .split('.')
        .pop()
        ?.replace(/^["`]|["`]$/g, '')
        .toLowerCase();
    if (!fn || blocked.has(fn)) {
      return false;
    }
  }
  if (node.type === 'select') {
    // node-sql-parser emits { position: null } even for a plain SELECT.
    if (node.for || node.locking_read || (node.into && Object.values(node.into).some((item) => item != null))) {
      return false;
    }
  }
  return Object.values(node).every((child) => isSupportedNode(child, blocked));
}

function parseQuery(statement: string, postgres: boolean) {
  try {
    return sqlParser.astify(statement, { database: postgres ? 'PostgreSQL' : 'MySQL' });
  } catch (error) {
    if (!(error instanceof Error) || error.name !== 'SyntaxError') {
      throw error;
    }
    if (postgres) {
      // The shared parser cannot parse ordered STRING_AGG, POSITION and some window functions.
      // Parse the entire original statement and apply the same recursive checks to the resulting tree.
      const statements = parsePostgres(statement);
      return statements.length === 1 ? statements[0] : null;
    }
    // MySQL's VARIANCE is a synonym for VAR_POP. Only the parser sees this spelling.
    const normalized = statement.replace(/\bvariance(?=\s*\()/gi, 'VAR_POP');
    if (normalized === statement) {
      throw error;
    }
    return sqlParser.astify(normalized, { database: 'MySQL' });
  }
}

export function checkSQLDefinition(sql: string, dialect: string) {
  const statement = checkSQL(sql);
  if (!['postgres', 'kingbase', 'mysql', 'mariadb', 'oceanbase'].includes(dialect)) {
    return;
  }
  const postgres = dialect === 'postgres' || dialect === 'kingbase';
  try {
    const ast = parseQuery(statement, postgres);
    if (
      ast &&
      !Array.isArray(ast) &&
      queryTypes.has(ast.type) &&
      !/\/\*(?:!|M!)/i.test(statement) &&
      isSupportedNode(ast, postgres ? postgresBlockedFunctions : mysqlBlockedFunctions)
    ) {
      return;
    }
  } catch {
    // Parser diagnostics can contain the submitted SQL.
  }
  throw new Error('SQL statements contain dangerous keywords');
}
