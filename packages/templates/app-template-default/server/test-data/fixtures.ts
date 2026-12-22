import type { DatabaseSync } from 'node:sqlite';

export const dates = {
  created_at: '2026-01-01T00:00:00.000',
  updated_at: '2026-01-01T00:00:00.000',
};
type Row = { id: string | number } & Record<string, string | number | null>;
type Identity = {
  id: string;
  key: string;
  signIn: { email: string };
  grants: string[];
  purpose: string;
};
type ProtectedRecord = {
  entity: string;
  id: string | number;
  markers: string[];
  read: string[];
  write: string[];
  readBack: string;
  boundary: string;
};

// Framework history, local scheduler state and the built-in price catalogue survive restarts.
const system = new Set([
  'sqlite_sequence',
  'session',
  'config_meta',
  'config_nodes',
  'schedule_definitions',
  'schedule_occurrences',
  'schedule_sync_locks',
  'ag_model_prices',
  'kb_indexing_settings',
]);
export class Fixtures {
  readonly admin: string;
  readonly initializedAt: string;
  readonly identities: Identity[] = [];
  readonly protected: ProtectedRecord[] = [];
  readonly values: Record<string, string | number> = {
    key: 'root',
    page: 'members',
  };
  readonly missing: Record<string, string> = {
    '/settings/default-access/:key/edit':
      'Create a default access rule and use its key instead of the role key.',
    keyId: 'Create an API key for the signed-in test user.',
    identityId: 'Configure an API key identity and use its ID.',
    conversationId: 'Start a conversation with an available agent.',
    jobTitleId: 'Create a job title in the department directory.',
    actionKey: 'Choose an installed department action.',
    agentId: 'Register a runnable agent to open its settings.',
    skillId: 'Install a versioned skill first.',
    token: 'Create a fresh invitation for each redemption.',
  };
  readonly entities: Record<string, Row[]> = {};
  readonly counts: Record<string, number> = {};
  readonly tables: Set<string>;
  private readonly rows = new Map<string, Row[]>();
  constructor(private db: DatabaseSync) {
    this.tables = new Set(
      db
        .prepare("SELECT name FROM sqlite_schema WHERE type='table'")
        .all()
        .map((r) => String(r.name)),
    );
    const admin = db
      .prepare(
        "SELECT u.id, u.created_at FROM user u JOIN authorization_permission_set_assignments a ON a.subject_id=u.id WHERE u.email='admin@example.test' AND a.permission_set_key='root'",
      )
      .get();
    if (!admin)
      throw new Error(
        'Initialize the isolated database with INITIAL_ADMIN_EMAIL=admin@example.test',
      );
    this.admin = String(admin.id);
    this.initializedAt = String(admin.created_at);
    this.identities.push({
      id: this.admin,
      key: 'admin',
      signIn: { email: 'admin@example.test' },
      grants: ['*'],
      purpose: 'Native administrator',
    });
  }
  add(table: string, row: Row, reference?: Row) {
    let rows = this.rows.get(table);
    if (!rows) {
      rows = [];
      this.rows.set(table, rows);
    }
    rows.push(row);
    if (reference) (this.entities[table] ??= []).push(reference);
    this.counts[table] = rows.length;
  }
  save() {
    const db = this.db;
    db.exec('BEGIN IMMEDIATE');
    try {
      const initial: Record<string, string> = {
        user: "id IN (SELECT subject_id FROM authorization_permission_set_assignments WHERE permission_set_key='root') AND email='admin@example.test'",
        account:
          "user_id=(SELECT id FROM user WHERE email='admin@example.test') AND provider_id='credential'",
        authorization_permission_sets: "key IN ('root','member')",
        authorization_permission_set_assignments:
          "subject_id=(SELECT id FROM user WHERE email='admin@example.test') AND permission_set_key IN ('root','member')",
      };
      const repeat = !!db
        .prepare('SELECT 1 FROM user WHERE id=?')
        .get(this.values.userId);
      for (const table of this.tables) {
        if (system.has(table) || table.startsWith('__nocobase_')) continue;
        const name = '"' + table.replaceAll('"', '""') + '"';
        const where = Object.hasOwn(initial, table)
          ? ' WHERE NOT (' + initial[table] + ')'
          : '';
        const expected = this.rows.get(table);
        // Plugins write their own defaults while they start, so only the accounts and what this generator fills have to
        // be free of other records.
        if (!expected && !where) continue;
        if (repeat && expected) {
          const ids = new Set(expected.map((row) => row.id));
          for (const row of db
            .prepare('SELECT id FROM ' + name + where)
            .iterate()) {
            if (
              (typeof row.id !== 'string' && typeof row.id !== 'number') ||
              !ids.delete(row.id)
            )
              throw new Error('Unexpected test record in ' + table);
          }
          if (ids.size) throw new Error('Incomplete test data in ' + table);
        } else if (
          db.prepare('SELECT 1 FROM ' + name + where + ' LIMIT 1').get()
        )
          throw new Error('Test data requires empty business tables: ' + table);
      }
      if (!repeat)
        for (const [table, rows] of this.rows) {
          const columns = Object.keys(rows[0]);
          const insert = db.prepare(
            `INSERT INTO "${table}" (${columns.join(',')}) VALUES (${columns.map(() => '?').join(',')})`,
          );
          for (const row of rows) insert.run(...columns.map((key) => row[key]));
        }
      db.exec('COMMIT');
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }
  }
  manifest() {
    return {
      identities: this.identities,
      projects: [],
      entities: this.entities,
      counts: this.counts,
      protected: this.protected,
      bindings: {
        values: this.values,
        writes: { userId: this.values.userId },
        paths: this.values.documentId
          ? { '/api/approvalFlows/documents/*': { id: this.values.documentId } }
          : {},
      },
      declarations: [
        {
          on: ['GET /api/notificationInApp/messages'],
          access: 'own',
          reason: 'The inbox is scoped to the current session.',
        },
      ],
      authentication: {
        password: {
          method: 'POST',
          path: '/api/auth/sign-in/email',
          body: { email: '{email}', password: '{password}' },
          secretEnv: 'INITIAL_ADMIN_PASSWORD',
        },
        session: { path: '/api/auth/get-session' },
        document: { path: '/api/swagger', identity: 'admin' },
        signedInActions: [],
      },
      missing: this.missing,
    };
  }
}
