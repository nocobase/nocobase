/**
 * `@nocobase/app-client/config`: the extension contract of System settings › Application configuration, mirroring
 * `@nocobase/app-server/config`. The configuration plugin binds the registry, renders the page and supplies
 * `props.ui`. These helpers register forms in boot() without importing that plugin or its UI.
 *
 * ```ts
 * // In defineClientPlugin({ serviceProviders: [AgentsConfigFormsProvider], ... }).
 * const AgentsConfigFormsProvider = defineConfigFormsProvider('@nocobase/app-plugin-agents/config-forms', {
 *   sections: [{ section: 'agents', category: 'business' }],
 * });
 * ```
 *
 * In an existing provider, save the cleanup returned by `registerConfigForms(this.app.container, forms)`
 * in `boot()` and call it in `shutdown()`.
 */
import {
  createServiceToken,
  ServiceProvider,
  type ServiceContainer,
  type ServiceToken,
} from '@nocobase/service-provider';
import type { ComponentType, ReactNode } from 'react';

import type { ClientApplication } from './application.js';
import type { ClientServiceProviderConstructor } from './plugins.js';

export {
  defineAppConfig,
  defaultAppConfigs,
  type AppConfigFactory,
  type AppClientConfig,
  type AppClientConfigMap,
  type AppClientConfigValue,
  type AppClientPublicConfig,
} from './config.js';
export type {
  PublicAppConfig,
  PublicConfigPath,
  PublicConfigValue,
} from './public-config.js';

// ---------------------------------------------------------------------------------------------------------------------
// What `GET /api/config` returns, as the page and custom forms read it.
// ---------------------------------------------------------------------------------------------------------------------

export type ConfigItemType =
  'string' | 'number' | 'boolean' | 'null' | 'array' | 'object';

export type ConfigReadonlyReason =
  | 'bootstrap'
  | 'notWritable'
  | 'locked'
  | 'variantKey'
  | 'unknownPath'
  | 'storeDisabled'
  | 'shadowedByEnv'
  | 'noPermission';

export type ConfigItemStatus =
  'default' | 'customized' | 'pendingRestart' | 'lockedByEnv' | 'readonly';

export type ConfigApply = 'live' | 'restart' | 'restart-all';

/** One configuration leaf, as `GET /api/config` lists it. Secrets are `[redacted]`. */
export interface ConfigItemView {
  readonly path: string;
  readonly type: ConfigItemType;
  readonly value: unknown;
  readonly pendingValue?: unknown;
  readonly source: 'defaults' | 'deployment' | 'store' | 'env' | 'runtime';
  readonly sourceName?: string;
  readonly variable?: string;
  readonly storeValue?: unknown;
  readonly shadowedBy?: string;
  readonly baseValue?: unknown;
  readonly baseSource?:
    | { readonly source: 'defaults' }
    | { readonly source: 'deployment'; readonly sourceName: string };
  readonly editable: boolean;
  readonly readonlyReason?: ConfigReadonlyReason;
  readonly apply: ConfigApply;
  readonly secret: boolean;
  readonly enum?: readonly unknown[];
  readonly status: ConfigItemStatus;
  readonly actions: readonly ('set' | 'reset')[];
}

export interface ConfigWarning {
  readonly level: 'warning';
  readonly code?: string;
  readonly path: string;
  readonly message: string;
  readonly fix?: string;
}

/** A top-level key of the configuration and whether it is read only at startup. */
export interface ConfigSectionMetaView {
  readonly section: string;
  readonly bootstrap: boolean;
}

/** A field of a named entry variant, relative to the entry, such as `imap.port` or `templates.*.templateId`. */
export interface ConfigNamedEntryFieldView {
  readonly path: string;
  readonly type: 'string' | 'number' | 'boolean' | 'array' | 'object';
  readonly required?: boolean;
  readonly secret?: boolean;
  readonly enum?: readonly unknown[];
  readonly default?: unknown;
  /** A secondary field, folded under Advanced options. */
  readonly advanced?: boolean;
  /** The named entry group whose entry names the field selects, such as `mailers`. */
  readonly references?: string;
}

export interface ConfigNamedEntryVariantView {
  /** The variant accepts secret fields; they may be optional. */
  readonly hasSecret: boolean;
  readonly fields: readonly ConfigNamedEntryFieldView[];
}

/** A map of named entries such as `mail.providers.<name>`, with the variants an entry can take. */
export interface ConfigNamedEntryGroupView {
  /** The group's path without the entry name, such as `mail.providers`, `mailers` or `jobs.backends`. */
  readonly path: string;
  readonly section: string;
  readonly keyPattern?: string;
  readonly reserved: readonly string[];
  readonly protected: readonly string[];
  /** The field naming an entry's variant, such as `type` or `driver`. */
  readonly discriminator: string;
  /** Entries can be added, replaced and removed online. */
  readonly writable: boolean;
  readonly readonlyReason?: ConfigReadonlyReason;
  readonly apply: ConfigApply;
  readonly variants: Readonly<Record<string, ConfigNamedEntryVariantView>>;
}

export interface ConfigRevisions {
  readonly store: string;
  readonly deployment: string;
  readonly env: string;
}

/** `meta` of `GET /api/config`. */
export interface ConfigListMeta {
  readonly total: number;
  readonly revision: ConfigRevisions;
  readonly sections: readonly ConfigSectionMetaView[];
  readonly namedEntries: readonly ConfigNamedEntryGroupView[];
  readonly status: {
    readonly store: {
      readonly name: string;
      readonly shared: boolean;
      /** Secrets keys are ready; without them no secret can be written online. */
      readonly sealed: boolean;
    };
    readonly pendingRestart: readonly string[];
    readonly pendingRestartAll: readonly string[];
    readonly errors: readonly {
      readonly path: string;
      readonly message: string;
    }[];
    readonly warnings: readonly ConfigWarning[];
  };
}

/** One change of `PATCH /api/config`. Setting a named entry writes the whole entry. */
export type ConfigChangeInput =
  | { readonly op: 'set'; readonly path: string; readonly value: unknown }
  | { readonly op: 'unset'; readonly path: string };

export type ConfigTakesEffect = 'now' | 'restart' | 'restartAll' | 'shadowed';

export interface ConfigUpdateResult {
  readonly revision: string;
  readonly changed: boolean;
  readonly changedPaths: readonly string[];
  readonly applied: readonly string[];
  readonly pendingRestart: readonly string[];
  readonly pendingRestartAll: readonly string[];
  readonly shadowed: readonly {
    readonly path: string;
    readonly variable?: string;
  }[];
  readonly warnings: readonly ConfigWarning[];
  readonly dryRun: boolean;
  readonly takesEffect: ConfigTakesEffect;
  readonly hint: string;
}

/** A change a scalar editor asks for: a value to store, or the stored value to remove. */
export type ConfigDraftChange =
  | {
      readonly op: 'set';
      readonly value: unknown;
      /** What was typed into an array field, kept while it is not a valid JSON array. */
      readonly text?: string;
      readonly invalid?: boolean;
    }
  | { readonly op: 'unset' };

/** A change waiting in the page's drafts, with what its setting was when the draft was made. */
export type ConfigDraft = ConfigDraftChange & {
  readonly originSecret: boolean;
  readonly originType: ConfigItemType;
};

// ---------------------------------------------------------------------------------------------------------------------
// Registrations.
// ---------------------------------------------------------------------------------------------------------------------

/** Display text: literal text, or a translation key in a namespace. */
export type ConfigFormText =
  | string
  | {
      readonly ns: string;
      readonly key: string;
      readonly defaultValue?: string;
    };

/** Who registered: the application wins over a plugin, a plugin over the built-in registrations. */
export type ConfigFormRegistrationSource = 'builtin' | 'plugin' | 'app';

export type ConfigFormComponentLoader<P> = () => Promise<{
  readonly default: ComponentType<P>;
}>;

/** A heading of the page's section list. */
export interface ConfigCategoryRegistration {
  readonly id: string;
  readonly title: ConfigFormText;
  readonly order?: number;
  /** Folded until opened, as the startup settings are. */
  readonly collapsible?: boolean;
  readonly source?: ConfigFormRegistrationSource;
}

/** What one field is called and, optionally, the control that edits it. */
export interface ConfigFieldRegistration {
  readonly title?: ConfigFormText;
  readonly description?: ConfigFormText;
  /** The values a select offers, when the server declares none. */
  readonly options?: readonly string[];
  readonly placeholder?: ConfigFormText;
  /** Replaces the input of this one field without taking over the section. */
  readonly component?: ComponentType<ConfigFieldComponentProps>;
}

/** A top-level key of the configuration, such as `mail` or `drive`. */
export interface ConfigSectionRegistration {
  readonly section: string;
  /** The category it is listed under; `extensions` when left out. Startup sections are always under `bootstrap`. */
  readonly category?: string;
  readonly order?: number;
  readonly title?: ConfigFormText;
  readonly description?: ConfigFormText;
  /** Takes over the section's panel. Prefer `lazy`, so the form loads only on the configuration page. */
  readonly component?: ComponentType<ConfigSectionComponentProps>;
  readonly lazy?: ConfigFormComponentLoader<ConfigSectionComponentProps>;
  /** Field titles, options and controls, keyed by the path within the section; `*` matches one segment. */
  readonly fields?: Readonly<Record<string, ConfigFieldRegistration>>;
  readonly source?: ConfigFormRegistrationSource;
  /** Replaces a component registered at the same priority instead of refusing it. */
  readonly override?: boolean;
}

/** A variant of a named entry group, such as `{ path: 'mail.providers', variant: 'gmail' }`. */
export interface ConfigVariantRegistration {
  readonly path: string;
  readonly variant: string;
  readonly title?: ConfigFormText;
  readonly description?: ConfigFormText;
  /** Guidance at the top of the entry dialog, such as where to register an OAuth callback. */
  readonly hint?: ConfigFormText;
  /** An icon shown before the entry's name on its row. */
  readonly icon?: ComponentType<{ readonly className?: string }>;
  /** The summary shown on an entry's row. */
  readonly summarize?: (
    entry: ConfigNamedEntrySummaryInput,
  ) => string | undefined;
  /** Field titles, options and controls, keyed by the path within the entry. */
  readonly fields?: Readonly<Record<string, ConfigFieldRegistration>>;
  /** Replaces the form body of this variant in the entry dialog. */
  readonly component?: ComponentType<ConfigVariantFormProps>;
  readonly lazy?: ConfigFormComponentLoader<ConfigVariantFormProps>;
  readonly source?: ConfigFormRegistrationSource;
  readonly override?: boolean;
}

/** A section's registrations merged by priority: fields merged by key, everything else from the highest. */
export interface ResolvedConfigSectionRegistration extends Omit<
  ConfigSectionRegistration,
  'source' | 'override'
> {
  readonly fields: Readonly<Record<string, ConfigFieldRegistration>>;
  /** The highest source that registered the section. */
  readonly source: ConfigFormRegistrationSource;
}

export interface ResolvedConfigVariantRegistration extends Omit<
  ConfigVariantRegistration,
  'source' | 'override'
> {
  readonly fields: Readonly<Record<string, ConfigFieldRegistration>>;
  readonly source: ConfigFormRegistrationSource;
}

export interface ConfigFormRegistry {
  readonly categories: {
    register(entry: ConfigCategoryRegistration): () => void;
    /** Every category, merged by priority and sorted by `order`. */
    list(): readonly ConfigCategoryRegistration[];
  };
  readonly sections: {
    register(entry: ConfigSectionRegistration): () => void;
    get(section: string): ResolvedConfigSectionRegistration | undefined;
  };
  readonly variants: {
    register(entry: ConfigVariantRegistration): () => void;
    get(
      path: string,
      variant: string,
    ): ResolvedConfigVariantRegistration | undefined;
  };
}

/** Bound by `@nocobase/app-plugin-config`; check `container.has()` before resolving it. */
export const configFormRegistryToken: ServiceToken<ConfigFormRegistry> =
  createServiceToken<ConfigFormRegistry>('@nocobase/app-client/config/forms');

export interface ConfigFormRegistrations {
  readonly categories?: readonly ConfigCategoryRegistration[];
  readonly sections?: readonly ConfigSectionRegistration[];
  readonly variants?: readonly ConfigVariantRegistration[];
}

/** Register a batch during boot and return its cleanup. A missing configuration plugin is a no-op. */
export function registerConfigForms(
  container: ServiceContainer,
  registrations: ConfigFormRegistrations,
): () => void {
  if (!container.has(configFormRegistryToken)) return () => undefined;
  const registry = container.resolve(configFormRegistryToken);
  const removals: (() => void)[] = [];
  const unregister = () => {
    for (const remove of removals.splice(0)) remove();
  };
  try {
    for (const entry of registrations.categories ?? [])
      removals.push(registry.categories.register(entry));
    for (const entry of registrations.sections ?? [])
      removals.push(registry.sections.register(entry));
    for (const entry of registrations.variants ?? [])
      removals.push(registry.variants.register(entry));
  } catch (error) {
    // A conflicting form can reject a later entry before the caller receives the cleanup.
    unregister();
    throw error;
  }
  return unregister;
}

/** Contribute forms through a client plugin's serviceProviders, with cleanup on shutdown. */
export function defineConfigFormsProvider(
  name: string,
  registrations:
    | ConfigFormRegistrations
    | ((app: ClientApplication) => ConfigFormRegistrations),
): ClientServiceProviderConstructor {
  return class ConfigFormsProvider extends ServiceProvider<ClientApplication> {
    public readonly name: string = name;
    private unregister: (() => void) | undefined;

    public override boot(): Promise<void> {
      // Avoid evaluating application-specific declarations when the page is absent.
      if (
        typeof registrations === 'function' &&
        !this.app.container.has(configFormRegistryToken)
      )
        return Promise.resolve();
      this.unregister = registerConfigForms(
        this.app.container,
        typeof registrations === 'function'
          ? registrations(this.app)
          : registrations,
      );
      return Promise.resolve();
    }

    public override shutdown(): Promise<void> {
      this.unregister?.();
      this.unregister = undefined;
      return Promise.resolve();
    }
  };
}

// ---------------------------------------------------------------------------------------------------------------------
// What the page hands to custom components.
// ---------------------------------------------------------------------------------------------------------------------

export interface ConfigSectionComponentProps {
  readonly section: string;
  /** The section's leaves. */
  readonly items: readonly ConfigItemView[];
  readonly allItems: readonly ConfigItemView[];
  /** The section's named entry groups. */
  readonly namedEntries: readonly ConfigNamedEntryGroupView[];
  readonly meta: ConfigListMeta;
  /** The caller may change settings: the update permission and an enabled store. */
  readonly canEdit: boolean;
  readonly lockedReason?: 'noPermission' | 'storeDisabled';
  /** Scalar drafts, saved together from the page's save bar. */
  readonly drafts: Readonly<Record<string, ConfigDraft>>;
  readonly onDraft: (
    path: string,
    change: ConfigDraftChange | undefined,
  ) => void;
  /** Writes whole entries at the store revision the page shows, then reloads the page. */
  readonly onCommit: (
    changes: readonly ConfigChangeInput[],
    options?: { readonly dryRun?: boolean },
  ) => Promise<ConfigUpdateResult>;
  readonly ui: ConfigSectionUIKit;
}

/** The page's building blocks, so a custom form needs no import of the configuration plugin. */
export interface ConfigSectionUIKit {
  /** The generic panel of a section, the one being shown when `section` is left out: its entry cards, then the rest. */
  readonly DefaultSection: ComponentType<{ readonly section?: string }>;
  readonly NamedEntriesCard: ComponentType<ConfigNamedEntriesCardProps>;
  readonly EntryDialog: ComponentType<ConfigEntryDialogProps>;
  /** Rows of settings; leaves of named entries are left out, since their cards show them. */
  readonly ItemList: ComponentType<{
    readonly items: readonly ConfigItemView[];
  }>;
  readonly ItemRow: ComponentType<{ readonly item: ConfigItemView }>;
}

export interface ConfigNamedEntriesCardProps {
  readonly group: ConfigNamedEntryGroupView;
  /** Shows only these entries, as a search does. */
  readonly entryNames?: readonly string[];
  /** Extra actions on an entry's row, before its Edit or View button, such as a connection test. */
  readonly renderActions?: (entry: ConfigNamedEntryRowInput) => ReactNode;
}

export type ConfigEntryDialogMode = 'add' | 'edit' | 'view' | 'remove';

export interface ConfigEntryDialogProps {
  readonly group: ConfigNamedEntryGroupView;
  /** The entry to edit, view or remove; left out to add one. */
  readonly name?: string;
  readonly mode: ConfigEntryDialogMode;
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
}

/** What an entry row's summary is made from: the entry as it will be after a pending restart. */
export interface ConfigNamedEntrySummaryInput {
  readonly path: string;
  readonly name: string;
  readonly variant: string | undefined;
  /** The entry's fields by their path within the entry; secrets are `[redacted]`. */
  readonly values: Readonly<Record<string, unknown>>;
}

/** An entry as a row's extra actions see it. */
export interface ConfigNamedEntryRowInput extends ConfigNamedEntrySummaryInput {
  /** Saved but waiting for a restart: the running application does not use it, or not as shown, yet. */
  readonly pending: boolean;
  /** Removed in the store and gone after a restart. */
  readonly removing: boolean;
  /** Built in, so it can be viewed but never changed or removed. */
  readonly protected: boolean;
}

export interface ConfigFieldComponentProps {
  /** The full configuration path, such as `mail.providers.google.clientId`, or the field's path in a new entry. */
  readonly path: string;
  readonly value: unknown;
  readonly onChange: (value: unknown) => void;
  readonly disabled?: boolean;
  /** The leaf as listed, for a setting that exists. */
  readonly item?: ConfigItemView;
  /** The field's declaration, inside an entry dialog. */
  readonly field?: ConfigNamedEntryFieldView;
}

export interface ConfigVariantFormProps {
  readonly group: ConfigNamedEntryGroupView;
  readonly variant: string;
  readonly mode: 'add' | 'edit';
  /** The entry's fields by their path within the entry, without the discriminator. */
  readonly values: Readonly<Record<string, unknown>>;
  readonly onChange: (values: Readonly<Record<string, unknown>>) => void;
  /** Messages by field path from the last check. */
  readonly errors: Readonly<Record<string, string>>;
  /** Secret fields, by path, that keep their stored value when left blank, as the built-in form shows them. */
  readonly keepsSecret?: readonly string[];
  /** Fields an environment variable overrides, by path, with the variable's name. */
  readonly shadowed?: Readonly<Record<string, string>>;
  /** Whether the store can encrypt a new secret; without secrets keys a typed secret is refused. */
  readonly sealed?: boolean;
}
