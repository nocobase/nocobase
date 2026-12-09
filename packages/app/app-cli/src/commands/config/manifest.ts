import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

import {
  buildConfigManifest,
  type ConfigManifest,
} from '@nocobase/app-server/config';
import { Flags, type Interfaces } from '@oclif/core';

import { AppCommand, appContextOf } from '../../context.ts';
import { readConfigExample } from '../../lib/config-variables.ts';

export interface ConfigManifestResult {
  readonly manifest: ConfigManifest;
  readonly file?: string;
}

export default class AppConfigManifest extends AppCommand {
  static override summary =
    'Describe configuration rules and paths without their values.';
  static override description =
    'Load the application without starting it. List section rules, variant fields and aliases, and known paths and types from code defaults and config.example.yml. The build writes this manifest to dist/config-manifest.json.';

  static override flags: { out: Interfaces.OptionFlag<string | undefined> } = {
    out: Flags.string({
      description: 'Write the manifest as JSON to this file.',
    }),
  };

  public async run(): Promise<ConfigManifestResult> {
    const { flags } = await this.parse(AppConfigManifest);
    const runtime = await appContextOf(this).loadRuntime({
      prepareDatabaseDrivers: false,
    });
    let manifest: ConfigManifest;
    try {
      manifest = buildConfigManifest(
        runtime.config.sectionRules(),
        runtime.config.layers().defaults,
        await readConfigExample(runtime.paths.deploymentRootDir),
      );
    } finally {
      await runtime.scope.destroy();
    }

    const contents = JSON.stringify(manifest, null, 2);
    if (!flags.out) {
      this.log(contents);
      return { manifest };
    }
    const file = path.resolve(flags.out);
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, `${contents}\n`);
    this.log(`Wrote ${file}`);
    return { manifest, file };
  }
}
