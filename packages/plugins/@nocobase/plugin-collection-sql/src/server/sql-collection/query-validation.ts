/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { sqlParser } from '@nocobase/database';
import type { FuncCall } from 'libpg-query';
import { checkSQL } from '../utils';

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

const syntaxError = 'Invalid or unsupported SQL syntax';
const queryError = 'Only a single read-only query is allowed';
const functionError = 'This SQL query uses a restricted function';

type AstNode = Record<string, unknown>;

// Inspect statement boundaries and function calls, including those inside arbitrary expressions.
function visit(tree: unknown, inspect: (node: AstNode) => void) {
  const pending = [tree];
  while (pending.length) {
    const value = pending.pop();
    if (!value || typeof value !== 'object') {
      continue;
    }
    if (!Array.isArray(value)) {
      inspect(value as AstNode);
    }
    for (const child of Object.values(value)) {
      pending.push(child);
    }
  }
}

function checkFunction(name: string | undefined, blocked: ReadonlySet<string>) {
  if (!name) {
    throw new Error(syntaxError);
  }
  if (blocked.has(name.toLowerCase())) {
    throw new Error(functionError);
  }
}

async function checkPostgresQuery(statement: string) {
  // Loading the PostgreSQL parser initializes WebAssembly. Other dialects do not need it.
  const { parse }: typeof import('libpg-query') = require('libpg-query');
  const { stmts } = await parse(statement).catch(() => {
    // Parser diagnostics can contain the submitted SQL.
    throw new Error(syntaxError);
  });
  const root = stmts?.[0]?.stmt;
  if (stmts?.length !== 1 || !root || !('SelectStmt' in root)) {
    throw new Error(queryError);
  }
  visit(root, (node) => {
    // A CTE can contain its own statement. Set-operation branches have unwrapped SelectStmt fields.
    if (
      node.intoClause ||
      node.lockingClause ||
      Object.keys(node).some((key) => key.endsWith('Stmt') && key !== 'SelectStmt')
    ) {
      throw new Error(queryError);
    }
    if (node.FuncCall) {
      const names = (node.FuncCall as FuncCall).funcname;
      const last = names?.[names.length - 1];
      checkFunction(last && 'String' in last ? last.String.sval : undefined, postgresBlockedFunctions);
    }
  });
}

// Keep literals, quoted identifiers and ordinary comments intact. Only the parser sees these
// substitutions for MySQL syntax that the shared parser does not recognize.
const mysqlTokens =
  /'(?:\\[\s\S]|[^'\\])*'|"(?:\\[\s\S]|[^"\\])*"|`[^`]*`|(?:#|--(?=\s))[^\r\n]*|\/\*[\s\S]*?\*\/|\bvariance(?=\s*\()|\bwith\s+rollup\s*$|\bextract\s*\(\s*year_month(?=\s+from\b)/gi;

function parseMySQLQuery(statement: string) {
  let rollup = false;
  const input = statement.replace(mysqlTokens, (token) => {
    if (/^\/\*(?:!|M!)/i.test(token)) {
      throw new Error('Executable SQL comments are not allowed');
    }
    if (/^variance$/i.test(token)) {
      return 'VAR_POP';
    }
    if (/^with\b/i.test(token)) {
      rollup = true;
      return '';
    }
    return token;
  });
  let ast: ReturnType<typeof sqlParser.astify>;
  try {
    ast = sqlParser.astify(input, { database: 'MySQL' });
  } catch (error) {
    if (error instanceof Error && error.name === 'SyntaxError') {
      return null;
    }
    throw new Error(syntaxError);
  }
  if (Array.isArray(ast) || ast?.type !== 'select') {
    throw new Error(queryError);
  }
  if (rollup && !ast.groupby?.length) {
    throw new Error(syntaxError);
  }
  return ast;
}

function checkSetExpression(expression: unknown) {
  if (
    !expression ||
    typeof expression !== 'object' ||
    !('Select' in expression || 'Query' in expression || 'SetOperation' in expression)
  ) {
    throw new Error(queryError);
  }
}

// Only retry syntax errors from the shared parser. Validate the complete alternate AST, including
// nested queries, multi-column DISTINCT arguments, JSON_TABLE expressions and both sides of EXCEPT.
async function checkMySQLWithDataFusion(statement: string) {
  // DataFusion recognizes MONTH but not MySQL's compound YEAR_MONTH unit. Keep the operand intact.
  const input = statement.replace(mysqlTokens, (token) => (/^extract\b/i.test(token) ? 'EXTRACT(MONTH' : token));
  let statements: ReturnType<typeof import('@guanmingchiu/sqlparser-ts').parse>;
  try {
    const { init, parse } = await import('@guanmingchiu/sqlparser-ts');
    await init();
    statements = parse(input, 'mysql');
  } catch {
    throw new Error(syntaxError);
  }
  const [root] = statements;
  if (statements.length !== 1 || !root || typeof root !== 'object' || !('Query' in root)) {
    throw new Error(queryError);
  }
  visit(root.Query, (node) => {
    if (node.into || (Array.isArray(node.locks) && node.locks.length)) {
      throw new Error(queryError);
    }
    // Query bodies include CTEs and subqueries. Both operands of a set operation are SetExprs.
    if ('body' in node) {
      checkSetExpression(node.body);
    }
    if (node.SetOperation) {
      const { left, right } = node.SetOperation as AstNode;
      checkSetExpression(left);
      checkSetExpression(right);
    }
    if (node.Function) {
      const { name } = node.Function as { name: { Identifier?: { value: string } }[] };
      checkFunction(name?.[name.length - 1]?.Identifier?.value, mysqlBlockedFunctions);
    }
  });
}

async function checkMySQLQuery(statement: string) {
  const root = parseMySQLQuery(statement);
  if (!root) {
    return checkMySQLWithDataFusion(statement);
  }
  visit(root, (node) => {
    // Nested queries appear in ast (CTEs and subqueries) or _next (UNION).
    for (const query of [node.ast, node._next]) {
      if (query != null && (query as AstNode).type !== 'select') {
        throw new Error(queryError);
      }
    }
    if (node.type === 'select') {
      // node-sql-parser emits { position: null } even for a plain SELECT.
      if (node.for || node.locking_read || (node.into && Object.values(node.into).some((item) => item != null))) {
        throw new Error(queryError);
      }
    }
    if (node.type === 'function' || node.type === 'aggr_func' || node.type === 'window_func') {
      const name =
        typeof node.name === 'string'
          ? node.name
              .split('.')
              .pop()
              ?.replace(/^["`]|["`]$/g, '')
          : undefined;
      checkFunction(name, mysqlBlockedFunctions);
    }
  });
}

export async function checkSQLDefinition(sql: string, dialect: string) {
  const statement = checkSQL(sql);
  if (dialect === 'postgres' || dialect === 'kingbase') {
    await checkPostgresQuery(statement);
  } else if (dialect === 'mysql' || dialect === 'mariadb' || dialect === 'oceanbase') {
    await checkMySQLQuery(statement);
  }
}
