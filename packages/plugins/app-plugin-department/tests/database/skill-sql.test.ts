// db-test-portability: sqlite-only — The examples share a SQLite-compatible SQL subset for this semantics check.
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { expect, it } from 'vitest';

it.each(['sqlite', 'postgres', 'mysql', 'mssql'])(
  'checks %s example semantics on SQLite for current people and missing contract departments',
  (dialect) => {
    const db = new DatabaseSync(':memory:');
    const run = (name: string) =>
      db.exec(
        readFileSync(
          new URL(
            '../../skills/nocobase-app-plugin-department/references/sql/' +
              name +
              '-' +
              dialect +
              '.sql',
            import.meta.url,
          ),
          'utf8',
        ),
      );
    try {
      db.exec(`
      CREATE TABLE "user" (id TEXT PRIMARY KEY, kind TEXT, "deleted_at" TEXT, "department_id" TEXT);
      CREATE TABLE "department_assignments" ("user_id" TEXT, "department_id" TEXT, "ended_at" TEXT, "is_primary" BOOLEAN);
      CREATE TABLE contracts (id INTEGER PRIMARY KEY, "owner_id" TEXT, "created_by_id" TEXT, "department_id" TEXT);
      INSERT INTO "user" VALUES ('a','person',NULL,'old'), ('b','person',NULL,NULL),
        ('c','person',NULL,'old'), ('d','person','past','retained'), ('s','service',NULL,'retained');
      INSERT INTO "department_assignments" VALUES ('a','ended','past',TRUE), ('a','secondary',NULL,FALSE),
        ('a','sales',NULL,TRUE), ('b','support',NULL,TRUE);
      INSERT INTO contracts VALUES (1,'a','b',NULL), (2,NULL,'b',NULL), (3,'c','b',NULL),
        (4,'a','b','fixed'), (5,'d','a',NULL), (6,'s','b',NULL);
    `);
      run('primary');
      run('backfill');
      run('backfill');
      const departments = (sql: string) =>
        db
          .prepare(sql)
          .all()
          .map((row) => row.department_id);
      expect(departments('SELECT * FROM "user" ORDER BY id')).toEqual([
        'sales',
        'support',
        null,
        'retained',
        'retained',
      ]);
      expect(departments('SELECT * FROM contracts ORDER BY id')).toEqual([
        'sales',
        'support',
        null,
        'fixed',
        null,
        null,
      ]);
    } finally {
      db.close();
    }
  },
);
