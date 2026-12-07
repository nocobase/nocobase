/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { readFile, realpath, stat } from 'node:fs/promises';
import path from 'node:path';
import {
  getPluginPackagePrefixes,
  isValidPackageName,
  parsePluginName,
  splitPluginNames,
} from '../../../utils/plugin-package';
import { getPluginSourceRoots, resolvePluginSourcePath, resolvePluginStoragePath } from '../../../utils/plugin-symlink';

const pluginDocument = /^(?:README(?:\.[a-zA-Z0-9_-]+)?|CHANGELOG)\.md$/;
const documentImage = /\.(?:png|jpe?g|gif|webp|svg|avif)$/i;

async function isInPluginRoot(packageDir: string, modulesDir: string) {
  const roots = [
    modulesDir,
    ...getPluginSourceRoots(resolvePluginStoragePath()),
    ...(process.env.PLUGIN_PATH || '')
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean),
  ];
  for (const root of roots) {
    const canonical = await realpath(root).catch((error: NodeJS.ErrnoException) => {
      if (error.code !== 'ENOENT' && error.code !== 'ENOTDIR') throw error;
      return null;
    });
    if (canonical && canonical !== path.parse(canonical).root && packageDir.startsWith(canonical + path.sep)) {
      return true;
    }
  }
  return false;
}

// The requested name and the final target must belong to the same public area of this package.
function publicArea(parts: string[]) {
  if (parts.some((part) => !part || part.startsWith('.') || /[/\\:%\p{Cc}]/u.test(part))) return;
  if (parts[0] === 'dist' && ['client', 'client-v2'].includes(parts[1]) && parts.length > 2) {
    return parts.slice(0, 2).join('/');
  }
  if (parts.length === 1 && pluginDocument.test(parts[0])) return 'document';
  if (documentImage.test(parts[parts.length - 1])) {
    if (parts.length === 1) return 'root-image';
    if (['assets', 'docs', 'images'].includes(parts[0])) return parts[0];
  }
}

async function configuredPlugin(packageName: string, modulesDir: string) {
  const names = splitPluginNames(
    [process.env.APPEND_PRESET_LOCAL_PLUGINS, process.env.APPEND_PRESET_BUILT_IN_PLUGINS].join(','),
  );
  for (const name of names) {
    if ((await parsePluginName(name, { nodeModulesPath: modulesDir })).packageName === packageName) return true;
  }
  return Boolean(await resolvePluginSourcePath(packageName, resolvePluginStoragePath()));
}

export async function resolvePluginPublicFile(resource: string) {
  try {
    const parts = resource.split('/').map((part) => decodeURIComponent(part));
    if (parts.some((part) => part.includes('/'))) return;
    const count = parts[0].startsWith('@') ? 2 : 1;
    const packageName = parts.splice(0, count).join('/');
    if (!isValidPackageName(packageName)) {
      return;
    }

    const area = publicArea(parts);
    const dayjsManifest = packageName === 'dayjs' && parts.length === 1 && parts[0] === 'package.json';
    if (!area && !dayjsManifest) return;

    const modulesDir = process.env.NODE_MODULES_PATH || path.resolve('node_modules');
    const packageDir = await realpath(path.join(modulesDir, packageName));
    if (!(await isInPluginRoot(packageDir, modulesDir))) {
      return;
    }
    const manifestPath = path.join(packageDir, 'package.json');
    if ((await realpath(manifestPath)) !== manifestPath || !(await stat(manifestPath)).isFile()) {
      return;
    }
    const manifest = JSON.parse(await readFile(manifestPath, 'utf8'));
    // The installed entry identifies the package, including npm aliases. Only dayjs may expose its manifest.
    if (!isValidPackageName(manifest?.name) || (dayjsManifest && manifest.name !== 'dayjs')) {
      return;
    }
    if (!area) return { path: manifestPath, name: 'package.json', revalidate: true };
    // Custom plugins need not use the configured package prefixes or declare plugin metadata.
    if (
      !area.startsWith('dist/') &&
      !manifest.nocobase &&
      !getPluginPackagePrefixes().some((prefix) => manifest.name.startsWith(prefix)) &&
      !manifest.peerDependencies?.['@nocobase/server'] &&
      !(await configuredPlugin(packageName, modulesDir))
    ) {
      return;
    }
    const file = await realpath(path.join(packageDir, ...parts));
    const relative = path.relative(packageDir, file);
    if (!path.isAbsolute(relative) && publicArea(relative.split(path.sep)) === area && (await stat(file)).isFile()) {
      return { path: file, name: parts[parts.length - 1], revalidate: area === 'document' };
    }
  } catch (error) {
    if (
      !(error instanceof URIError || error instanceof SyntaxError) &&
      !['ENOENT', 'ENOTDIR', 'EACCES', 'ELOOP', 'ENAMETOOLONG'].includes((error as NodeJS.ErrnoException).code)
    ) {
      throw error;
    }
  }
}
