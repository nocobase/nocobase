// The UI component check of the development Skill (`scripts/check-ui-components.mjs`), run by `pnpm lint` after
// oxlint so that running lint also checks the controls, styling and validation the frontend rules name.
//
// Only the app owns these built-in pages. The checker also scans local packages with their own primitive directories.
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

const TEMPLATE_PAGES = new Set(['auth', 'home', 'me', 'settings']);
const CHECKER = 'nocobase-app-development/scripts/check-ui-components.mjs';

const rootIndex = process.argv.indexOf('--root');
const root = path.resolve(
  rootIndex === -1 ? process.cwd() : process.argv[rootIndex + 1],
);

/** The application's synced copy of the Skill first, then the installed `@nocobase/app-skills` package. */
function findChecker() {
  const synced = path.join(root, '.agents/skills', CHECKER);
  if (existsSync(synced)) return synced;
  for (const base of [path.join(root, 'package.json'), import.meta.url]) {
    try {
      const manifest = createRequire(base).resolve(
        '@nocobase/app-skills/package.json',
      );
      const installed = path.join(path.dirname(manifest), 'skills', CHECKER);
      if (existsSync(installed)) return installed;
    } catch {
      // Not installed from here; try the next place.
    }
  }
  return undefined;
}

const pagesDirectory = path.join(root, 'client/pages');
const businessPages = existsSync(pagesDirectory)
  ? readdirSync(pagesDirectory, { withFileTypes: true })
      .filter((entry) => !TEMPLATE_PAGES.has(entry.name))
      .map((entry) => path.join('client/pages', entry.name))
  : [];
const checker = findChecker();
if (!checker) {
  console.error(
    'UI component check: cannot find check-ui-components.mjs. Run `pnpm nocobase skills sync` or install the development dependencies.',
  );
  process.exit(2);
}
const result = spawnSync(
  process.execPath,
  [checker, '--root', root, '--packages', ...businessPages],
  { stdio: 'inherit' },
);
process.exit(result.status ?? 1);
