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
import { getPluginPackagePrefixes, isValidPackageName } from '../../../utils/plugin-package';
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

export async function resolvePluginPublicFile(resource: string): Promise<string | undefined> {
  try {
    const parts = resource.split('/').map((part) => decodeURIComponent(part));
    if (parts.some((part) => !part || part.startsWith('.') || /[/\\:%\p{Cc}]/u.test(part))) {
      return;
    }
    const packageName = parts.splice(0, parts[0].startsWith('@') ? 2 : 1).join('/');
    if (!isValidPackageName(packageName)) {
      return;
    }

    const asset = parts.join('/');
    const clientAsset = parts[0] === 'dist' && ['client', 'client-v2'].includes(parts[1]) && parts.length > 2;
    const image = documentImage.test(asset) && (parts.length === 1 || ['assets', 'docs', 'images'].includes(parts[0]));
    const dayjsManifest = packageName === 'dayjs' && asset === 'package.json';
    if (!dayjsManifest && !clientAsset && !pluginDocument.test(asset) && !image) {
      return;
    }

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
    if (manifest?.name !== packageName) {
      return;
    }
    if (dayjsManifest) {
      return manifestPath;
    }
    // Custom plugins need not use the configured package prefixes or declare plugin metadata.
    if (
      !manifest.nocobase &&
      !getPluginPackagePrefixes().some((prefix) => packageName.startsWith(prefix)) &&
      !manifest.peerDependencies?.['@nocobase/server'] &&
      !(await resolvePluginSourcePath(packageName, resolvePluginStoragePath()))
    ) {
      return;
    }
    const file = path.join(packageDir, ...parts);
    // The installed package itself can be a workspace link. Only serve ordinary files beneath its resolved root.
    if ((await realpath(file)) === file && (await stat(file)).isFile()) {
      return file;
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
