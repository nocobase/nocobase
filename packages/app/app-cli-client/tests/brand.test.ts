// A packaged CLI (`nocobase cli build`, `cli link`): the `nocobase.cli` in its own package.json becomes the
// configuration it runs with.
import { mkdirSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';

import {
  appCliConfigOf,
  BRAND_OVERRIDE_ENV,
  BRAND_OVERRIDE_FILENAME,
  readAppCliPackage,
} from '../src/brand.ts';
import { installSkills, skillsEnvironment } from '../src/skills.ts';
import { removeDir, tempDir } from './helpers.ts';

describe('a packaged CLI', () => {
  let dir: string | undefined;
  afterEach(() => {
    if (dir) removeDir(dir);
    dir = undefined;
  });

  it('runs with what its nocobase.cli says, and the defaults for the rest', () => {
    expect(
      appCliConfigOf(
        { bin: 'demo' },
        { packageRoot: '/opt/demo/versions/1.0.0', version: '1.0.0' },
      ),
    ).toEqual({
      bin: 'demo',
      displayName: 'demo',
      stateDir: '.demo',
      runCredentialsFile: '.demo/run.json',
      version: '1.0.0',
      selfUpdate: { packageRoot: '/opt/demo/versions/1.0.0', product: 'demo' },
    });
    expect(
      appCliConfigOf(
        {
          bin: 'acme',
          displayName: 'Acme',
          stateDir: '.acme',
          homeEnv: 'ACME_HOME',
          envPrefix: 'ACME',
          keychainEnv: 'ACME_KEYCHAIN',
          auth: { clientId: 'acme' },
          skills: ['ai/skills/acme-cli'],
        },
        { packageRoot: '/p', version: '2.0.0', description: 'From package' },
      ),
    ).toMatchObject({
      displayName: 'Acme',
      runCredentialsFile: '.acme/run.json',
      homeEnv: 'ACME_HOME',
      envPrefix: 'ACME',
      keychainEnv: 'ACME_KEYCHAIN',
      auth: { clientId: 'acme' },
      description: 'From package',
    });
  });

  it('reads its package.json, and refuses one that names no CLI', () => {
    dir = tempDir();
    writeFileSync(
      path.join(dir, 'package.json'),
      JSON.stringify({ version: '3.1.0', nocobase: { cli: { bin: 'demo' } } }),
    );
    expect(readAppCliPackage(dir)).toEqual({
      brand: { bin: 'demo' },
      info: { packageRoot: dir, version: '3.1.0' },
    });
    writeFileSync(path.join(dir, 'package.json'), '{"version":"1.0.0"}');
    expect(() => readAppCliPackage(dir as string)).toThrow(
      'names no CLI under nocobase.cli',
    );
  });

  it('merges a sibling <prefix>/brand.json override, preserves product for selfUpdate, and rewrites bundled CLI skills', async () => {
    dir = tempDir();
    const prefix = path.join(dir, 'installed');
    const versionDir = path.join(prefix, 'versions', '1.2.0');
    const skillDir = path.join(versionDir, 'skills', 'nocobase-app-cli');
    mkdirSync(skillDir, { recursive: true });
    symlinkSync(path.join('versions', '1.2.0'), path.join(prefix, 'current'));
    writeFileSync(
      path.join(prefix, 'install.json'),
      JSON.stringify({ prefix, binLink: '/bin/acme', mode: 'cli' }),
    );
    writeFileSync(
      path.join(versionDir, 'package.json'),
      JSON.stringify({
        version: '1.2.0',
        nocobase: {
          cli: {
            bin: 'nocobase-app',
            displayName: 'NocoBase',
            envPrefix: 'NOCOBASE_APP',
            auth: { clientId: 'custom-old' },
          },
        },
      }),
    );
    writeFileSync(
      path.join(skillDir, 'SKILL.md'),
      '---\nname: nocobase-app-cli\n---\nRun `nocobase-app whoami` with `NOCOBASE_APP_API_KEY`.\n',
    );
    writeFileSync(
      path.join(prefix, BRAND_OVERRIDE_FILENAME),
      JSON.stringify({
        bin: 'acme',
        product: 'nocobase-app',
        displayName: 'Acme Ops',
        envPrefix: 'ACME',
      }),
    );

    const { brand, info } = readAppCliPackage(versionDir);
    const config = appCliConfigOf(brand, info);
    expect(config).toMatchObject({
      bin: 'acme',
      displayName: 'Acme Ops',
      stateDir: '.acme',
      runCredentialsFile: '.acme/run.json',
      envPrefix: 'ACME',
      auth: { clientId: 'nocobase-cli' },
      selfUpdate: {
        packageRoot: versionDir,
        product: 'nocobase-app',
        sourceBin: 'nocobase-app',
        sourceEnvPrefix: 'NOCOBASE_APP',
      },
    });

    const home = path.join(dir, 'home');
    mkdirSync(path.join(home, '.claude'), { recursive: true });
    const env = { ...skillsEnvironment(config), home, env: {} };
    const installed = await installSkills(env, ['claude']);
    expect(installed.skill).toBe('acme-cli');
    const skillText = readFileSync(
      path.join(home, '.claude', 'skills', 'acme-cli', 'SKILL.md'),
      'utf8',
    );
    expect(skillText).toContain('name: acme-cli');
    expect(skillText).toContain('Run `acme whoami` with `ACME_API_KEY`.');
  });

  it('reads an override path from NOCOBASE_CLI_BRAND_FILE', () => {
    dir = tempDir();
    writeFileSync(
      path.join(dir, 'package.json'),
      JSON.stringify({
        version: '1.0.0',
        nocobase: { cli: { bin: 'nocobase-app', displayName: 'NocoBase' } },
      }),
    );
    const overridePath = path.join(dir, 'custom-brand.json');
    writeFileSync(
      overridePath,
      JSON.stringify({ bin: 'northwind', displayName: 'Northwind' }),
    );
    const previous = process.env[BRAND_OVERRIDE_ENV];
    process.env[BRAND_OVERRIDE_ENV] = overridePath;
    try {
      const { brand, info } = readAppCliPackage(dir);
      const config = appCliConfigOf(brand, info);
      expect(config.bin).toBe('northwind');
      expect(config.displayName).toBe('Northwind');
      expect(config.selfUpdate?.product).toBe('nocobase-app');
    } finally {
      if (previous === undefined) delete process.env[BRAND_OVERRIDE_ENV];
      else process.env[BRAND_OVERRIDE_ENV] = previous;
    }
  });
});
