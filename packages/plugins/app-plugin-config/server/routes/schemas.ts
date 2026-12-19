import type {
  AppConfigItem,
  AppConfigTakesEffect,
} from '@nocobase/app-server/config';
import { z } from 'zod';

import type { AppearanceField } from '../../shared/settings.js';

/** A configuration item as the API returns it: the item, minus the store-only flags, with what the store accepts. */
type ConfigItemView = Omit<AppConfigItem, 'storeWritable' | 'stored'> & {
  readonly actions: readonly ('set' | 'reset')[];
};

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

const BaseSource = z.union([
  z.object({ source: z.literal('defaults') }),
  z.object({ source: z.literal('deployment'), sourceName: z.string() }),
]);

const ConfigItemSchema: z.ZodType<ConfigItemView> = z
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

/** The interface and appearance settings as their page reads them. */
export interface ConfigAppearanceView {
  readonly revision: string;
  readonly storeEnabled: boolean;
  readonly canManage: boolean;
  /** Whether brand images can be uploaded: the application has a default disk to store them on. */
  readonly uploadsEnabled: boolean;
  readonly items: readonly ConfigItemView[];
  /** The languages the application offers, each named in its own language. */
  readonly locales: readonly {
    readonly locale: string;
    readonly label: string;
  }[];
}

/** The settings after a change, and when the change is visible. */
interface ConfigAppearanceUpdateView extends ConfigAppearanceView {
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
  uploadsEnabled: z.boolean().meta({
    description:
      'Whether brand images can be uploaded, which needs a default disk to store them on. A path or a URL can be set either way.',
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

/** An uploaded brand image. */
export const ConfigAppearanceAssetSchema: z.ZodType<{ readonly url: string }> =
  z
    .object({
      url: z.string().meta({
        description:
          'The image as a path from the application mount point, such as `/api/config/appearance/assets/<uuid>.png`, to save as a logo or the browser tab icon.',
      }),
    })
    .meta({ ref: 'ConfigAppearanceAsset' });

// The application's own configuration declares which values it accepts and checks them on every write.
const textInput = z.string().max(100_000).nullable().optional();

export type AppearanceInput = {
  readonly revision: string;
} & {
  readonly [Field in AppearanceField]?: Field extends 'watermark'
    ? string | boolean | null
    : string | null;
};

export const AppearanceInput: z.ZodType<AppearanceInput> = z.strictObject({
  revision: z.string().min(1).meta({
    description: 'The `revision` the settings were read at.',
  }),
  title: textInput,
  favicon: textInput,
  watermark: z
    .union([z.string().max(100_000), z.boolean()])
    .nullable()
    .optional()
    .meta({
      description:
        'An image path, URL or inline image; `""` for no watermark; `true` for the NocoBase watermark, over any value config.yml gives; `false` hides it, as in earlier versions. `null` removes the stored value, returning to the value config.yml or the defaults give, the NocoBase watermark when neither sets one.',
    }),
  logoLight: textInput,
  logoDark: textInput,
  logoMark: textInput,
  logoMarkDark: textInput,
  defaultColorScheme: textInput,
  defaultTheme: textInput,
  sidebarVariant: textInput,
  systemSettingsEntry: textInput,
  personalSettingsOpenMode: textInput,
  sidebarFooterTitle: textInput,
  sidebarFooterSubtitle: textInput,
  sidebarFooterHref: textInput,
  defaultLocale: z.string().min(1).max(64).nullable().optional().meta({
    description: 'One of `locales`, or `null` to remove the stored value.',
  }),
});
