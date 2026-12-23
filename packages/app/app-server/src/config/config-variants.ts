import { isDeepStrictEqual } from 'node:util';
import type { ConfigMap } from '@nocobase/config';
import { isConfigMapping, own, prefixes } from './config-rules.js';
import type {
  AppConfigField,
  AppConfigRules,
  ConfigValidationContext,
} from './define-app-config.js';

export interface ConfigVariantField extends Omit<AppConfigField, 'secret'> {
  readonly secret?: boolean;
  readonly writable?: boolean;
}

export interface ConfigVariantValidationContext extends ConfigValidationContext {
  readonly section: string;
  readonly entryPath: string;
  readonly name: string;
  readonly variant: string;
}

export type ConfigVariantValidator = (
  entry: ConfigMap,
  context: ConfigVariantValidationContext,
) => void | Promise<void>;

export interface ConfigVariantDefinition {
  readonly section: string;
  readonly group: string;
  readonly variant: string;
  readonly fields: Readonly<Record<string, ConfigVariantField>>;
  readonly aliases?: Readonly<Record<string, string>>;
  readonly validate?:
    ConfigVariantValidator | readonly ConfigVariantValidator[];
}

export interface NormalizedConfigVariant extends Omit<
  ConfigVariantDefinition,
  'validate'
> {
  readonly validators: readonly ConfigVariantValidator[];
  readonly writable: readonly string[];
  readonly secret: readonly string[];
  readonly visibleLeaves: readonly string[];
}

function segment(value: string): boolean {
  return (
    typeof value === 'string' &&
    /^[\w-]+$/u.test(value) &&
    !['__proto__', 'prototype', 'constructor'].includes(value)
  );
}

export function defineConfigVariant(
  input: ConfigVariantDefinition,
): NormalizedConfigVariant {
  const { section, group, variant, fields, aliases, validate } = input;
  const parts = typeof group === 'string' ? group.split('.') : [];
  if (
    !segment(section) ||
    !segment(variant) ||
    parts.pop() !== '*' ||
    !parts.every(segment) ||
    !isConfigMapping(fields)
  )
    throw new TypeError('Invalid configuration variant declaration.');
  const paths = Object.keys(fields);
  const all = new Set([...paths, ...Object.keys(aliases ?? {})]);
  for (const path of all) {
    if (
      !path.split('.').every(segment) ||
      prefixes(path, false).some((parent) => all.has(parent))
    )
      throw new TypeError(
        'Invalid or overlapping configuration variant field.',
      );
  }
  for (const [alias, target] of Object.entries(aliases ?? {})) {
    if (Object.hasOwn(fields, alias) || !Object.hasOwn(fields, target))
      throw new TypeError('Invalid configuration variant alias.');
  }
  const validators =
    validate === undefined
      ? []
      : typeof validate === 'function'
        ? [validate]
        : [...validate];
  if (validators.some((v) => typeof v !== 'function'))
    throw new TypeError('Invalid configuration variant validator.');
  return Object.freeze({
    section,
    group,
    variant,
    fields: Object.freeze(
      Object.fromEntries(
        Object.entries(fields).map(([path, field]) => {
          if (!field || typeof field !== 'object' || Array.isArray(field))
            throw new TypeError('Invalid configuration variant field.');
          return [
            path,
            Object.freeze({
              ...field,
              ...(field.enum && { enum: Object.freeze([...field.enum]) }),
              ...(field.examples && {
                examples: Object.freeze([...field.examples]),
              }),
            }),
          ];
        }),
      ),
    ),
    ...(aliases && { aliases: Object.freeze({ ...aliases }) }),
    validators: Object.freeze(validators),
    writable: Object.freeze(
      paths.filter((path) => fields[path].writable === true),
    ),
    secret: Object.freeze(paths.filter((path) => fields[path].secret === true)),
    visibleLeaves: Object.freeze(
      paths.filter((path) => fields[path].secret === false),
    ),
  });
}

/** Only extend a host's accepted shape. Field policy stays local to the discriminator. */
export function mergeScopedVariant(
  existing: AppConfigRules,
  declaration: NormalizedConfigVariant,
): AppConfigRules {
  const { group, variant, fields, aliases } = declaration;
  const rule = own(existing.variants, group);
  const previous = existing.scopedVariants?.[group]?.[variant];
  const names = Object.keys(fields);
  const conflict = () =>
    Object.freeze({
      ...existing,
      variantConflicts: Object.freeze([
        ...new Set([...existing.variantConflicts, group]),
      ]),
    });
  // A section declared before the plugin had this group. Only entries written for it make that a problem.
  if (!rule)
    return Object.freeze({
      ...existing,
      missingVariantGroups: Object.freeze([
        ...new Set([...(existing.missingVariantGroups ?? []), group]),
      ]),
    });
  if (
    [...names, ...Object.keys(aliases ?? {})].some(
      (path) => path.split('.')[0] === rule.by,
    )
  )
    return conflict();
  if (previous)
    return isDeepStrictEqual(previous, declaration) ? existing : conflict();
  const host = own(rule.fields, variant);
  if (host)
    return isDeepStrictEqual(new Set(host), new Set(names)) &&
      isDeepStrictEqual(rule.aliases?.[variant] ?? {}, aliases ?? {})
      ? existing
      : conflict();
  const extended = Object.freeze({
    ...rule,
    fields: Object.freeze({ ...rule.fields, [variant]: Object.freeze(names) }),
    ...(aliases && {
      aliases: Object.freeze({ ...rule.aliases, [variant]: aliases }),
    }),
  });
  return Object.freeze({
    ...existing,
    variants: Object.freeze({ ...existing.variants, [group]: extended }),
    scopedVariants: Object.freeze({
      ...existing.scopedVariants,
      [group]: Object.freeze({
        ...existing.scopedVariants?.[group],
        [variant]: declaration,
      }),
    }),
  });
}
