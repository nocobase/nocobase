/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

export const hasSQLDefinition = (sql: unknown) => sql !== undefined && sql !== null && sql !== '';

export const checkSQL = (sql: string, dialect: string) => {
  const dangerKeywords = [
    // PostgreSQL
    'pg_',
    'current_setting',
    'set_config',
    'generate_series',
    'information_schema',

    // MySQL
    'LOAD_FILE',
    'BENCHMARK',
    '@@global.',
    '@@session.',

    // SQLite
    'sqlite3_load_extension',
    'load_extension',
  ];
  if (dialect === 'postgres' || dialect === 'kingbase') {
    dangerKeywords.push(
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
    );
  } else if (['mysql', 'mariadb', 'oceanbase'].includes(dialect)) {
    dangerKeywords.push('sleep', 'get_lock', 'release_lock', 'release_all_locks', 'sys_exec', 'sys_eval');
  }

  sql = sql.trim();
  if (sql.endsWith(';')) {
    sql = sql.slice(0, -1);
  }
  if (sql.includes(';')) {
    throw new Error('Only supports SELECT statements or WITH clauses');
  }
  if (!/^select/i.test(sql) && !/^with([\s\S]+)select([\s\S]+)/i.test(sql)) {
    throw new Error('Only supports SELECT statements or WITH clauses');
  }
  const lowerSQL = sql.toLowerCase();
  if (dangerKeywords.some((keyword) => lowerSQL.includes(keyword.toLowerCase()))) {
    throw new Error('SQL statements contain dangerous keywords');
  }
};
