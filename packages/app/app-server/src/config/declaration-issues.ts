import {
  configValueAt,
  dynamicEntryOf,
  isConfigMapping,
  isFixedPath,
  overlapsSecret,
  matchApply,
  matchesConfigPath,
  variantOf,
} from './config-rules.js';
import type { AppConfigRules } from './define-app-config.js';
import type { ConfigIssue } from './validation.js';

/** Walk dotted paths without entering opaque instances or arrays. */
export function* configEntries(
  value: unknown,
  prefix: string = '',
): Generator<readonly [string, unknown]> {
  if (!isConfigMapping(value)) return;
  for (const [key, child] of Object.entries(value)) {
    if (child === undefined) continue;
    const path = prefix ? `${prefix}.${key}` : key;
    yield [path, child];
    yield* configEntries(child, path);
  }
}

export function declarationIssues(
  section: string,
  rules: AppConfigRules,
  value: unknown,
  defaults: unknown,
  explicitValues: unknown,
): ConfigIssue[] {
  const issues: ConfigIssue[] = [];
  const add = (
    level: ConfigIssue['level'],
    path: string,
    message: string,
  ): void => {
    issues.push({
      level,
      path: path ? `${section}.${path}` : section,
      message,
    });
  };
  if (rules.bootstrap && rules.writable.length > 0) {
    add(
      'error',
      '',
      'declares both bootstrap and writable. Bootstrap configuration is read-only.',
    );
  }
  for (const path of rules.public) {
    if (overlapsSecret(rules, path, value))
      add('error', path, 'is declared both public and secret.');
  }
  for (const path of rules.variantConflicts) {
    add('error', path, 'has conflicting variant declarations.');
  }
  for (const path of rules.missingVariantGroups ?? []) {
    const parent = path.split('.').slice(0, -1).join('.');
    const entries = configValueAt(value, parent);
    if (isConfigMapping(entries) && Object.keys(entries).length > 0)
      add(
        'error',
        parent,
        `has entries, but the ${section} section does not declare ${path}. Declare the section with the helper of the plugin that owns it, or remove the entries.`,
      );
    else
      add(
        'warning',
        parent,
        `cannot be used, because the ${section} section does not declare ${path}. Declare the section with the helper of the plugin that owns it.`,
      );
  }

  if (rules.writable.length === 0 && Object.keys(rules.variants).length === 0)
    return issues;
  const entries = [...configEntries(value)];
  for (const pattern of rules.writable) {
    // A named collection may be empty and each variant has its own optional fields.
    if (
      Object.keys(rules.dynamicEntries ?? {}).some((entry) =>
        pattern.startsWith(entry + '.'),
      )
    )
      continue;
    const matches = entries.filter(([path]) =>
      matchesConfigPath(pattern, path),
    );
    if (matches.length === 0) {
      if (isFixedPath(pattern)) continue;
      add(
        'warning',
        pattern,
        'is a writable pattern that matches no configuration path.',
      );
    } else if (matches.every(([, child]) => isConfigMapping(child))) {
      add(
        'warning',
        pattern,
        'matches configuration objects. Declare writable leaf paths.',
      );
    }
  }

  for (const [path, entry] of entries) {
    if (!isConfigMapping(entry)) continue;
    const variant = variantOf(rules, value, path);
    if (variant?.status !== 'entry' || variant.value === undefined) continue;
    const selector = `${path}.${variant.by}`;
    const defaultVariant = configValueAt(defaults, selector);
    for (const field of Object.keys(entry)) {
      const fieldPath = `${path}.${field}`;
      // Switching an entry's discriminator does not remove its code defaults from the merge. Those defaults
      // belong to the old variant. Diagnose fields explicitly set by a source or the runtime, and defaults for this variant.
      if (
        defaultVariant !== variant.value &&
        configValueAt(explicitValues, fieldPath) === undefined
      )
        continue;
      if (variantOf(rules, value, fieldPath)?.status === 'residual') {
        // Legacy deployments can map credentials for several providers to the same channel.
        // Dynamic writes are checked independently against the selected variant.
        if (
          dynamicEntryOf(rules, path) &&
          Object.values(rules.env ?? {}).some(
            (mapping) =>
              mapping.path === fieldPath ||
              mapping.path.startsWith(fieldPath + '.'),
          )
        )
          continue;
        add(
          'warning',
          fieldPath,
          `does not belong to ${variant.by}=${variant.value}.`,
        );
      }
    }
  }
  return issues;
}

export function missingSubscriptionIssues(
  current: unknown,
  sections: ReadonlyMap<string, AppConfigRules>,
  subscribed: (section: string) => boolean,
): ConfigIssue[] {
  const issues: ConfigIssue[] = [];
  for (const [section, rules] of sections) {
    if (
      rules.liveMode !== 'subscribe' ||
      subscribed(section) ||
      !rules.apply.some((policy) => Object.values(policy).includes('live'))
    )
      continue;
    const entries = [...configEntries(configValueAt(current, section))];
    if (
      rules.writable.some(
        (path) => isFixedPath(path) && matchApply(rules, path) === 'live',
      ) ||
      entries.some(
        ([path, value]) =>
          !isConfigMapping(value) && matchApply(rules, path) === 'live',
      )
    ) {
      issues.push({
        level: 'warning',
        path: section,
        message:
          'declares live configuration with liveMode=subscribe, but no subscriber was registered at startup.',
      });
    }
  }
  return issues;
}
