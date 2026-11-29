import { createHash, randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { version as esbuildVersion } from 'esbuild';
import { bundleModules, isModulePath } from './bundle.js';
import { compileModuleStyles } from './styles.js';
import type {
  RuntimeModuleSource,
  RuntimeHostManifest,
  RuntimeModuleOutput,
  RuntimeCompilerOptions,
} from './types.js';

export type {
  RuntimeModuleSource,
  RuntimeHostManifest,
  RuntimeModuleOutput,
  RuntimeCompilerOptions,
} from './types.js';

function hash(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}

/** Check saved dependencies before serving old versions after a host rebuild. */
export function incompatibleRuntimeImports(
  required: RuntimeModuleOutput['required'],
  manifest: RuntimeHostManifest,
): string[] {
  const problems: string[] = [];
  for (const [id, names] of Object.entries(required)) {
    const mod = manifest.modules[id];
    if (!mod) problems.push(id);
    else
      for (const name of names)
        if (!mod.exports.includes(name)) problems.push(id + '#' + name);
  }
  return problems;
}

export class RuntimeModuleCompiler {
  private host?: Promise<{
    manifest: RuntimeHostManifest;
    fingerprint: string;
  }>;
  private readonly pending = new Map<string, Promise<RuntimeModuleOutput>>();
  private readonly saved = new Map<string, RuntimeModuleOutput>();
  constructor(private readonly options: RuntimeCompilerOptions) {}

  private async readHost(): Promise<{
    manifest: RuntimeHostManifest;
    fingerprint: string;
  }> {
    const serialized = await readFile(
      path.join(this.options.clientDir, 'runtime-modules/manifest.json'),
      'utf8',
    );
    const manifest = JSON.parse(serialized) as RuntimeHostManifest;
    if (
      !manifest.modules ||
      Object.values(manifest.modules).some(
        (mod) => !isModulePath(mod.file) || !Array.isArray(mod.exports),
      )
    )
      throw new Error('Invalid runtime module manifest.');
    if (manifest.styles && !isModulePath(manifest.styles))
      throw new Error('Invalid runtime stylesheet.');
    const theme = manifest.styles
      ? await readFile(
          path.join(this.options.clientDir, manifest.styles),
          'utf8',
        )
      : '';
    return {
      manifest,
      fingerprint: hash(
        JSON.stringify([
          1,
          esbuildVersion,
          this.options.publicBase,
          serialized,
          theme,
        ]),
      ),
    };
  }
  private getHost(): Promise<{
    manifest: RuntimeHostManifest;
    fingerprint: string;
  }> {
    this.host ??= this.readHost().catch((error) => {
      this.host = undefined;
      throw error;
    });
    return this.host;
  }
  public async compatibility(
    required: RuntimeModuleOutput['required'],
  ): Promise<string[]> {
    return incompatibleRuntimeImports(
      required,
      (await this.getHost()).manifest,
    );
  }
  public async compile(
    source: RuntimeModuleSource,
  ): Promise<RuntimeModuleOutput> {
    const { manifest, fingerprint } = await this.getHost();
    const sorted = (map: Readonly<Record<string, string>>) =>
      Object.keys(map)
        .sort()
        .map((key) => [key, map[key]]);
    const key = hash(
      JSON.stringify([
        fingerprint,
        sorted(source.files),
        [...source.entries].sort(),
        sorted(source.assets ?? {}),
      ]),
    );
    const saved = this.saved.get(key);
    if (saved) {
      this.saved.delete(key);
      this.saved.set(key, saved);
      return saved;
    }
    let work = this.pending.get(key);
    if (!work) {
      work = this.loadOrBuild(key, source, manifest)
        .then((output) => {
          this.saved.set(key, output);
          if (this.saved.size > Math.max(0, this.options.memoryEntries ?? 32))
            this.saved.delete(this.saved.keys().next().value!);
          return output;
        })
        .finally(() => this.pending.delete(key));
      this.pending.set(key, work);
    }
    return work;
  }

  private async loadOrBuild(
    key: string,
    source: RuntimeModuleSource,
    manifest: RuntimeHostManifest,
  ): Promise<RuntimeModuleOutput> {
    const file = path.join(this.options.cacheDir, key + '.json');
    try {
      const cached = JSON.parse(
        await readFile(file, 'utf8'),
      ) as RuntimeModuleOutput;
      if (cached.files && cached.required) return cached;
    } catch (error) {
      if (
        !(error instanceof SyntaxError) &&
        (error as NodeJS.ErrnoException).code !== 'ENOENT'
      )
        throw error;
    }
    const bundled = await bundleModules(
      { ...source, entries: [...source.entries].sort() },
      manifest,
      manifest.publicBase ?? this.options.publicBase,
    );
    const css = manifest.styles
      ? await compileModuleStyles(
          this.options.clientDir,
          manifest.styles,
          source,
        )
      : '';
    const output = {
      files: { ...bundled.files, 'steps.css': css },
      required: bundled.required,
    };
    await mkdir(this.options.cacheDir, { recursive: true });
    const temporary = file + '.' + randomUUID();
    try {
      await writeFile(temporary, JSON.stringify(output), { mode: 0o600 });
      await rename(temporary, file);
    } finally {
      await rm(temporary, { force: true });
    }
    return output;
  }
}
export {
  RuntimeModuleHost,
  type RuntimeModuleProvider,
  type RuntimeModuleVersion,
} from './hosting.js';
