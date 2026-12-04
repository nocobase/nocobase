import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { ServiceProvider } from '@nocobase/service-provider';

import type { AppPluginApplication } from '../plugins/index.js';
import type { SpaConfig } from '../spa/config.js';
import { normalizeBasePath } from '../support/paths.js';
import { RuntimeModuleCompiler } from './compiler.js';
import {
  directoryManifestSource,
  viteManifestSource,
  type RuntimeModulesManifestSource,
} from './manifest.js';
import { runtimeModulesToken } from './token.js';

/** The directory, inside the client build, holding the runtime-module output. */
export const RUNTIME_MODULES_DIR = 'runtime-modules';

/**
 * Registers the runtime-module compiler. In development it reads the shared modules from the Vite server the page is
 * served by; otherwise from the client build beside `index.html`. Builds are kept in the machine's temporary directory.
 */
export class RuntimeModulesProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name: string = '@nocobase/app-server/runtime-modules';

  public override register(): void {
    this.app.container.singleton(runtimeModulesToken, () => {
      const spa = this.app.config.get<SpaConfig>('spa');
      const publicBasePath = normalizeBasePath(this.app.publicBasePath);
      const manifest: RuntimeModulesManifestSource =
        spa?.viteDevUrl && this.app.mode === 'standalone'
          ? viteManifestSource(
              new URL(
                `${publicBasePath}/${RUNTIME_MODULES_DIR}/`,
                spa.viteDevUrl,
              ).href,
            )
          : directoryManifestSource(
              spa?.indexPath
                ? path.join(path.dirname(spa.indexPath), RUNTIME_MODULES_DIR)
                : this.app.paths.root(`dist/client/${RUNTIME_MODULES_DIR}`),
            );
      const owner = createHash('sha256')
        .update(this.app.paths.rootDir)
        .update('\0')
        .update(this.app.appName)
        .digest('hex')
        .slice(0, 12);
      return new RuntimeModuleCompiler({
        manifest,
        publicBasePath,
        cacheDir: path.join(tmpdir(), 'nocobase-runtime-modules', owner),
      });
    });
  }
}
