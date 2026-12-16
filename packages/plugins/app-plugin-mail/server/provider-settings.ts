import type { AppConfigRuleInput } from '@nocobase/app-server/config';

import type { MailConfig, MailProviderConfigEntry } from './config.js';
import type { MailProviderDefinition } from './contracts/provider.js';
import type {
  MailProviderSettingField,
  MailProviderSettingValue,
} from '../shared/mail.js';

/** The types whose settings `mailConfig` itself declares, in the order the page offers them. */
export const BUILT_IN_PROVIDER_TYPES: ReadonlySet<string> = new Set([
  'imap-smtp',
  'gmail',
  'microsoft',
]);

const FIELD_NAME = /^[A-Za-z][A-Za-z0-9_]*(?:\.[A-Za-z][A-Za-z0-9_]*)*$/;
const RESERVED_FIELDS = new Set(['name', 'type', 'title', 'enabled']);

/** Refuses a declaration the configuration could not store, while the plugin registers it. */
export function assertProviderSettings(
  definition: Pick<MailProviderDefinition, 'type' | 'settings'>,
): void {
  const names = new Set<string>();
  for (const { name, type, options } of definition.settings ?? []) {
    const problem = !FIELD_NAME.test(name)
      ? 'is not a valid field name'
      : RESERVED_FIELDS.has(name)
        ? 'is reserved'
        : names.has(name)
          ? 'is declared twice'
          : type === 'select' && !options?.length
            ? 'is a select without options'
            : undefined;
    if (problem)
      throw new Error(
        `Setting "${name}" of Mail Provider "${definition.type}" ${problem}.`,
      );
    names.add(name);
  }
}

/** The `mail` section rules that let Providers of a registered type be stored, with its secrets sealed. */
export function providerSettingsRules(
  definition: MailProviderDefinition,
): AppConfigRuleInput {
  const settings = definition.settings ?? [];
  const path = (field: MailProviderSettingField) => `providers.*.${field.name}`;
  return {
    public: [],
    liveMode: 'read-on-use',
    writable: settings.map(path),
    secret: settings.filter((field) => field.type === 'secret').map(path),
    fields: Object.fromEntries(
      settings.map((field) => [
        path(field),
        {
          type:
            field.type === 'number' || field.type === 'boolean'
              ? field.type
              : 'string',
        } as const,
      ]),
    ),
    variants: {
      'providers.*': {
        by: 'type',
        fields: {
          [definition.type]: [
            'title',
            'enabled',
            ...new Set(settings.map((field) => field.name.split('.')[0])),
          ],
        },
      },
    },
    validators: [
      (value: MailConfig, context) => {
        for (const [name, entry] of Object.entries(value.providers ?? {})) {
          const entryPath = `providers.${name}`;
          if (entry.type !== definition.type || !context.isStored?.(entryPath))
            continue;
          const problem = providerSettingsProblem(definition, name, entry);
          if (problem)
            context.error(
              problem.field ? `${entryPath}.${problem.field}` : entryPath,
              problem.message,
            );
        }
      },
    ] as AppConfigRuleInput['validators'],
  };
}

/** The first thing wrong with a Provider of a registered type, never quoting a value. */
function providerSettingsProblem(
  definition: MailProviderDefinition,
  name: string,
  entry: MailProviderConfigEntry,
): { readonly field?: string; readonly message: string } | undefined {
  const config = withoutBlankFields(entry);
  for (const field of definition.settings ?? []) {
    const value = settingValue(config, field.name);
    if (value === undefined) {
      if (field.required)
        return { field: field.name, message: 'This setting is required.' };
    } else if (!acceptsSetting(field, value))
      return { field: field.name, message: 'This value is not allowed.' };
  }
  try {
    definition.validateConfig?.({ ...config, name });
    return undefined;
  } catch {
    return {
      message: `The "${definition.type}" Provider refused its settings.`,
    };
  }
}

export function acceptsSetting(
  field: MailProviderSettingField,
  value: unknown,
): value is MailProviderSettingValue {
  switch (field.type) {
    case 'number':
      return typeof value === 'number' && Number.isFinite(value);
    case 'boolean':
      return typeof value === 'boolean';
    case 'select':
      return field.options?.some((option) => option.value === value) ?? false;
    default:
      return typeof value === 'string';
  }
}

/** The value at a dotted field name of a Provider entry. */
export function settingValue(entry: unknown, name: string): unknown {
  let value = entry;
  for (const key of name.split('.')) {
    if (
      typeof value !== 'object' ||
      value === null ||
      !Object.hasOwn(value, key)
    )
      return undefined;
    value = (value as Readonly<Record<string, unknown>>)[key];
  }
  return value;
}

/**
 * The entry without its empty texts, at any depth: an empty text saved over a value from config.yml means the setting
 * is cleared, which removing the saved value could not express.
 */
export function withoutBlankFields<T extends object>(entry: T): T {
  return Object.fromEntries(
    Object.entries(entry).flatMap(([key, value]: [string, unknown]) =>
      value === ''
        ? []
        : [
            [
              key,
              typeof value === 'object' &&
              value !== null &&
              !Array.isArray(value)
                ? withoutBlankFields(value)
                : value,
            ],
          ],
    ),
  ) as T;
}

/** What people see a configured Provider as: its title, or its entry's name when it has none. */
export function providerDisplayName(
  name: string,
  entry: Pick<MailProviderConfigEntry, 'title'>,
): string {
  return (typeof entry.title === 'string' && entry.title.trim()) || name;
}
