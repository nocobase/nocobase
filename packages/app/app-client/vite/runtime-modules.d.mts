import type { Plugin } from 'vite';

export interface RuntimeModulesOptions {
  /** Additional public import names and their host-resolvable module specifiers. */
  readonly modules?: Readonly<Record<string, string>>;
}
export function runtimeModulesPlugin(options?: RuntimeModulesOptions): Plugin;
