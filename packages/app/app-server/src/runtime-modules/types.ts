/** Files already read and authorized by the owning plugin. Paths are relative to the package. */
export interface RuntimeModuleSource {
  readonly files: Readonly<Record<string, string>>;
  readonly entries: readonly string[];
  /** Logical asset path to its version-specific URL. Importing an asset returns this URL. */
  readonly assets?: Readonly<Record<string, string>>;
}
export interface RuntimeHostModule {
  readonly file: string;
  readonly exports: readonly string[];
  readonly types?: string;
}
export interface RuntimeHostManifest {
  readonly modules: Readonly<Record<string, RuntimeHostModule>>;
  /** Absolute Vite asset root recorded by CDN builds. Relative builds resolve against the host application's mount. */
  readonly publicBase?: string;
  readonly styles?: string;
  /** Offline shadcn registry items, keyed by component or transitive recipe name. */
  readonly registry?: Readonly<Record<string, string>>;
}
export interface RuntimeModuleOutput {
  readonly files: Readonly<Record<string, string>>;
  readonly required: Readonly<Record<string, readonly string[]>>;
}
export interface RuntimeCompilerOptions {
  /** Built client directory containing runtime-modules/manifest.json. */
  readonly clientDir: string;
  /** Browser-visible host asset root, including the application base or CDN prefix. */
  readonly publicBase: string;
  readonly cacheDir: string;
  readonly memoryEntries?: number;
}
