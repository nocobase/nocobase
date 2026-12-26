import { createHmac } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { createCaching } from '@nocobase/caching';
import {
  createDatabaseManager,
  createMigrator,
  type DatabaseManager,
  type MigrationSource,
} from '@nocobase/db';
import { provisionTestDatabases } from '@nocobase/app-testing/server';
import { Hono } from 'hono';
import { Auth, type AuthEnv, type AuthOptions } from '../../auth.js';
import { createAuthStorage } from '../../auth-storage.js';

export const testSecret = 'development-secret-at-least-32-characters';

export const authenticationMigrations: readonly MigrationSource[] = [
  {
    packageName: '@nocobase/app-plugin-authentication',
    directory: fileURLToPath(
      new URL('../../../database/migrations', import.meta.url),
    ),
  },
];

export interface AuthTestDatabase {
  readonly database: DatabaseManager;
  /** Closes the connection and drops the isolated database. */
  destroy(): Promise<void>;
}

/**
 * A migrated database of its own on the dialect `NOCOBASE_TEST_DB_DIALECT`
 * selects. The manager is built here rather than by `createTestDatabase`
 * because some tests choose the connection's naming strategy.
 */
export async function createAuthTestDatabase(
  naming?: {
    readonly underscored: boolean;
  },
  migrations: readonly MigrationSource[] = [],
  /**
   * Apply the migrations through this one in a batch of their own and the later ones in a second batch, so a test can
   * roll the later ones back and apply them again as an upgrade of existing data.
   */
  upgradeAfter?: string,
): Promise<AuthTestDatabase> {
  const databases = await provisionTestDatabases();
  const database = createDatabaseManager({
    default: 'main',
    connections: {
      main: {
        ...databases.connectionConfig(),
        ...(naming ? { naming } : {}),
      },
    },
  });
  const destroy = async (): Promise<void> => {
    try {
      await database.destroy();
    } finally {
      await databases.drop();
    }
  };
  try {
    const migrator = createMigrator({
      database,
      sources: [...authenticationMigrations, ...migrations],
    });
    if (upgradeAfter) await migrator.upTo(upgradeAfter);
    await migrator.latest();
  } catch (error) {
    await destroy();
    throw error;
  }
  return { database, destroy };
}

export async function createAuthFixture(
  options: Partial<Omit<AuthOptions, 'connection'>> = {},
  naming?: { readonly underscored: boolean },
  /** Migrations an application adds for the Better Auth plugins it enables, such as the `deviceCode` table. */
  migrations: readonly MigrationSource[] = [],
  /** See `createAuthTestDatabase()`. */
  upgradeAfter?: string,
) {
  const { database, destroy } = await createAuthTestDatabase(
    naming,
    migrations,
    upgradeAfter,
  );
  const caching = createCaching();
  const connection = database.connection();
  const settings = {
    baseURL: 'http://localhost/api/auth',
    secret: testSecret,
    advanced: { cookiePrefix: 'nocobase3' },
    secondaryStorage: createAuthStorage(caching),
    session: { storeSessionInDatabase: true },
    ...options,
  } satisfies Omit<AuthOptions, 'connection'>;
  const auth = new Auth({ connection, ...settings });
  const router = new Hono<AuthEnv>();
  router.on(['GET', 'POST'], '/api/auth/*', (context) =>
    auth.handler(context.req.raw),
  );
  router.get('/private', auth.required(), (context) =>
    context.json({ auth: context.get('auth') }),
  );
  router.post('/private', auth.required(), (context) =>
    context.json({ ok: true }),
  );
  router.get('/optional', auth.optional(), (context) =>
    context.json({ auth: context.get('auth') }),
  );
  router.post('/optional', auth.optional(), (context) =>
    context.json({ ok: true }),
  );
  router.post('/skipped', auth.required({ skip: () => true }), (context) =>
    context.json({ ok: true }),
  );

  async function signUp(
    input: { email?: string; username?: string; password?: string } = {},
  ) {
    const response = await router.request('/api/auth/sign-up/email', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        email: input.email ?? 'alice@example.com',
        username: input.username ?? 'Alice.Admin',
        password: input.password ?? 'correct horse battery staple',
        name: 'Alice',
      }),
    });
    return { response, cookie: response.headers.get('set-cookie') ?? '' };
  }

  return {
    auth,
    /** What the fixture built `auth` from, for `auth.reconfigure()`. */
    settings,
    connection,
    database,
    router,
    signUp,
    async dispose() {
      await auth.close();
      await caching.dispose();
      await destroy();
    },
  };
}

/** RFC 6238 with Better Auth's defaults (SHA-1, 6 digits, 30 seconds); the URI carries the secret in base32. */
export function totp(base32: string): string {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  let bits = '';
  for (const character of base32.replace(/=+$/u, '').toUpperCase())
    bits += alphabet.indexOf(character).toString(2).padStart(5, '0');
  const key = Buffer.from(
    (bits.match(/.{8}/gu) ?? []).map((byte) => Number.parseInt(byte, 2)),
  );
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30_000)));
  const hmac = createHmac('sha1', key).update(counter).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const code = (hmac.readUInt32BE(offset) & 0x7fffffff) % 1_000_000;
  return code.toString().padStart(6, '0');
}
