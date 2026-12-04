/** `runtime-modules/manifest.json` as the `runtimeModules` Vite plugin of `@nocobase/dev-config` writes it. */
export interface RuntimeModulesManifest {
  readonly version: 1;
  /** Each shared module's shim, relative to the manifest, and the names it exports. */
  readonly modules: Readonly<
    Record<
      string,
      { readonly shim: string; readonly exports: readonly string[] }
    >
  >;
  /** The application's theme, relative to the manifest. */
  readonly theme: string | null;
  /** A digest of the theme's content; absent from manifests written before it was added. */
  readonly themeDigest?: string | null;
  /** The shared modules' declarations, relative to the manifest. */
  readonly types: string;
}
