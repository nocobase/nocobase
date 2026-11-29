import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import path from 'node:path';

import type { RuntimeModulesManifest } from './types.js';

/** Where the application's runtime-module output is read: the client build, or the Vite development server. */
export interface RuntimeModulesManifestSource {
  /** The manifest and a digest of it; none when the application has no runtime modules. */
  load(): Promise<
    | { readonly manifest: RuntimeModulesManifest; readonly digest: string }
    | undefined
  >;
  /** The theme stylesheet the manifest names; none without one. */
  theme(): Promise<string | undefined>;
  /** A file of the output, by its path relative to the manifest, such as `registry/calendar.json`. */
  read(file: string): Promise<string | undefined>;
}

function parse(
  text: string,
): { manifest: RuntimeModulesManifest; digest: string } | undefined {
  let manifest: unknown;
  try {
    manifest = JSON.parse(text);
  } catch {
    return undefined;
  }
  if (
    typeof manifest !== 'object' ||
    manifest === null ||
    (manifest as { version?: unknown }).version !== 1 ||
    typeof (manifest as { modules?: unknown }).modules !== 'object'
  )
    return undefined;
  return {
    manifest: manifest as RuntimeModulesManifest,
    digest: createHash('sha256').update(text).digest('hex').slice(0, 16),
  };
}

function safeRelative(file: string): boolean {
  return (
    !file.startsWith('/') &&
    !file.includes('\\') &&
    !file.includes('\0') &&
    file
      .split('/')
      .every((segment) => segment !== '' && segment !== '.' && segment !== '..')
  );
}

/** The output of a client build: `dist/client/runtime-modules/`. Read once; a new build means a restart. */
export function directoryManifestSource(
  directory: string,
): RuntimeModulesManifestSource {
  let loaded: ReturnType<RuntimeModulesManifestSource['load']> | undefined;
  const read = async (file: string) =>
    safeRelative(file)
      ? readFile(path.join(directory, file), 'utf8').catch(() => undefined)
      : undefined;
  const source: RuntimeModulesManifestSource = {
    load: () =>
      (loaded ??= read('manifest.json').then((text) =>
        text === undefined ? undefined : parse(text),
      )),
    async theme() {
      const manifest = (await source.load())?.manifest;
      return manifest?.theme ? read(manifest.theme) : undefined;
    },
    read,
  };
  return source;
}

/**
 * The output the Vite development server serves under `<base>/runtime-modules/`. Read on every use: the manifest
 * follows the components and theme as they are edited.
 */
export function viteManifestSource(
  baseUrl: string,
): RuntimeModulesManifestSource {
  const root = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
  const read = async (file: string) => {
    if (!safeRelative(file)) return undefined;
    try {
      const response = await fetch(new URL(file, root));
      return response.ok ? await response.text() : undefined;
    } catch {
      return undefined;
    }
  };
  const source: RuntimeModulesManifestSource = {
    load: async () => {
      const text = await read('manifest.json');
      return text === undefined ? undefined : parse(text);
    },
    async theme() {
      const manifest = (await source.load())?.manifest;
      return manifest?.theme ? read(manifest.theme) : undefined;
    },
    read,
  };
  return source;
}
