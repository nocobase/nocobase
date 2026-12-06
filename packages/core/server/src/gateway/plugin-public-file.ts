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
import { resolvePluginSourcePath, resolvePluginStoragePath } from '../../../utils/plugin-symlink';

const pluginDocument = /^(?:README(?:\.[a-zA-Z0-9_-]+)?|CHANGELOG)\.md$/;
const documentImage = /\.(?:png|jpe?g|gif|webp|svg|avif)$/i;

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
    if (!clientAsset && !pluginDocument.test(asset) && !image) {
      return;
    }

    const modulesDir = process.env.NODE_MODULES_PATH || path.resolve('node_modules');
    const packageDir = await realpath(path.join(modulesDir, packageName));
    const manifest = JSON.parse(await readFile(path.join(packageDir, 'package.json'), 'utf8'));
    if (manifest?.name !== packageName) {
      return;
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
