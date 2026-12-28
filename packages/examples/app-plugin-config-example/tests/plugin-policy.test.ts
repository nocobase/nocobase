// @vitest-environment node

import { readFile } from 'node:fs/promises';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

import {
  appConfigErrors,
  declaredPluginConfigSections,
  requiredConfigSections,
} from '../../../scripts/check-plugin-policies.mjs';

const PACKAGE_ROOT = path.resolve(import.meta.dirname, '..');

describe('app-plugin-config-example zero-template plugin policy', () => {
  it('satisfies requiredConfigSections through defineServerPlugin({ config }) without nocobase.appConfig or templates', async () => {
    const manifest = JSON.parse(
      await readFile(path.join(PACKAGE_ROOT, 'package.json'), 'utf8'),
    ) as Record<string, unknown>;
    const pluginSource = await readFile(
      path.join(PACKAGE_ROOT, 'server/plugin.ts'),
      'utf8',
    );
    const providerSource = await readFile(
      path.join(PACKAGE_ROOT, 'server/provider.ts'),
      'utf8',
    );

    const required = [
      ...requiredConfigSections(pluginSource),
      ...requiredConfigSections(providerSource),
    ];
    const declaredConfigSections = declaredPluginConfigSections(pluginSource);

    expect(required).toEqual(['example', 'example']);
    expect(declaredConfigSections).toEqual(['example']);

    const errors = appConfigErrors(manifest, {
      required,
      declaredConfigSections,
      templateSections: new Set(['app']),
      readTemplate: () => undefined,
      manifestOf: () => ({}),
    });
    expect(errors).toEqual([]);
  });
});
