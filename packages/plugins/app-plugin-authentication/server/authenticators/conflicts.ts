import {
  defineConfigVariant,
  type ConfigVariantField,
  type ConfigVariantValidator,
  type NormalizedConfigVariant,
} from '@nocobase/app-server/config';

import type { AuthenticatorEntry, AuthenticatorType } from './types.js';

type Rules<T extends AuthenticatorEntry> = Pick<
  AuthenticatorType<T>,
  'type' | 'multiple' | 'validateAll'
>;

/** Why an enabled entry cannot join the enabled entries of its type accepted before it, or `null`. */
export function authenticatorConflict<T extends AuthenticatorEntry>(
  rules: Rules<T>,
  accepted: ReadonlyMap<string, T>,
  name: string,
  entry: T,
): string | null {
  const [first] = accepted.keys();
  if (!rules.multiple && first !== undefined)
    return `Only one "${rules.type}" authenticator can be enabled, and "${first}" already is.`;
  return rules.validateAll?.(new Map([...accepted, [name, entry]])) ?? null;
}

export interface AuthenticatorVariantDefinition<
  T extends AuthenticatorEntry = AuthenticatorEntry,
> extends Rules<T> {
  /** The entry's fields besides `type` and `enabled`, which every authenticator has. */
  readonly fields?: Readonly<Record<string, ConfigVariantField>>;
  readonly validate?:
    ConfigVariantValidator | readonly ConfigVariantValidator[];
}

/**
 * Declares the configuration of an authenticator type: the fields of an `auth.authenticators.*` entry with this
 * `type`, for the plugin's `configVariants`. The single-instance rule and `validateAll()` are checked with it, so
 * `config check` and a change of the configuration report a conflict the way the running application does.
 */
export function defineAuthenticatorVariant<
  T extends AuthenticatorEntry = AuthenticatorEntry,
>(definition: AuthenticatorVariantDefinition<T>): NormalizedConfigVariant {
  const { type, fields, validate } = definition;
  const checkConflict: ConfigVariantValidator = (entry, context) => {
    if (entry.enabled === false) return;
    const accepted = new Map<string, T>();
    const all = context.get?.('auth.authenticators') ?? {};
    for (const [name, value] of Object.entries(
      all as Readonly<Record<string, T | null | undefined>>,
    )) {
      if (value?.type !== type || value.enabled === false) continue;
      const conflict = authenticatorConflict(definition, accepted, name, value);
      if (name === context.name) {
        if (conflict)
          context.error('', conflict, {
            fix: `Set auth.authenticators.${name}.enabled to false, or disable the authenticator it conflicts with.`,
          });
        return;
      }
      if (!conflict) accepted.set(name, value);
    }
  };
  return defineConfigVariant({
    section: 'auth',
    group: 'authenticators.*',
    variant: type,
    fields: {
      enabled: { type: 'boolean', default: true, writable: true },
      ...fields,
    },
    validate: [checkConflict, ...(validate ? [validate].flat() : [])],
  });
}
