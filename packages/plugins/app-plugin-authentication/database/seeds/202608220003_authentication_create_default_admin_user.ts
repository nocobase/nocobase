import { defineSeed, type SeedDefinition } from '@nocobase/db';
import { KNOWN_EXAMPLE_PLACEHOLDERS } from '@nocobase/app-server/config';
import { hashPassword } from 'better-auth/crypto';

/** Better Auth's own defaults for `auth.emailAndPassword.{min,max}PasswordLength`. */
const DEFAULT_MIN_PASSWORD_LENGTH = 8;
const DEFAULT_MAX_PASSWORD_LENGTH = 128;

const seed: SeedDefinition = defineSeed({
  name: '202608220003_authentication_create_default_admin_user',
  async run({ query, config }) {
    const existingUser = await query
      .selectFrom('user')
      .select('id')
      .limit(1)
      .executeTakeFirst();
    if (existingUser) return;
    const initialAdmin = config.get<unknown>('users.initialAdmin');
    const production = process.env.NODE_ENV === 'production';
    // A production installation never gets the documented default administrator: anyone could sign in with it.
    if (production && initialAdmin === undefined)
      throw new Error(
        'users.initialAdmin is required in production: set users.initialAdmin.password in config.yml, or INITIAL_ADMIN_PASSWORD, before the first start.',
      );
    const credentials =
      initialAdmin === undefined
        ? {
            username: 'nocobase',
            email: 'admin@nocobase.com',
            password: 'admin123',
          }
        : initialAdmin;
    if (
      !credentials ||
      typeof credentials !== 'object' ||
      Array.isArray(credentials)
    ) {
      throw new Error('users.initialAdmin must be an object.');
    }
    const {
      username = 'nocobase',
      email = 'admin@nocobase.com',
      password,
    } = credentials as Record<string, unknown>;
    if (
      typeof username !== 'string' ||
      !/^[a-zA-Z0-9_.]{3,30}$/.test(username)
    ) {
      throw new Error(
        'users.initialAdmin.username must contain 3–30 letters, digits, underscores or dots.',
      );
    }
    if (
      typeof email !== 'string' ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ) {
      throw new Error(
        'users.initialAdmin.email must be a valid email address.',
      );
    }
    if (typeof password !== 'string' || password.trim().length === 0) {
      throw new Error(
        'users.initialAdmin.password is required when users.initialAdmin is configured.',
      );
    }
    if (production && KNOWN_EXAMPLE_PLACEHOLDERS.includes(password.trim())) {
      throw new Error(
        'users.initialAdmin.password is still the example password from config.example.yml. Replace it with a password of your own before the first start in production.',
      );
    }
    const minLength = positiveLength(
      config.get<unknown>('auth.emailAndPassword.minPasswordLength'),
      DEFAULT_MIN_PASSWORD_LENGTH,
    );
    const maxLength = positiveLength(
      config.get<unknown>('auth.emailAndPassword.maxPasswordLength'),
      DEFAULT_MAX_PASSWORD_LENGTH,
    );
    if (password.length < minLength || password.length > maxLength) {
      throw new Error(
        `users.initialAdmin.password must be ${minLength} to ${maxLength} characters long, as auth.emailAndPassword requires.`,
      );
    }
    const now = new Date();
    const userId = crypto.randomUUID();
    const passwordHash = await hashPassword(password);
    await query
      .insertInto('user')
      .values({
        id: userId,
        name: 'Super Admin',
        username: username.toLowerCase(),
        email: email.toLowerCase(),
        emailVerified: true,
        createdAt: now,
        updatedAt: now,
      })
      .execute();
    await query
      .insertInto('account')
      .values({
        id: crypto.randomUUID(),
        accountId: userId,
        providerId: 'credential',
        userId,
        password: passwordHash,
        createdAt: now,
        updatedAt: now,
      })
      .execute();
  },
});

function positiveLength(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isInteger(value) && value > 0
    ? value
    : fallback;
}

export default seed;
