import { z } from 'zod';

import type {
  LdapConnectionTestResult,
  LdapSettingsView,
} from '../../shared/types.js';

const ParamsSchema = z
  .record(z.string(), z.union([z.string(), z.number()]))
  .meta({ description: 'Safe values the translated text is filled with.' });

export const LdapSettingsSchema: z.ZodType<LdapSettingsView> = z
  .object({
    enabled: z.boolean(),
    endpointInstalled: z.boolean().meta({
      description:
        'Whether the application’s `auth.plugins` holds this application’s `ldap(runtime)`, so `POST /api/auth/sign-in/ldap` is served.',
    }),
    labels: z
      .record(z.string(), z.string())
      .nullable()
      .meta({ description: 'The name of the method by locale.' }),
    label: z
      .string()
      .nullable()
      .meta({ description: 'The name of the method on the sign-in page.' }),
    directoryType: z.enum(['activeDirectory', 'openldap']),
    providerId: z.string().meta({
      description:
        'The `account.providerId` that links users to the directory.',
    }),
    urls: z.array(z.string()).meta({
      description:
        'The servers as scheme, host and port; an invalid URL shows as a numbered placeholder.',
    }),
    startTls: z.boolean(),
    allowInsecureTransport: z.boolean(),
    tls: z.object({
      caConfigured: z.boolean(),
      clientCertificateConfigured: z.boolean().meta({
        description:
          'Whether a client certificate and its key are configured; the key and its passphrase are never returned.',
      }),
      rejectUnauthorized: z.boolean(),
      serverName: z.string().nullable(),
    }),
    connectTimeout: z.number().int(),
    timeout: z.number().int(),
    deadline: z.number().int(),
    bindDn: z.string().nullable(),
    bindPasswordConfigured: z.boolean().meta({
      description: 'Whether a bind password is set; it is never returned.',
    }),
    userSearch: z.object({
      base: z.string(),
      filter: z.string(),
      scope: z.enum(['sub', 'one']),
    }),
    userDnTemplate: z.string().nullable(),
    attributes: z.object({
      id: z.enum(['objectGUID', 'entryUUID']),
      username: z.string(),
      email: z.string(),
      name: z.string(),
      phone: z.string().nullable(),
    }),
    users: z.object({
      autoCreate: z.boolean(),
      linkExistingBy: z.array(z.enum(['username', 'email'])),
      syncName: z.boolean(),
      syncEmail: z.boolean(),
      defaultPermissionSets: z.array(z.string()),
    }),
    groups: z.object({
      mode: z.enum(['memberOf', 'search', 'none']),
      attribute: z.string(),
      nested: z.boolean(),
      searchBase: z.string().nullable(),
      searchFilter: z.string(),
      matchByName: z.boolean(),
      mappings: z.array(
        z.object({ group: z.string(), permissionSets: z.array(z.string()) }),
      ),
    }),
    permissionSets: z.array(
      z.object({
        key: z.string(),
        title: z
          .union([z.string(), z.object({ key: z.string(), ns: z.string() })])
          .nullable(),
        exists: z.boolean(),
      }),
    ),
    issues: z.array(
      z.object({
        level: z.enum(['error', 'warning']),
        path: z.string(),
        code: z.string(),
        params: ParamsSchema,
        message: z.string(),
      }),
    ),
  })
  .meta({
    ref: 'AuthLdapSettings',
    description:
      'The effective LDAP settings with defaults applied, without the bind password.',
  });

const TEST_STAGES = [
  'config',
  'dns',
  'connect',
  'tls',
  'bind',
  'search',
  'groups',
] as const;

export const LdapConnectionTestResultSchema: z.ZodType<LdapConnectionTestResult> =
  z
    .object({
      ok: z.boolean(),
      url: z.string().nullable().meta({
        description: 'The sanitized URL of the server the test reached.',
      }),
      stages: z.array(
        z.object({
          stage: z.enum(TEST_STAGES),
          status: z.enum(['ok', 'failed', 'skipped']),
          code: z.string(),
          params: ParamsSchema,
          message: z.string(),
        }),
      ),
      groups: z
        .array(
          z.object({
            dn: z.string(),
            permissionSets: z.array(z.string()),
          }),
        )
        .nullable()
        .meta({
          description:
            'With a user name: the user’s groups and the permission sets each would give.',
        }),
    })
    .meta({
      ref: 'AuthLdapConnectionTestResult',
      description: 'Each step of the connection test, in order.',
    });

export const LdapConnectionTestInputSchema: z.ZodObject<{
  username: z.ZodOptional<z.ZodString>;
}> = z.strictObject({
  username: z.string().trim().max(256).optional().meta({
    description:
      'A directory user name to look up with the user search filter, or with userDnTemplate to read the entry it names. No password is sent and nobody signs in.',
  }),
});
