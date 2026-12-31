import { createHash } from 'node:crypto';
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

const primaryKeys: Record<string, string> = {
  ag_skill_blobs: 'hash',
  api_key_system_keys: 'identity_id',
  ag_model_services: 'name',
  mail_message_folders: 'message_id',
};
export class Fixtures {
  readonly admin: string;
  readonly initializedAt: string;
  readonly identities: Identity[] = [];
  readonly protected: ProtectedRecord[] = [];
  readonly values: Record<string, string | number> = {
    key: 'root',
    page: 1,
  };
  readonly missing: Record<string, string> = {
    actionKey:
      'No department member action is registered in the default template.',
    token: 'Create a fresh invitation for each redemption.',
  };
  readonly entities: Record<string, Row[]> = {};
  readonly counts: Record<string, number> = {};
  readonly samples: Record<string, { parameters: Row }> = {};
  readonly paths: Record<string, Row> = {
    '/settings/department/:page': { page: 'members' },
    '/settings/roles/:key/edit': { key: 'root' },
  };
  readonly files = new Map<string, Buffer>();
  skillFile() {
    const bytes = Buffer.from('Fixture skill notes.\n');
    const hash = createHash('sha256').update(bytes).digest('hex');
    this.files.set('skills/blobs/' + hash, bytes);
    this.add(
      'ag_skill_blobs',
      {
        hash,
        size: bytes.length,
        text: 1,
        created_at: dates.created_at,
        last_used_at: this.initializedAt,
      },
      { hash },
    );
    this.values.path = 'notes.md';
    return {
      path: 'notes.md',
      blobHash: hash,
      size: bytes.length,
      text: true,
      executable: false,
    };
  }
  protectPersonal(
    entity: string,
    id: string | number,
    marker: string,
    readBack: string,
  ) {
    this.protected.push({
      entity,
      id,
      markers: [marker],
      read: ['admin'],
      write: ['admin'],
      readBack,
      boundary: 'personal',
    });
  }
  assets() {
    const file = '00000000-0000-4000-8000-000000000144.png';
    this.values.file = file;
    this.entities.appearanceAssets = [{ file }];
    this.files.set(
      'appearance/' + file,
      Buffer.from(
        'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
        'base64',
      ),
    );
    const id = '00000000-0000-4000-8000-000000000145';
    const conversationId = String(this.values.conversationId);
    this.values.attachmentId = id;
    const text = 'Protected chat attachment';
    this.protectPersonal(
      'ag_chat_attachments',
      id,
      text,
      '/api/agents/chatAttachments/' + id + '/content',
    );
    this.add(
      'ag_chat_attachments',
      {
        ...this.attachment(id, text),
        uploader_id: this.admin,
        conversation_id: conversationId,
        message_id: conversationId + '-welcome',
      },
      { id, conversationId },
    );
  }
  attachment(id: string, text: string) {
    const key = 'fixture-files/' + id + '.txt',
      bytes = Buffer.from(text);
    this.files.set(key, bytes);
    return {
      id,
      key,
      disk: 'local',
      filename: 'example.txt',
      ext: 'txt',
      mime_type: 'text/plain',
      size: bytes.length,
      ...dates,
    };
  }
  private readonly rows = new Map<string, Row[]>();
  static async open(db: Knex.Transaction, grants: string[], database?: string) {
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
    return new Fixtures(grants, admin);
  }
  private constructor(grants: string[], admin?: Admin) {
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
      grants,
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
      const primary = primaryKeys[table] ?? 'id';
      // Plugins install their own skills, files and versions during startup.
      if (
        expected &&
        ['ag_skills', 'ag_skill_versions', 'ag_skill_blobs'].includes(table)
      )
        query.whereIn(
          primary,
          expected.map((row) => String(row[primary])),
        );
      if (repeat && expected) {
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
        paths: this.paths,
        samples: this.samples,
      },
      declarations: [
        {
          on: [
            'GET /api/notifications/templates',
            'GET /api/notifications/templates/{templateId}',
            'POST /api/notifications/templates/{templateId}/preview',
            'GET /api/notifications/dispatches',
            'GET /api/notifications/dispatches/{dispatchId}',
          ],
          access: 'notification/read',
          reason: 'Notification settings read grant.',
        },
        {
          on: [
            'PUT /api/notifications/templates/{templateId}',
            'DELETE /api/notifications/templates/{templateId}',
          ],
          access: 'notification/manage',
          reason: 'Notification settings manage grant.',
        },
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
