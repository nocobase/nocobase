import type { AppVitePlugin } from '@nocobase/dev-config/vite/plugins';

export interface RuntimeModulesOptions {
  /** Additional public import names and their host-resolvable module specifiers. */
  readonly modules?: Readonly<Record<string, string>>;
}
export function runtimeModulesPlugin(
  options?: RuntimeModulesOptions,
): AppVitePlugin;

/** Contribute shared modules from an installed client plugin's Vite entry. */
export function contributeRuntimeModules(
  modules: Readonly<Record<string, string>>,
): AppVitePlugin;
