import { readFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import path from 'node:path';

export type AppProductEdition = 'ce' | 'pro' | 'ee';

export interface AppPackageIdentity {
  readonly name?: string;
  readonly displayName?: string;
  readonly version?: string;
  readonly edition?: AppProductEdition;
  readonly templateVersion?: string;
}

const EXPLICIT_EDITIONS: Readonly<Record<string, AppProductEdition>> = {
  ce: 'ce',
  community: 'ce',
  pro: 'pro',
  professional: 'pro',
  ee: 'ee',
  enterprise: 'ee',
};

const OFFICIAL_TEMPLATE_PREFIX = '@nocobase/app-template-';

const TEMPLATE_SUFFIX_EDITIONS: Readonly<Record<string, AppProductEdition>> = {
  default: 'ce',
  pro: 'pro',
  enterprise: 'ee',
  'multi-app': 'ee',
  'sub-app': 'ee',
  'multi-portal': 'ee',
};

/**
 * Resolves the NocoBase product edition (`ce` / `pro` / `ee`) from an explicit `nocobase.edition` declaration or the
 * recorded official template package. Custom third-party templates without an edition declaration return undefined.
 */
export function resolveAppEdition(
  declaredEdition: unknown,
  templatePackage: string | undefined,
): AppProductEdition | undefined {
  if (typeof declaredEdition === 'string') {
    const normalized = declaredEdition.trim().toLowerCase();
    if (Object.hasOwn(EXPLICIT_EDITIONS, normalized)) {
      return EXPLICIT_EDITIONS[normalized];
    }
  }
  if (!templatePackage?.startsWith(OFFICIAL_TEMPLATE_PREFIX)) return undefined;
  const suffix = templatePackage.slice(OFFICIAL_TEMPLATE_PREFIX.length);
  return Object.hasOwn(TEMPLATE_SUFFIX_EDITIONS, suffix)
    ? TEMPLATE_SUFFIX_EDITIONS[suffix]
    : undefined;
}

/**
 * Where an application manifest may live, relative to the application root, in lookup order.
 *
 * A source tree and a standalone build keep `package.json` at the root; an embedded release
 * archive keeps it under `dist`. A source manifest takes precedence over any old build.
 */
const APP_MANIFEST_PATHS = ['package.json', 'dist/package.json'] as const;

/** Read the application manifest in a source tree, a standalone build, or an embedded release archive. */
export async function readAppPackage(
  rootDir: string,
): Promise<AppPackageIdentity> {
  for (const relativePath of APP_MANIFEST_PATHS) {
    let content: string;
    try {
      content = await readFile(path.join(rootDir, relativePath), 'utf8');
    } catch (error) {
      if (isMissingFile(error)) continue;
      throw error;
    }
    return parseAppPackage(content);
  }
  return {};
}

/** Synchronous {@link readAppPackage}, for resolution that runs before the application starts. */
export function readAppPackageSync(rootDir: string): AppPackageIdentity {
  for (const relativePath of APP_MANIFEST_PATHS) {
    let content: string;
    try {
      content = readFileSync(path.join(rootDir, relativePath), 'utf8');
    } catch (error) {
      if (isMissingFile(error)) continue;
      throw error;
    }
    return parseAppPackage(content);
  }
  return {};
}

function parseAppPackage(content: string): AppPackageIdentity {
  const value: unknown = JSON.parse(content);
  if (typeof value !== 'object' || value === null) return {};
  const { name, displayName, version, nocobase } = value as Record<
    string,
    unknown
  >;
  const metadata =
    typeof nocobase === 'object' &&
    nocobase !== null &&
    !Array.isArray(nocobase)
      ? (nocobase as Record<string, unknown>)
      : undefined;
  const templatePackage =
    typeof metadata?.templatePackage === 'string'
      ? metadata.templatePackage
      : typeof name === 'string' && name.startsWith(OFFICIAL_TEMPLATE_PREFIX)
        ? name
        : undefined;
  const edition = resolveAppEdition(metadata?.edition, templatePackage);
  const templateVersion =
    typeof metadata?.defaultTemplateVersion === 'string' &&
    metadata.defaultTemplateVersion.trim()
      ? metadata.defaultTemplateVersion.trim()
      : undefined;
  return {
    ...(typeof name === 'string' ? { name } : {}),
    ...(typeof displayName === 'string' ? { displayName } : {}),
    ...(typeof version === 'string' ? { version } : {}),
    ...(edition ? { edition } : {}),
    ...(templateVersion ? { templateVersion } : {}),
  };
}

function isMissingFile(error: unknown): boolean {
  return (error as NodeJS.ErrnoException).code === 'ENOENT';
}
