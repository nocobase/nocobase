import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

export function resolveTypeScript(rootDir) {
  const appCompiler = {
    name: 'TypeScript (tsc)',
    command: 'pnpm',
    args: ['exec', 'tsc'],
  };
  if (process.env.NOCOBASE_TSC === 'tsc') return appCompiler;

  const appManifest = path.join(rootDir, 'package.json');
  if (!existsSync(appManifest)) return appCompiler;
  const { devDependencies } = JSON.parse(readFileSync(appManifest, 'utf8'));
  if (!devDependencies?.['@nocobase/typescript7']) return appCompiler;

  const requireFromApp = createRequire(appManifest);
  try {
    const { version } = requireFromApp('typescript/package.json');
    if (Number(version.split('.')[0]) >= 7) return appCompiler;
  } catch (error) {
    if (error.code !== 'MODULE_NOT_FOUND') throw error;
  }

  let compilerPackage;
  try {
    compilerPackage = requireFromApp.resolve(
      '@nocobase/typescript7/package.json',
    );
  } catch (error) {
    if (error.code === 'MODULE_NOT_FOUND') return appCompiler;
    throw error;
  }

  const requireFromCompiler = createRequire(compilerPackage);
  const manifest = requireFromCompiler.resolve('typescript7/package.json');
  return {
    name: 'TypeScript 7',
    command: process.execPath,
    args: [path.join(path.dirname(manifest), 'bin', 'tsc'), '--checkers', '1'],
  };
}
