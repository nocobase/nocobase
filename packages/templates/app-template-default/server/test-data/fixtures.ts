import type { Knex } from 'knex';

export const dates = {
  created_at: '2026-01-01T00:00:00.000',
  updated_at: '2026-01-01T00:00:00.000',
};
type Admin = { id: string; created_at: string | Date };
type Row = Record<string, string | number | null>;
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
    actionKey:
      'No department member action is registered in the default template.',
    token: 'Create a fresh invitation for each redemption.',
  };
  readonly entities: Record<string, Row[]> = {};
  readonly counts: Record<string, number> = {};
  private readonly rows = new Map<string, Row[]>();
  static async open(db: Knex.Transaction, database?: string) {
    if (database) {
      const {
        rows: [actual],
      } = await db.raw<{ rows: [{ name: string; schema: string }] }>(
        'SELECT current_database() AS name, current_schema() AS schema',
      );
      const other = await db<{ schemaname: string; tablename: string }>(
        'pg_catalog.pg_tables',
      )
        .whereNotIn('schemaname', [
          'public',
          'pg_catalog',
          'information_schema',
        ])
        .first('tablename');
      if (other || actual.name !== database || actual.schema !== 'public')
        throw new Error('Unexpected PostgreSQL test database');
    }
    const admin = await db<Admin>('user as u')
      .join(
        'authorization_permission_set_assignments as a',
        'a.subject_id',
        'u.id',
      )
      .where({
        'u.email': 'admin@example.test',
        'a.permission_set_key': 'root',
      })
      .first<Admin>('u.id', 'u.created_at');
    return new Fixtures(admin);
  }
  private constructor(admin?: Admin) {
    if (!admin)
      throw new Error(
        'Initialize the isolated database with INITIAL_ADMIN_EMAIL=admin@example.test',
      );
    this.admin = String(admin.id);
    this.initializedAt =
      admin.created_at instanceof Date
        ? admin.created_at.toISOString()
        : admin.created_at;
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
    const repeat = await db<Admin>('user')
      .where('id', this.values.userId)
      .first('id');
    const tables = new Set([...Object.keys(initial), ...this.rows.keys()]);
    for (const table of tables) {
      const expected = this.rows.get(table);
      const query = db(table);
      if (Object.hasOwn(initial, table))
        query.whereRaw('NOT (' + initial[table] + ')');
      // Plugins install their own skills and versions during startup.
      if (expected && (table === 'ag_skills' || table === 'ag_skill_versions'))
        query.whereIn(
          'id',
          expected.map((row) => String(row.id)),
        );
      if (repeat && expected) {
        const primary =
          table === 'api_key_system_keys'
            ? 'identity_id'
            : table === 'ag_model_services'
              ? 'name'
              : 'id';
        const ids = new Set(expected.map((row) => String(row[primary])));
        for (const id of await query.pluck(primary)) {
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
