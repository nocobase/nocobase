// Codex's state directory (`CODEX_HOME`) is outside disposable attempt worktrees: its sessions,
// history and logs stay with the task, so runs on the same subject can resume their thread, while the login and the
// person's settings come from the real `~/.codex` through links to `auth.json` and `config.toml`. Its downloaded
// plugin bundles (`plugins/`) and plugin catalog (`cache/`) and personal skills (`skills/`) are shared too.
// The adapter registers run-specific skills separately through skills/extraRoots/set.
import { existsSync, lstatSync } from 'node:fs';
import { mkdir, readdir, realpath, rm, rmdir, symlink } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

/** The files the workspace's Codex home links from the real one, when the real one has them. */
export const CODEX_HOME_LINKS: readonly string[] = ['auth.json', 'config.toml'];

/** The directories the workspace's Codex home shares with the real one, created there when missing. */
export const CODEX_HOME_SHARED_DIRS: readonly string[] = [
  'plugins',
  'cache',
  'skills',
];

/** Creates `dir` with links to the login, settings, plugin caches and skills in `realCodexHome`. Returns `dir`. */
export async function prepareCodexHome(
  dir: string,
  realCodexHome: string = process.env.CODEX_HOME ??
    path.join(os.homedir(), '.codex'),
): Promise<string> {
  await mkdir(dir, { recursive: true, mode: 0o700 });
  for (const entry of CODEX_HOME_SHARED_DIRS)
    await mkdir(path.join(realCodexHome, entry), {
      recursive: true,
      mode: 0o700,
    });
  for (const entry of [...CODEX_HOME_LINKS, ...CODEX_HOME_SHARED_DIRS]) {
    const source = path.join(realCodexHome, entry);
    const target = path.join(dir, entry);
    if (!existsSync(source)) continue;
    const existing = lstatSync(target, { throwIfNoEntry: false });
    if (existing) {
      if (entry !== 'skills' || !existing.isDirectory()) continue;
      if ((await realpath(target)) === (await realpath(source))) continue;

      // Older homes may contain only Codex's regenerable built-ins.
      // Never recursively remove skills itself, even if a file appears after readdir.
      const entries = await readdir(target, { withFileTypes: true });
      if (
        entries.some((item) => item.name !== '.system' || !item.isDirectory())
      )
        continue;
      if (entries.length)
        await rm(path.join(target, '.system'), { recursive: true });
      await rmdir(target);
    }
    await symlink(source, target);
  }
  return dir;
}
