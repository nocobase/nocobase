import type {
  AppConfigItem,
  ConfigNamedEntryField,
  ConfigNamedEntryVariant,
  ConfigNamedEntryGroup,
  ConfigSectionMeta,
  AppConfigRevisions,
  AppConfigTakesEffect,
  AppConfigWarning,
  ConfigClusterStatus,
  ConfigNodeView,
} from '@nocobase/app-server/config';
import { z } from 'zod';

import type { AppearanceField } from '../../shared/settings.js';

/** A configuration item as the API returns it: the item, minus the store-only flags, with what the store accepts. */
export type ConfigItemView = Omit<AppConfigItem, 'storeWritable' | 'stored'> & {
  readonly actions: readonly ('set' | 'reset')[];
};

export type ConfigSectionMetaView = ConfigSectionMeta;
export type ConfigNamedEntryFieldView = ConfigNamedEntryField;
export type ConfigNamedEntryVariantView = ConfigNamedEntryVariant;
export type ConfigNamedEntryGroupView = ConfigNamedEntryGroup;

/** `meta` of `GET /api/config`: the list is bounded, so it is not paged. */
export interface ConfigListMeta {
  readonly total: number;
  readonly revision: AppConfigRevisions;
  readonly sections: readonly ConfigSectionMetaView[];
  readonly namedEntries: readonly ConfigNamedEntryGroupView[];
  readonly status: {
    readonly store: {
      readonly name: string;
      readonly shared: boolean;
      readonly sealed: boolean;
    };
    readonly pendingRestart: readonly string[];
    readonly pendingRestartAll: readonly string[];
    readonly errors: readonly {
      readonly path: string;
      readonly message: string;
    }[];
    readonly warnings: readonly AppConfigWarning[];
  };
}

const status = [
  'default',
  'customized',
  'pendingRestart',
  'lockedByEnv',
  'readonly',
] as const;

const readonlyReasons = [
  'bootstrap',
  'notWritable',
  'locked',
  'variantKey',
  'unknownPath',
  'storeDisabled',
  'shadowedByEnv',
] as const;

export const ConfigListQuery: z.ZodObject<{
  section: z.ZodOptional<
    z.ZodUnion<readonly [z.ZodString, z.ZodArray<z.ZodString>]>
  >;
  path: z.ZodOptional<
    z.ZodUnion<readonly [z.ZodString, z.ZodArray<z.ZodString>]>
  >;
  editable: z.ZodOptional<z.ZodEnum<{ true: 'true'; false: 'false' }>>;
  status: z.ZodOptional<z.ZodEnum<{ [K in (typeof status)[number]]: K }>>;
}> = z.object({
  section: z
    .union([z.string(), z.array(z.string())])
    .optional()
    .meta({
      description:
        'A top-level section such as `logging`; repeat it for several.',
    }),
  path: z
    .union([z.string(), z.array(z.string())])
    .optional()
    .meta({
      description:
        'A dotted path; an item at it or below it is listed. Repeat it for several.',
    }),
  editable: z.enum(['true', 'false']).optional().meta({
    description:
      'Only items a store write can (`true`) or cannot (`false`) change.',
  }),
  status: z.enum(status).optional().meta({
    description: 'Only items in this state, such as `customized`.',
  }),
});

const Warning: z.ZodType<AppConfigWarning> = z
  .object({
    level: z.literal('warning'),
    code: z.string().optional(),
    path: z.string(),
    message: z.string(),
    fix: z.string().optional(),
  })
  .meta({ ref: 'ConfigWarning' });

const BaseSource = z.union([
  z.object({ source: z.literal('defaults') }),
  z.object({ source: z.literal('deployment'), sourceName: z.string() }),
]);

export const ConfigItemSchema: z.ZodType<ConfigItemView> = z
  .object({
    path: z.string(),
    type: z
      .enum(['string', 'number', 'boolean', 'null', 'array', 'object'])
      .meta({
        description:
          '`object` is a mapping masked as a whole, because its keys may themselves be credentials.',
      }),
    value: z.unknown().meta({
      description:
        'The value the running instance uses; secrets and credentials are `[redacted]`.',
    }),
    pendingValue: z.unknown().optional().meta({
      description:
        'The value after a restart, while the item waits for one; redacted alike.',
    }),
    source: z.enum(['defaults', 'deployment', 'store', 'env', 'runtime']),
    sourceName: z.string().optional().meta({
      description: 'The deployment source, such as `config.yml`.',
    }),
    variable: z.string().optional().meta({
      description:
        'The environment variable that supplies the value, or `hostedPolicy` when the Host logging policy does.',
    }),
    storeValue: z.unknown().optional().meta({
      description: 'The stored value a higher layer hides, redacted alike.',
    }),
    shadowedBy: z.string().optional(),
    baseValue: z.unknown().optional().meta({
      description:
        'The value without the store, which resetting the stored value returns to.',
    }),
    baseSource: BaseSource.optional(),
    editable: z.boolean(),
    readonlyReason: z.enum(readonlyReasons).optional(),
    apply: z.enum(['live', 'restart', 'restart-all']),
    secret: z.boolean(),
    enum: z.array(z.unknown()).optional().meta({
      description:
        'Allowed scalar values declared for this field, when the server knows a fixed set of choices.',
    }),
    status: z.enum(status),
    actions: z.array(z.enum(['set', 'reset'])).meta({
      description:
        'Store operations the setting accepts, empty without `manage`: `set` writes a value, `reset` removes the stored value.',
    }),
  })
  .meta({ ref: 'ConfigItem' });

const Revisions: z.ZodType<AppConfigRevisions> = z
  .object({
    store: z.string(),
    deployment: z.string().meta({
      description: 'A hash of the deployment sources.',
    }),
    env: z.string().meta({ description: 'A hash of the environment layer.' }),
  })
  .meta({ ref: 'ConfigRevisions' });

const NamedEntryField: z.ZodType<ConfigNamedEntryFieldView> = z
  .object({
    path: z.string().meta({
      description: 'Field path relative to an entry, such as imap.port.',
    }),
    type: z.enum(['string', 'number', 'boolean', 'array', 'object']),
    required: z.boolean().optional(),
    secret: z.boolean().optional(),
    enum: z.array(z.unknown()).optional(),
    default: z.unknown().optional(),
    advanced: z.boolean().optional(),
    references: z
      .string()
      .optional()
      .meta({ description: 'Path of the named group this field selects.' }),
  })
  .meta({ ref: 'ConfigNamedEntryField' });

const NamedEntryGroup: z.ZodType<ConfigNamedEntryGroupView> = z
  .object({
    path: z.string().meta({
      description: 'Group path without the entry name, such as drive.disks.',
    }),
    section: z.string(),
    keyPattern: z.string().optional(),
    reserved: z.array(z.string()),
    protected: z.array(z.string()),
    discriminator: z.string(),
    writable: z.boolean(),
    readonlyReason: z.enum(readonlyReasons).optional(),
    apply: z.enum(['live', 'restart', 'restart-all']),
    variants: z.record(
      z.string(),
      z.object({
        hasSecret: z.boolean().meta({
          description:
            'The variant accepts secret fields. They may be optional.',
        }),
        fields: z.array(NamedEntryField),
      }),
    ),
  })
  .meta({ ref: 'ConfigNamedEntryGroup' });

export const ConfigListMetaSchema: z.ZodType<ConfigListMeta> = z
  .object({
    total: z.number().int(),
    revision: Revisions,
    sections: z.array(
      z.object({ section: z.string(), bootstrap: z.boolean() }),
    ),
    namedEntries: z.array(NamedEntryGroup),
    status: z.object({
      store: z.object({
        name: z.string(),
        shared: z.boolean(),
        sealed: z.boolean().meta({
          description:
            'Whether application secrets keys are ready to seal credentials.',
        }),
      }),
      pendingRestart: z.array(z.string()),
      pendingRestartAll: z.array(z.string()),
      errors: z.array(z.object({ path: z.string(), message: z.string() })),
      warnings: z.array(Warning),
    }),
  })
  .meta({ ref: 'ConfigListMeta' });

const Node: z.ZodType<ConfigNodeView> = z
  .object({
    nodeId: z.string(),
    online: z.boolean().meta({
      description: 'A heartbeat within the last three minutes.',
    }),
    applied: z.boolean().meta({
      description: 'The node runs the latest store revision.',
    }),
    storeRevision: z.string(),
    deploymentRevision: z.string(),
    envRevision: z.string(),
    pendingRestart: z.array(z.string()),
    pendingRestartAll: z.array(z.string()),
    shadowed: z.array(z.string()),
    errors: z.array(z.object({ reason: z.string(), path: z.string() })),
    startedAt: z.string(),
    reconciledAt: z.string(),
    heartbeatAt: z.string(),
  })
  .meta({ ref: 'ConfigNode' });

export const ConfigStatusSchema: z.ZodType<ConfigClusterStatus> = z
  .object({
    storeRevision: z.string(),
    notifier: z.object({
      adapter: z.string(),
      sharing: z.enum(['local', 'shared', 'unknown']),
    }),
    nodes: z.object({
      total: z.number().int(),
      online: z.number().int(),
      applied: z.number().int(),
      pendingRestart: z.number().int(),
      errors: z.number().int(),
    }),
    deploymentRevisionDiverged: z.boolean(),
    envRevisionDiverged: z.boolean(),
    items: z.array(Node),
    warnings: z.array(z.object({ code: z.string(), message: z.string() })),
  })
  .meta({ ref: 'ConfigStatus' });

/** The interface and appearance settings as their page reads them. */
export interface ConfigAppearanceView {
  readonly revision: string;
  readonly storeEnabled: boolean;
  readonly canManage: boolean;
  readonly items: readonly ConfigItemView[];
  /** The languages the application offers, each named in its own language. */
  readonly locales: readonly {
    readonly locale: string;
    readonly label: string;
  }[];
}

/** The settings after a change, and when the change is visible. */
export interface ConfigAppearanceUpdateView extends ConfigAppearanceView {
  readonly takesEffect: AppConfigTakesEffect;
  readonly hint: string;
}

const appearanceShape = {
  revision: z.string().meta({
    description: 'The store revision to send back with a change.',
  }),
  storeEnabled: z.boolean().meta({
    description:
      'Whether the application has a configuration store; without one nothing can be changed here.',
  }),
  canManage: z.boolean().meta({
    description: 'Whether the caller may change these settings.',
  }),
  items: z.array(ConfigItemSchema),
  locales: z
    .array(z.object({ locale: z.string(), label: z.string() }))
    .meta({ description: 'The languages the application offers.' }),
};

export const ConfigAppearanceSchema: z.ZodType<ConfigAppearanceView> = z
  .object(appearanceShape)
  .meta({ ref: 'ConfigAppearance' });
export const ConfigAppearanceUpdateSchema: z.ZodType<ConfigAppearanceUpdateView> =
  z
    .object({
      ...appearanceShape,
      takesEffect: z.enum(['now', 'restart', 'restartAll', 'shadowed']).meta({
        description:
          '`now` for the next page load, after a restart, or never while an environment variable sets the value.',
      }),
      hint: z.string(),
    })
    .meta({ ref: 'ConfigAppearanceUpdate' });

// The application's own configuration declares which values it accepts and checks them on every write.
const textInput = z.string().max(100_000).nullable().optional();

export type AppearanceInput = {
  readonly revision: string;
} & {
  readonly [Field in AppearanceField]?: Field extends 'watermark'
    ? boolean | null
    : string | null;
};

export const AppearanceInput: z.ZodType<AppearanceInput> = z.strictObject({
  revision: z.string().min(1).meta({
    description: 'The `revision` the settings were read at.',
  }),
  title: textInput,
  favicon: textInput,
  watermark: z.boolean().nullable().optional(),
  logoLight: textInput,
  logoDark: textInput,
  logoMark: textInput,
  logoMarkDark: textInput,
  defaultColorScheme: textInput,
  defaultTheme: textInput,
  sidebarVariant: textInput,
  settingsMenuStyle: textInput,
  systemSettingsEntry: textInput,
  personalSettingsOpenMode: textInput,
  sidebarFooterTitle: textInput,
  sidebarFooterSubtitle: textInput,
  sidebarFooterHref: textInput,
  defaultLocale: z.string().min(1).max(64).nullable().optional().meta({
    description: 'One of `locales`, or `null` to remove the stored value.',
  }),
});
