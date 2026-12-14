/** Names and lazily loaded forms the entry cards, dialogs and panels share. */
import type { ConfigNamedEntryGroupView } from '@nocobase/app-client/config';
import { lazy, type ComponentType } from 'react';

import type { ConfigShell } from './shell.js';

type Loader = () => Promise<{ readonly default: ComponentType<object> }>;

/** Each loader becomes one lazy component, so a form is fetched once and only when it is shown. */
const lazyForms = new WeakMap<Loader, ComponentType<object>>();
export function lazyComponent<P>(
  loader: () => Promise<{ readonly default: ComponentType<P> }>,
): ComponentType<P> {
  const key = loader as unknown as Loader;
  let component = lazyForms.get(key);
  if (!component) {
    component = lazy(key);
    lazyForms.set(key, component);
  }
  return component as unknown as ComponentType<P>;
}

/** A group's title: the section's field registered at the group's path, the section's title for a section-wide group. */
export function groupTitle(
  shell: ConfigShell,
  group: ConfigNamedEntryGroupView,
): string {
  const registration = shell.registry.sections.get(group.section);
  const rel = group.path.slice(group.section.length + 1);
  const title = rel
    ? registration?.fields[rel]?.title
    : (registration?.title ?? undefined);
  return shell.text(title) ?? group.path;
}

export function variantTitle(
  shell: ConfigShell,
  group: ConfigNamedEntryGroupView,
  variant: string | undefined,
): string {
  if (variant === undefined) return shell.t('entries.unknownVariant');
  return (
    shell.text(shell.registry.variants.get(group.path, variant)?.title) ??
    variant
  );
}
