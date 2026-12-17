/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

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

// Read only the tokens needed to distinguish a function call from text, aliases and comments.
// Keep the statement intact so that dialect-specific reporting syntax is handled by the database.
export function checkRestrictedFunctions(sql: string, dialect: string) {
  const postgres = dialect === 'postgres' || dialect === 'kingbase';
  if (!postgres && !['mysql', 'mariadb', 'oceanbase'].includes(dialect)) {
    return;
  }

  const blocked = postgres ? postgresBlockedFunctions : mysqlBlockedFunctions;
  const tokens = postgres
    ? /--[^\r\n]*|\/\*|\$(?:[a-z_]\w*)?\$|e'|[\w$\u0080-\uffff]+|\S/gi
    : /(?:#|--(?=\s|$))[^\r\n]*|\/\*(?:m?!\d*)?|\*\/|[\w$\u0080-\uffff]+|\S/gi;
  const withDepths = new Set<number>();
  let depth = 0;
  let previous = '';
  let beforePrevious = '';
  let restrictedName = false;
  let match: RegExpExecArray | null;
  while ((match = tokens.exec(sql))) {
    let token = match[0];
    if (token.startsWith('--') || (!postgres && token.startsWith('#'))) {
      continue;
    }
    if (token === '/*') {
      tokens.lastIndex = skipComment(sql, tokens.lastIndex, postgres);
      continue;
    }
    // The contents of MySQL version comments are executable SQL.
    if (!postgres && (token.startsWith('/*') || token === '*/')) {
      continue;
    }
    if (token === '(' && restrictedName) {
      throw new Error('This SQL query uses a restricted function');
    }
    let quotedName: string | undefined;
    if (postgres && token.startsWith('$') && token.endsWith('$') && token.length > 1) {
      const end = sql.indexOf(token, tokens.lastIndex);
      tokens.lastIndex = end < 0 ? sql.length : end + token.length;
      token = "'";
    } else if (token.endsWith("'") || token === '"' || (!postgres && token === '`')) {
      const quote = sql[tokens.lastIndex - 1];
      const start = tokens.lastIndex;
      // PostgreSQL only treats backslashes as escapes in E'...' strings.
      const backslashEscapes = postgres ? token.length === 2 : quote !== '`';
      tokens.lastIndex = skipQuoted(sql, start, quote, backslashEscapes);
      // Double quotes can delimit identifiers in both PostgreSQL and MySQL's ANSI mode.
      if (quote !== "'") {
        quotedName = sql.slice(start, tokens.lastIndex - 1).toLowerCase();
      }
      token = quote;
    }

    // A WITH list ends at the SELECT at its own depth. Nested queries have independent lists.
    token = token.toLowerCase();
    if (token === 'with' && (!previous || previous === '(')) {
      withDepths.add(depth);
    } else if (token === 'select') {
      withDepths.delete(depth);
    } else if (token === '(') {
      depth++;
    } else if (token === ')') {
      withDepths.delete(depth);
      depth--;
    }

    // WITH name(columns) and FROM (...) AS name(columns) declare columns. Keep scanning their bodies.
    const cteName =
      withDepths.has(depth) &&
      (previous === 'with' ||
        (beforePrevious === 'with' && previous === 'recursive') ||
        (beforePrevious === ')' && previous === ','));
    const tableAlias = beforePrevious === ')' && previous === 'as';
    restrictedName = blocked.has(quotedName ?? token) && !cteName && !tableAlias;
    beforePrevious = previous;
    previous = token;
  }
}

function skipQuoted(sql: string, start: number, quote: string, backslashEscapes: boolean) {
  for (let i = start; i < sql.length; i++) {
    if (backslashEscapes && sql[i] === '\\') {
      i++;
    } else if (sql[i] === quote) {
      if (sql[i + 1] !== quote) {
        return i + 1;
      }
      i++;
    }
  }
  return sql.length;
}

function skipComment(sql: string, start: number, nested: boolean) {
  if (!nested) {
    const end = sql.indexOf('*/', start);
    return end < 0 ? sql.length : end + 2;
  }
  const markers = /\/\*|\*\//g;
  markers.lastIndex = start;
  let depth = 1;
  let marker: RegExpExecArray | null;
  while ((marker = markers.exec(sql))) {
    if (marker[0] === '*/') {
      if (--depth === 0) {
        return markers.lastIndex;
      }
    } else {
      depth++;
    }
  }
  return sql.length;
}
