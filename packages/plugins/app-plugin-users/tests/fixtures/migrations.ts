import path from 'node:path';
import type { MigrationSource } from '@nocobase/db';

export const authenticationMigrations: MigrationSource = {
  packageName: '@nocobase/app-plugin-authentication',
  directory: path.resolve(
    import.meta.dirname,
    '../../../app-plugin-authentication/database/migrations',
  ),
};

export const authorizationMigrations: MigrationSource = {
  packageName: '@nocobase/app-plugin-authorization',
  directory: path.resolve(
    import.meta.dirname,
    '../../../app-plugin-authorization/database/migrations',
  ),
};

export const usersMigrations: MigrationSource = {
  packageName: '@nocobase/app-plugin-users',
  directory: path.resolve(import.meta.dirname, '../../database/migrations'),
};
