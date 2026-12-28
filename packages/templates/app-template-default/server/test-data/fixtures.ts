import type { Knex } from 'knex';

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
  private readonly rows = new Map<string, Row[]>();
  static async open(db: Knex.Transaction, database?: string) {
    if (database) {
      const {
        rows: [actual],
      } = await db.raw(
        'SELECT current_database() AS name, current_schema() AS schema',
      );
      const other = await db('pg_catalog.pg_tables')
        .whereNotIn('schemaname', [
          'public',
          'pg_catalog',
          'information_schema',
        ])
        .first('tablename');
      if (other || actual.name !== database || actual.schema !== 'public')
        throw new Error('Unexpected PostgreSQL test database');
    }
    const admin = await db('user as u')
      .join(
        'authorization_permission_set_assignments as a',
        'a.subject_id',
        'u.id',
      )
      .where({
        'u.email': 'admin@example.test',
        'a.permission_set_key': 'root',
      })
      .first('u.id', 'u.created_at');
    return new Fixtures(admin);
  }
  private constructor(admin?: { id: string; created_at: string }) {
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
  async save(db: Knex.Transaction, postgres: boolean) {
    const initial: Record<string, string> = {
      user: "id IN (SELECT subject_id FROM authorization_permission_set_assignments WHERE permission_set_key='root') AND email='admin@example.test'",
      account:
        "user_id=(SELECT id FROM \"user\" WHERE email='admin@example.test') AND provider_id='credential'",
      authorization_permission_sets: "key IN ('root','member')",
      authorization_permission_set_assignments:
        "subject_id=(SELECT id FROM \"user\" WHERE email='admin@example.test') AND permission_set_key IN ('root','member')",
    };
    const repeat = await db('user').where('id', this.values.userId).first('id');
    const tables: string[] = postgres
      ? await db('pg_catalog.pg_tables')
          .where('schemaname', 'public')
          .pluck('tablename')
      : await db('sqlite_schema').where('type', 'table').pluck('name');
    for (const table of tables) {
      if (postgres && !/^[a-z_][a-z0-9_]*$/.test(table))
        throw new Error('Unexpected table in PostgreSQL test database');
      if (system.has(table) || table.startsWith('__nocobase_')) continue;
      const expected = this.rows.get(table);
      const query = db(table);
      if (Object.hasOwn(initial, table))
        query.whereRaw('NOT (' + initial[table] + ')');
      else if (!expected && !postgres) continue;
      if (repeat && expected) {
        const ids = new Set(expected.map((row) => String(row.id)));
        for (const id of await query.pluck('id')) {
          if (!ids.delete(String(id)))
            throw new Error('Unexpected test record in ' + table);
        }
        if (ids.size) throw new Error('Incomplete test data in ' + table);
      } else if (await query.first(db.raw('1')))
        throw new Error('Test data requires empty business tables: ' + table);
    }
    if (repeat) return;
    for (const [table, rows] of this.rows) {
      const size = postgres ? 2000 : 400;
      for (let i = 0; i < rows.length; i += size)
        await db(table).insert(rows.slice(i, i + size));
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
