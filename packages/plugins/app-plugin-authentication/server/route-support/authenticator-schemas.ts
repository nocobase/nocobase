import { z } from 'zod';

import type {
  AuthenticatorChange,
  AuthenticatorCreateInput,
  AuthenticatorFieldView,
  AuthenticatorListMeta,
  AuthenticatorTestInput,
  AuthenticatorTestOutcome,
  AuthenticatorUpdateInput,
  AuthenticatorView,
  SignInEntryView,
} from '../../shared/authenticators.js';
import {
  AUTHENTICATOR_NAME_PATTERN,
  RESERVED_AUTHENTICATOR_NAMES,
} from '../authenticators/compile.js';

const RevisionSchema = z.string().min(1).meta({
  description:
    '`meta.configuration.revision` as it was read; a change saved over an older revision is refused.',
});

const NameSchema = z
  .string()
  .regex(new RegExp(AUTHENTICATOR_NAME_PATTERN, 'u'))
  .refine((name) => !RESERVED_AUTHENTICATOR_NAMES.includes(name), {
    message: 'This name is reserved.',
  })
  .meta({
    description:
      'At most 32 lowercase letters, digits and hyphens, starting with a letter. An OAuth or OIDC authenticator uses it in its callback URL.',
  });

const ValuesSchema = z
  .record(z.string(), z.unknown())
  .refine((values) => !('type' in values) && !('enabled' in values), {
    message: 'type and enabled are not settings of an authenticator.',
  })
  .meta({
    description:
      "The settings of the authenticator's type, by field path nested as objects. A secret that is empty or left out keeps the saved one.",
  });

const ConfiguredNameSchema = z.string().min(1).max(64);

export const AuthenticatorParamsSchema: z.ZodObject<{
  name: z.ZodString;
}> = z.object({ name: ConfiguredNameSchema });

/** A connection test may name an authenticator that is not saved yet, but not one that never could be. */
export const AuthenticatorTestParamsSchema: z.ZodType<{
  readonly name: string;
}> = z.object({ name: NameSchema });

export const AuthenticatorDeleteQuerySchema: z.ZodObject<{
  revision: z.ZodString;
}> = z.object({ revision: RevisionSchema });

const FieldSchema: z.ZodType<AuthenticatorFieldView> = z
  .object({
    path: z.string(),
    type: z.enum(['string', 'number', 'boolean', 'array']),
    label: z.string(),
    description: z.string().optional(),
    required: z.boolean(),
    secret: z.boolean(),
    default: z.unknown().optional(),
    placeholder: z.string().optional(),
    advanced: z.boolean().optional().meta({
      description:
        'Whether the form keeps it under collapsed advanced settings.',
    }),
    options: z
      .array(z.object({ value: z.string(), label: z.string() }))
      .optional(),
  })
  .meta({ ref: 'AuthenticationAuthenticatorField' });

export const AuthenticatorSchema: z.ZodType<AuthenticatorView> = z
  .object({
    name: z.string(),
    type: z.string(),
    typeLabel: z.string(),
    enabled: z.boolean(),
    status: z.enum(['active', 'disabled', 'error']).meta({
      description:
        'What the running application does with it; `error` when it is left out.',
    }),
    diagnostic: z.string().nullable().meta({
      description: 'Why it is left out, without any secret.',
    }),
    source: z.enum(['env', 'store', 'file', 'code']).meta({
      description:
        'Where it is defined: an environment variable, added at runtime, `config.yml`, or the application code.',
    }),
    deletable: z.boolean(),
    restorable: z.boolean().meta({
      description: 'Whether saved values cover the ones the deployment gives.',
    }),
    values: z.record(z.string(), z.unknown()),
    secrets: z.record(z.string(), z.boolean()).meta({
      description: 'Whether each secret is set, by field path.',
    }),
    readonlyFields: z.array(z.string()),
    callbackHints: z.array(z.object({ label: z.string(), value: z.string() })),
    linkedAccountCount: z.number().int(),
    usedBy: z.array(
      z.object({ section: z.string(), name: z.string(), label: z.string() }),
    ),
    testable: z.boolean(),
  })
  .meta({
    ref: 'AuthenticationAuthenticator',
    description:
      'An entry of `auth.authenticators`. Never holds a secret, only whether each is set.',
  });

export const AuthenticatorListMetaSchema: z.ZodType<AuthenticatorListMeta> = z
  .object({
    total: z.number().int(),
    authenticatorTypes: z.array(
      z.object({
        type: z.string(),
        label: z.string(),
        multiple: z.boolean(),
        addable: z.boolean(),
        testable: z.boolean(),
        identityFields: z.array(z.string()),
        fields: z.array(FieldSchema),
      }),
    ),
    configuration: z.object({
      revision: z.string(),
      storeEnabled: z.boolean(),
      canConfigure: z.boolean(),
    }),
  })
  .meta({ ref: 'AuthenticationAuthenticatorsMeta' });

/** The body of `POST /api/authentication/settings/authenticators`. */
export const AuthenticatorCreateSchema: z.ZodType<AuthenticatorCreateInput> = z
  .strictObject({
    revision: RevisionSchema,
    name: NameSchema,
    type: z.string().min(1),
    enabled: z.boolean().optional(),
    values: ValuesSchema.optional(),
  })
  .meta({ ref: 'AuthenticationAuthenticatorCreate' });

/** The body of `PATCH /api/authentication/settings/authenticators/:name`. */
export const AuthenticatorUpdateSchema: z.ZodType<AuthenticatorUpdateInput> = z
  .strictObject({
    revision: RevisionSchema,
    enabled: z.boolean().optional(),
    values: ValuesSchema.optional(),
    restore: z.boolean().optional().meta({
      description:
        'Removes every saved value, back to what the deployment defines. Not together with `enabled` or `values`.',
    }),
    confirmIdentityChange: z.boolean().optional().meta({
      description:
        'Confirms changing a setting that decides which account a person is, while accounts are linked.',
    }),
  })
  .refine(
    ({ restore, enabled, values }) =>
      !restore || (enabled === undefined && values === undefined),
    { message: 'restore cannot be combined with enabled or values.' },
  )
  .meta({ ref: 'AuthenticationAuthenticatorUpdate' });

/** The body of `POST /api/authentication/settings/authenticators/:name/test`. */
export const AuthenticatorTestSchema: z.ZodType<AuthenticatorTestInput> = z
  .strictObject({
    type: z.string().min(1).optional().meta({
      description: 'The type of an authenticator that is not saved yet.',
    }),
    values: ValuesSchema.optional(),
  })
  .meta({ ref: 'AuthenticationAuthenticatorTest' });

export const AuthenticatorChangeSchema: z.ZodType<AuthenticatorChange> = z
  .object({
    takesEffect: z.enum(['now', 'shadowed']).meta({
      description:
        '`now` for the next request, or `shadowed` while an environment variable keeps a value in use.',
    }),
    hint: z.string().optional(),
    shadowed: z.array(z.string()),
    status: z.enum(['active', 'disabled', 'error']).nullable().meta({
      description:
        "The authenticator's state after the change; `null` once it is deleted.",
    }),
  })
  .meta({ ref: 'AuthenticationAuthenticatorChange' });

export const AuthenticatorTestOutcomeSchema: z.ZodType<AuthenticatorTestOutcome> =
  z
    .discriminatedUnion('ok', [
      z.object({ ok: z.literal(true), message: z.string().optional() }),
      z.object({ ok: z.literal(false), code: z.string(), message: z.string() }),
    ])
    .meta({ ref: 'AuthenticationAuthenticatorTestOutcome' });

export const SignInEntrySchema: z.ZodType<SignInEntryView> = z
  .object({
    name: z.string(),
    type: z.string(),
    provider: z.string().optional().meta({
      description: 'What a sign-in names; the `name` unless set.',
    }),
    label: z.string(),
    mode: z.enum(['form', 'button']),
    inApp: z.looseObject({ enabled: z.boolean() }).optional().meta({
      description:
        "Public values for signing in without a click inside the provider's own app.",
    }),
  })
  .meta({ ref: 'AuthenticationSignInEntry' });

export const SignInEntriesMetaSchema: z.ZodObject<{ total: z.ZodNumber }> =
  z.object({ total: z.number().int() });
