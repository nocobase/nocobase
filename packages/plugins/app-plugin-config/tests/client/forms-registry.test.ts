import type { ComponentType } from 'react';
import { expect, it } from 'vitest';

import {
  createConfigFormRegistry,
  fieldFor,
} from '../../client/lib/registry.js';

const Form = (() => null) as ComponentType<never>;
const Other = (() => null) as ComponentType<never>;

it('merges a section by priority, the application over a plugin over the built-in, and fields by key', () => {
  const registry = createConfigFormRegistry();
  registry.sections.register({
    section: 'agents',
    category: 'extensions',
    title: 'Built-in',
    fields: { 'runs.retentionDays': { title: 'Days', description: 'Kept' } },
    source: 'builtin',
  });
  registry.sections.register({
    section: 'agents',
    category: 'business',
    title: 'Agents',
    // A property given as undefined keeps the lower priority's value.
    fields: {
      'runs.retryBaseDelayMs': { title: 'Retry delay' },
      'runs.retentionDays': { description: undefined },
    },
    source: 'app',
  });
  registry.sections.register({
    section: 'agents',
    title: 'Plugin',
    order: 5,
    fields: { 'runs.retentionDays': { title: 'Retention' } },
  });
  expect(registry.sections.get('agents')).toEqual({
    section: 'agents',
    category: 'business',
    title: 'Agents',
    order: 5,
    source: 'app',
    fields: {
      // The plugin's title wins over the built-in one; the built-in description stays.
      'runs.retentionDays': { title: 'Retention', description: 'Kept' },
      'runs.retryBaseDelayMs': { title: 'Retry delay' },
    },
  });
  expect(registry.sections.get('unknown')).toBeUndefined();
});

it('refuses a second form at the same priority unless it overrides, and lets a higher priority replace it', () => {
  const registry = createConfigFormRegistry();
  registry.variants.register({
    path: 'mail.providers',
    variant: 'gmail',
    component: Form,
  });
  expect(() =>
    registry.variants.register({
      path: 'mail.providers',
      variant: 'gmail',
      lazy: () => Promise.resolve({ default: Other }),
    }),
  ).toThrow(/override: true/u);
  // Titles alone never clash.
  registry.variants.register({
    path: 'mail.providers',
    variant: 'gmail',
    title: 'Gmail',
  });
  registry.variants.register({
    path: 'mail.providers',
    variant: 'gmail',
    component: Other,
    override: true,
  });
  expect(registry.variants.get('mail.providers', 'gmail')?.component).toBe(
    Other,
  );
  // A higher priority's lazy form replaces a lower priority's component.
  const lazy = () => Promise.resolve({ default: Form });
  const remove = registry.variants.register({
    path: 'mail.providers',
    variant: 'gmail',
    lazy,
    source: 'app',
  });
  const resolved = registry.variants.get('mail.providers', 'gmail');
  expect(resolved?.component).toBeUndefined();
  expect(resolved?.lazy).toBe(lazy);
  expect(resolved?.title).toBe('Gmail');
  remove();
  expect(registry.variants.get('mail.providers', 'gmail')?.component).toBe(
    Other,
  );
});

it('lists categories merged by priority and sorted by order', () => {
  const registry = createConfigFormRegistry();
  registry.categories.register({
    id: 'runtime',
    title: 'Runtime',
    order: 40,
    source: 'builtin',
  });
  registry.categories.register({
    id: 'app',
    title: 'App',
    order: 10,
    source: 'builtin',
  });
  registry.categories.register({
    id: 'runtime',
    title: 'Cluster',
    order: 5,
    source: 'app',
  });
  expect(
    registry.categories.list().map(({ id, title }) => [id, title]),
  ).toEqual([
    ['runtime', 'Cluster'],
    ['app', 'App'],
  ]);
});

it('finds a field by its exact key first, then by the most specific wildcard', () => {
  const fields = {
    'providers.*.clientId': { title: 'Any client' },
    'providers.google.clientId': { title: 'Google client' },
    'providers.**': { title: 'Anything' },
  };
  expect(fieldFor(fields, 'providers.google.clientId')?.title).toBe(
    'Google client',
  );
  expect(fieldFor(fields, 'providers.work.clientId')?.title).toBe('Any client');
  expect(fieldFor(fields, 'providers.work.tenant')?.title).toBe('Anything');
  expect(fieldFor(fields, 'syncBatchSize')).toBeUndefined();
});
