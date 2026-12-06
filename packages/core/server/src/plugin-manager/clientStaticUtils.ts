/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

/* istanbul ignore file -- @preserve */

import fs from 'fs';
import path from 'path';
import { isValidPackageName } from '../../../utils/plugin-package';

export const PLUGIN_STATICS_PATH = '/static/plugins/';

/**
 * get package.json path for specific NPM package
 */
export function getDepPkgPath(packageName: string, cwd?: string) {
  if (!isValidPackageName(packageName)) {
    throw new Error('Invalid plugin package name');
  }

  const options = cwd ? { paths: [cwd] } : undefined;
  try {
    return require.resolve(`${packageName}/package.json`, options);
  } catch (error) {
    // Packages with an exports map may hide their manifest. Locate its actual owner from the resolved entry.
    if ((error as NodeJS.ErrnoException).code !== 'ERR_PACKAGE_PATH_NOT_EXPORTED') {
      throw error;
    }
    const entry = require.resolve(packageName, options);
    if (path.isAbsolute(entry)) {
      let dir = path.dirname(entry);
      while (dir !== path.dirname(dir) && path.basename(dir) !== 'node_modules') {
        const manifest = path.join(dir, 'package.json');
        if (fs.existsSync(manifest) && JSON.parse(fs.readFileSync(manifest, 'utf8')).name === packageName) {
          return manifest;
        }
        dir = path.dirname(dir);
      }
    }
    throw new Error('Cannot resolve package manifest');
  }
}

export function getPackageDir(packageName: string) {
  const packageJsonPath = getDepPkgPath(packageName);
  return path.dirname(packageJsonPath);
}

export function getPackageFilePath(packageName: string, filePath: string) {
  if (path.isAbsolute(filePath) || filePath.includes('\\') || filePath.split('/').includes('..')) {
    throw new Error('Invalid package file path');
  }
  return path.join(getPackageDir(packageName), filePath);
}

export function getPackageFilePathWithExistCheck(packageName: string, filePath: string) {
  const absolutePath = getPackageFilePath(packageName, filePath);
  const exists = fs.existsSync(absolutePath);
  return {
    filePath: absolutePath,
    exists,
  };
}

export function getExposeUrl(packageName: string, filePath: string) {
  return `${process.env.PLUGIN_STATICS_PATH}${packageName}/${filePath}`;
}

export function getExposeReadmeUrl(packageName: string, lang: string) {
  let READMEPath = null;
  if (getPackageFilePathWithExistCheck(packageName, `README.${lang}.md`).exists) {
    READMEPath = `README.${lang}.md`;
  } else if (getPackageFilePathWithExistCheck(packageName, 'README.md').exists) {
    READMEPath = 'README.md';
  }

  return READMEPath ? getExposeUrl(packageName, READMEPath) : null;
}

export function getExposeChangelogUrl(packageName: string) {
  const { exists } = getPackageFilePathWithExistCheck(packageName, 'CHANGELOG.md');
  return exists ? getExposeUrl(packageName, 'CHANGELOG.md') : null;
}

/**
 * get package name by client static url
 *
 * @example
 * getPluginNameByClientStaticUrl('/static/plugins/dayjs/index.js') => 'dayjs'
 * getPluginNameByClientStaticUrl('/static/plugins/@nocobase/foo/README.md') => '@nocobase/foo'
 */
export function getPackageNameByExposeUrl(pathname: string) {
  const prefix = process.env.PLUGIN_STATICS_PATH || PLUGIN_STATICS_PATH;
  if (!pathname.startsWith(prefix)) {
    throw new Error('Invalid plugin static path');
  }
  const parts = pathname.slice(prefix.length).split('/');
  const name = parts.slice(0, parts[0].startsWith('@') ? 2 : 1).join('/');
  if (!isValidPackageName(name)) {
    throw new Error('Invalid plugin package name');
  }
  return name;
}

export function getPackageDirByExposeUrl(pathname: string) {
  return getPackageDir(getPackageNameByExposeUrl(pathname));
}
