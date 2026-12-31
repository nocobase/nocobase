import { createRequire } from 'node:module';
import type ts from 'typescript6';

let compiler: typeof ts | undefined;

/** Extensions that ship the compiler can provide it from their own dependency tree. */
export function registerTypeScript(value: unknown): void {
  if (!value || typeof value !== 'object' || !('createProgram' in value))
    throw new Error('Expected the TypeScript compiler API.');
  compiler = value as typeof ts;
}

export function hasCompiler(): boolean {
  if (compiler) return true;
  const local = createRequire(import.meta.url);
  let config: string;
  try {
    config = local.resolve('@nocobase/dev-config/package.json');
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'MODULE_NOT_FOUND')
      return false;
    throw error;
  }
  registerTypeScript(createRequire(config)('typescript6'));
  return true;
}

export function requireCompiler(): typeof ts {
  if (!hasCompiler())
    throw new Error(
      'Approval type checking requires TypeScript. Rebuild the application with development dependencies installed.',
    );
  return compiler!;
}
