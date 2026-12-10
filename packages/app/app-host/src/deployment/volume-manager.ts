/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import {
  copyFile,
  mkdir,
  readdir,
  rename,
  rm,
  stat,
  writeFile,
} from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { constants as fsConstants } from 'node:fs';
import path from 'node:path';

/** Orders backup file names with their numbers as numbers. */
const BACKUP_ORDER = new Intl.Collator('en', { numeric: true });

export class AppVolumeManager {
  readonly volumesDir: string;
  /** The files `writeIsolatedConfig` handed out and nobody released yet: in use, never leftovers. */
  private readonly isolated = new Set<string>();

  constructor(volumesDir: string) {
    this.volumesDir = path.resolve(volumesDir);
  }

  configPath(appId: string): string {
    this.assertAppId(appId);
    return path.join(this.volumesDir, appId, 'config');
  }

  storageDir(appId: string): string {
    this.assertAppId(appId);
    return path.join(this.volumesDir, appId, 'storage');
  }

  async prepareStorageDir(appId: string): Promise<string> {
    const storageDir = this.storageDir(appId);
    await mkdir(storageDir, { recursive: true, mode: 0o700 });
    return storageDir;
  }

  /** Where `writeConfig` keeps an App's configuration of one revision. */
  managedConfigPath(appId: string, revision: string): string {
    this.assertAppId(appId);
    this.assertAppId(revision);
    return path.join(
      this.volumesDir,
      appId,
      'configs',
      `config.${revision}.yml`,
    );
  }

  /**
   * Removes every file `writeIsolatedConfig` left for an App, such as when its Host stopped while one was in use. A
   * file handed out and not yet released (a backup running beside a restore) is in use and stays.
   */
  async removeIsolatedConfigs(appId: string): Promise<void> {
    this.assertAppId(appId);
    const directory = path.join(this.volumesDir, appId, 'preflight');
    for (const entry of await readdir(directory).catch(() => [])) {
      const file = path.join(directory, entry);
      if (/^config\.[0-9a-f-]+\.yml$/.test(entry) && !this.isolated.has(file))
        await rm(file, { force: true });
    }
  }

  /** Writes configuration to a file of its own under `<appId>/preflight/`, which the caller releases. */
  async writeIsolatedConfig(appId: string, content: string): Promise<string> {
    this.assertAppId(appId);
    const directory = path.join(this.volumesDir, appId, 'preflight');
    await mkdir(directory, { recursive: true, mode: 0o700 });
    const target = path.join(directory, `config.${randomUUID()}.yml`);
    this.isolated.add(target);
    try {
      await writeFile(target, content, { mode: 0o600, flag: 'wx' });
    } catch (error) {
      this.isolated.delete(target);
      throw error;
    }
    return target;
  }

  /** Removes a file `writeIsolatedConfig` handed out. */
  async releaseIsolatedConfig(file: string): Promise<void> {
    try {
      await rm(file, { force: true });
    } finally {
      this.isolated.delete(file);
    }
  }

  async writeConfig(
    appId: string,
    revision: string,
    content: string,
  ): Promise<string> {
    this.assertAppId(appId);
    this.assertAppId(revision);
    const directory = path.join(this.volumesDir, appId, 'configs');
    await mkdir(directory, { recursive: true, mode: 0o700 });
    const target = path.join(directory, `config.${revision}.yml`);
    const temporary = path.join(directory, `.${randomUUID()}.tmp`);
    try {
      await writeFile(temporary, content, { mode: 0o600, flag: 'wx' });
      await rename(temporary, target);
    } finally {
      await rm(temporary, { force: true });
    }
    return target;
  }

  /** Removes a managed configuration file with its backups (`<file>.bak.<revision>`). */
  async removeConfig(appId: string, configPath: string): Promise<void> {
    this.assertAppId(appId);
    const directory = path.join(this.volumesDir, appId, 'configs');
    if (path.dirname(configPath) !== directory) return;
    await rm(configPath, { force: true });
    await this.removeConfigBackups(appId, configPath);
  }

  /** The revision a managed configuration file was deployed with (`config.<revision>.yml`), or undefined for another file. */
  managedConfigRevision(appId: string, configPath: string): string | undefined {
    this.assertAppId(appId);
    if (
      path.resolve(path.dirname(configPath)) !==
      path.join(this.volumesDir, appId, 'configs')
    )
      return undefined;
    return /^config\.([a-zA-Z0-9_-]+)\.yml$/.exec(
      path.basename(configPath),
    )?.[1];
  }

  /**
   * Replaces a managed configuration file in place, keeping what it held as `<file>.bak.<backupRevision>`: the new
   * content is written beside it and renamed over it, so the file is always whole. A backup of the same revision is
   * never overwritten (publishes that name no revision keep it): the next free `<backupRevision>-<n>` is used instead.
   * Answers the backup's path.
   */
  async replaceConfig(
    appId: string,
    configPath: string,
    content: string,
    backupRevision: string,
  ): Promise<string> {
    const revision = this.managedConfigRevision(appId, configPath);
    if (!revision)
      throw new Error('App configuration is not managed by this host');
    this.assertAppId(backupRevision);
    const taken = new Set(await this.configBackups(appId, configPath));
    let backup = `${configPath}.bak.${backupRevision}`;
    for (let n = 2; taken.has(backup); n += 1)
      backup = `${configPath}.bak.${backupRevision}-${n}`;
    await copyFile(configPath, backup, fsConstants.COPYFILE_EXCL);
    try {
      await this.writeConfig(appId, revision, content);
    } catch (error) {
      await rm(backup, { force: true });
      throw error;
    }
    return backup;
  }

  /** Puts a backup taken by `replaceConfig` back in place of the file. */
  async restoreConfigBackup(
    appId: string,
    configPath: string,
    backup: string,
  ): Promise<void> {
    if (
      !this.managedConfigRevision(appId, configPath) ||
      !backup.startsWith(`${configPath}.bak.`)
    )
      throw new Error('App configuration is not managed by this host');
    await rename(backup, configPath);
  }

  /** Keeps the newest `keep` backups of a managed configuration file and removes the rest. */
  async pruneConfigBackups(
    appId: string,
    configPath: string,
    keep: number,
  ): Promise<void> {
    const backups = await this.configBackups(appId, configPath);
    const dated = await Promise.all(
      backups.map(async (file) => ({
        file,
        time: (await stat(file).catch(() => undefined))?.mtimeMs ?? 0,
      })),
    );
    // Backups written within the same clock tick keep their revision order: `bak.10` after `bak.9`, `bak.3-2` after `bak.3`.
    dated.sort(
      (a, b) => b.time - a.time || BACKUP_ORDER.compare(b.file, a.file),
    );
    for (const { file } of dated.slice(keep)) await rm(file, { force: true });
  }

  async removeConfigBackups(appId: string, configPath: string): Promise<void> {
    for (const file of await this.configBackups(appId, configPath))
      await rm(file, { force: true });
  }

  /** The backups `replaceConfig` kept of a managed configuration file. */
  async configBackups(appId: string, configPath: string): Promise<string[]> {
    if (!this.managedConfigRevision(appId, configPath)) return [];
    const prefix = `${path.basename(configPath)}.bak.`;
    const entries = await readdir(path.dirname(configPath)).catch(() => []);
    return entries
      .filter((entry) => entry.startsWith(prefix))
      .map((entry) => path.join(path.dirname(configPath), entry));
  }

  private assertAppId(appId: string): void {
    if (!/^[a-zA-Z0-9_-]+$/.test(appId)) {
      throw new Error(`Invalid app ID "${appId}"`);
    }
  }
}
