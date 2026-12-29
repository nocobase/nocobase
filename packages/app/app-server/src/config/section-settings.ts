import { ConfigStoreError } from '@nocobase/config';
import { isSecretPath } from '@nocobase/config/providers/env';
import { configItemActions } from './app-config.js';
import type {
  AppConfigAccessor,
  AppConfigItem,
  AppConfigUpdateOptions,
  AppConfigUpdateResult,
} from './app-config-types.js';
import { isConfigMapping, own } from './config-rules.js';
import { commitNamedEntryChanges, planLeafPatch } from './named-entry-ops.js';

const FORBIDDEN_SEGMENTS: ReadonlySet<string> = new Set([
  '__proto__',
  'prototype',
  'constructor',
]);

export interface SectionSettingsOptions<TField extends string = string> {
  /** Whitelisted section-relative leaf paths exposed for reading and updating (flat or dotted). */
  readonly fields: readonly TField[];
  /** Whether the caller may update settings, used to compute per-item actions. Defaults to `true`. */
  readonly canUpdate?: boolean;
}

export interface SectionSettingsItemView {
  readonly item?: AppConfigItem;
  readonly actions: readonly ('set' | 'reset')[];
}

export interface SectionSettingsReadResult<TField extends string = string> {
  /** Redacted field values keyed by the exact declared field names. */
  readonly values: Readonly<Record<TField, unknown>>;
  readonly items: Readonly<Record<TField, SectionSettingsItemView>>;
  readonly revision: string;
  readonly storeEnabled: boolean;
  readonly editable: boolean;
}

export interface SectionSettingsOps<TField extends string = string> {
  read(options?: {
    readonly canUpdate?: boolean;
  }): SectionSettingsReadResult<TField>;
  update(
    values: Partial<Record<TField, unknown>>,
    options: AppConfigUpdateOptions,
  ): Promise<AppConfigUpdateResult>;
}

/**
 * High-level read/write facade for scalar settings routes of one configuration section.
 *
 * Handles redaction, read-only fallback when `config.store.type` is `none`, field whitelisting,
 * `[redacted]` skipping, `null`/baseline `unset` conversion, optimistic concurrency, and `toApiError` mapping.
 * A field path with an empty or prototype segment throws here, when the facade is created.
 */
export function sectionSettings<TField extends string>(
  config: AppConfigAccessor,
  section: string,
  options: SectionSettingsOptions<TField>,
): SectionSettingsOps<TField> {
  const fields = [...new Set(options.fields)];
  for (const field of fields) assertFieldPath(field);
  const defaultCanUpdate = options.canUpdate ?? true;

  return {
    read(readOptions?: {
      readonly canUpdate?: boolean;
    }): SectionSettingsReadResult<TField> {
      const canUpdate = readOptions?.canUpdate ?? defaultCanUpdate;
      const status = config.status?.();
      const storeEnabled =
        typeof config.update === 'function' &&
        (status === undefined ? true : status.store.name !== 'none');
      const revision = config.revisions?.().store ?? status?.revision ?? '0';
      const byPath = new Map<string, AppConfigItem>(
        (config.items?.() ?? []).map((item) => [item.path, item]),
      );

      const values = {} as Record<TField, unknown>;
      const items = {} as Record<TField, SectionSettingsItemView>;
      let anyEditable = false;

      for (const field of fields) {
        const fullPath = `${section}.${field}`;
        const item = byPath.get(fullPath);
        const actions = item
          ? configItemActions(item, storeEnabled && canUpdate)
          : [];
        items[field] = {
          ...(item === undefined ? {} : { item }),
          actions,
        };
        if (item?.editable) anyEditable = true;
        if (item !== undefined) {
          values[field] = item.value;
        } else {
          // An accessor that cannot judge a path leaves the decision to its name, so a secret never reads as plain text.
          const sensitive =
            config.isSensitive?.(fullPath) ?? isSecretPath(fullPath);
          values[field] = sensitive ? undefined : config.get(fullPath);
        }
      }

      return {
        values,
        items,
        revision,
        storeEnabled,
        editable: storeEnabled && canUpdate && anyEditable,
      };
    },

    async update(
      values: Partial<Record<TField, unknown>>,
      updateOptions: AppConfigUpdateOptions,
    ): Promise<AppConfigUpdateResult> {
      try {
        if (typeof config.update !== 'function') {
          throw new ConfigStoreError(
            'CONFIG_STORE_DISABLED',
            'Runtime configuration storage is disabled.',
          );
        }
        const patch: Record<string, unknown> = {};
        for (const field of fields) {
          if (!Object.hasOwn(values, field)) continue;
          const next = values[field];
          if (next === undefined) continue;
          setNestedPatch(patch, field, next);
        }
        const plan = planLeafPatch(config, section, patch);
        return await commitNamedEntryChanges(config, plan, updateOptions);
      } catch (error) {
        const mapped = await config.toApiError?.(error);
        throw mapped ?? error;
      }
    },
  };
}

function assertFieldPath(path: string): void {
  const valid = path
    .split('.')
    .every((segment) => segment !== '' && !FORBIDDEN_SEGMENTS.has(segment));
  if (!valid) {
    throw new ConfigStoreError(
      'CONFIG_PATH_INVALID',
      `Invalid settings field path "${path}".`,
    );
  }
}

function setNestedPatch(
  target: Record<string, unknown>,
  path: string,
  value: unknown,
): void {
  const segments = path.split('.');
  let current = target;
  for (let i = 0; i < segments.length; i++) {
    const segment = segments[i];
    if (i === segments.length - 1) {
      current[segment] = value;
      return;
    }
    const existing = own(current, segment);
    if (!isConfigMapping(existing)) {
      const next: Record<string, unknown> = {};
      current[segment] = next;
      current = next;
    } else {
      current = existing;
    }
  }
}
