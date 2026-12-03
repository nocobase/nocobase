/**
 * Loading front-end modules the server compiles at run time, such as an approval's node pages (`RuntimeModuleCompiler`
 * in `@nocobase/app-server/runtime-modules`). Their imports of shared modules resolve through the shims the
 * application build writes, to the instances this page already uses; they are fetched from the same origin with
 * `import()`, so a strict `script-src 'self'` policy holds.
 */
import { lazy, type ComponentType, type LazyExoticComponent } from 'react';

/** A compiled module and its stylesheet, as the server lists them. */
export interface RuntimeModuleAssets {
  readonly js: string;
  readonly css?: string | null | undefined;
}

const SHARED_REGISTRY = '__NB_SHARED__';
const modules = new Map<string, Promise<unknown>>();
const styles = new Map<string, Promise<void>>();

/** Whether this page can load runtime modules: its build installed the shared-module registry. */
export function runtimeModulesAvailable(): boolean {
  return (
    typeof (globalThis as Record<string, unknown>)[SHARED_REGISTRY] === 'object'
  );
}

/** Inserts a stylesheet once; resolves when it has loaded, rejects when it cannot. */
export function loadRuntimeStyle(url: string): Promise<void> {
  let loading = styles.get(url);
  if (!loading) {
    loading = new Promise<void>((resolve, reject) => {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = url;
      link.dataset.runtimeModule = '';
      link.addEventListener('load', () => resolve(), { once: true });
      link.addEventListener(
        'error',
        () => {
          styles.delete(url);
          link.remove();
          reject(new Error(`The stylesheet ${url} did not load.`));
        },
        { once: true },
      );
      document.head.append(link);
    });
    styles.set(url, loading);
  }
  return loading;
}

/** Fetches a module and its stylesheet ahead of use, such as when a row is hovered; never fails. */
export function preloadRuntimeModule(assets: RuntimeModuleAssets): void {
  const add = (rel: string, href: string, as?: string) => {
    if (
      document.head.querySelector(
        `link[rel="${rel}"][href="${CSS.escape(href)}"]`,
      )
    )
      return;
    const link = document.createElement('link');
    link.rel = rel;
    link.href = href;
    if (as) link.as = as;
    document.head.append(link);
  };
  add('modulepreload', assets.js);
  if (assets.css) add('preload', assets.css, 'style');
}

/** Loads a compiled module and its stylesheet; one request per module, a failed one is retried on the next call. */
export async function loadRuntimeModule<T = Record<string, unknown>>(
  assets: RuntimeModuleAssets,
): Promise<T> {
  if (!runtimeModulesAvailable())
    throw new Error('This application was built without runtime modules.');
  let loading = modules.get(assets.js);
  if (!loading) {
    loading = import(/* @vite-ignore */ assets.js);
    modules.set(assets.js, loading);
    loading.catch(() => modules.delete(assets.js));
  }
  const [module] = await Promise.all([
    loading,
    assets.css ? loadRuntimeStyle(assets.css) : undefined,
  ]);
  return module as T;
}

/**
 * A component whose code is a runtime module's default export, for `<Suspense>`. A failure to load or a module
 * without a component as its default export throws to the nearest error boundary.
 */
export function lazyRuntimeComponent<P extends object = object>(
  assets: RuntimeModuleAssets,
): LazyExoticComponent<ComponentType<P>> {
  return lazy(async () => {
    const module = await loadRuntimeModule<{ default?: unknown }>(assets);
    if (
      typeof module.default !== 'function' &&
      typeof module.default !== 'object'
    )
      throw new Error(
        `${assets.js} does not export a component as its default export.`,
      );
    return { default: module.default as ComponentType<P> };
  });
}
