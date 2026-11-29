import { isModulePath } from './bundle.js';
import type { RuntimeModuleCompiler } from './index.js';
import type { RuntimeModuleOutput, RuntimeModuleSource } from './types.js';

export interface RuntimeModuleVersion {
  readonly key: string;
  readonly hash: string;
}
export interface RuntimeModuleProvider {
  /** Check the caller and locate this exact revision before the host reads any artifact. */
  authorize(
    version: RuntimeModuleVersion,
    request: Request,
  ): Promise<'published' | 'draft' | null>;
  load(version: RuntimeModuleVersion): Promise<RuntimeModuleSource | null>;
  /** Startup can check stored import metadata without opening every source package. */
  versions?(): AsyncIterable<
    RuntimeModuleVersion & {
      readonly required: RuntimeModuleOutput['required'];
      readonly current: boolean;
    }
  >;
  incompatible?(
    version: RuntimeModuleVersion,
    problems: readonly string[],
  ): Promise<void>;
}
export class RuntimeModuleHost {
  private readonly providers = new Map<string, RuntimeModuleProvider>();
  constructor(private readonly compiler: RuntimeModuleCompiler) {}

  public register(owner: string, provider: RuntimeModuleProvider): () => void {
    if (this.providers.has(owner))
      throw new Error('Duplicate runtime module source: ' + owner);
    this.providers.set(owner, provider);
    return () => {
      if (this.providers.get(owner) === provider) this.providers.delete(owner);
    };
  }

  /** Call at publication to compile once and retain the returned import metadata with the version. */
  public async precompile(
    owner: string,
    version: RuntimeModuleVersion,
  ): Promise<RuntimeModuleOutput> {
    const source = await this.providers.get(owner)?.load(version);
    if (!source) throw new Error('Runtime module source not found.');
    return this.compiler.compile(source);
  }

  public async prepare(): Promise<void> {
    for (const [owner, provider] of this.providers) {
      if (!provider.versions) continue;
      for await (const version of provider.versions()) {
        const problems = await this.compiler.compatibility(version.required);
        if (problems.length) await provider.incompatible?.(version, problems);
        else if (version.current) {
          try {
            await this.precompile(owner, version);
          } catch (error) {
            if (!provider.incompatible) throw error;
            await provider.incompatible(version, [
              error instanceof Error ? error.message : String(error),
            ]);
          }
        }
      }
    }
  }

  /** Use inside the plugin's documented GET route, after the host authentication middleware. */
  public async serve(
    owner: string,
    version: RuntimeModuleVersion,
    file: string,
    request: Request,
  ): Promise<Response> {
    const missing = () =>
      new Response(null, {
        status: 404,
        headers: { 'Cache-Control': 'no-store' },
      });
    const provider = this.providers.get(owner);
    if (!provider || !isModulePath(file)) return missing();
    const access = await provider.authorize(version, request);
    if (!access) return missing();
    const source = await provider.load(version);
    if (!source) return missing();
    const output = await this.compiler.compile(source);
    if (!Object.hasOwn(output.files, file)) return missing();
    const headers = new Headers({
      'Cache-Control':
        access === 'published'
          ? 'public, max-age=31536000, immutable'
          : 'no-store',
      Vary: 'Authorization, Cookie, X-API-Key',
      'X-Content-Type-Options': 'nosniff',
      'Content-Type': file.endsWith('.js')
        ? 'text/javascript; charset=utf-8'
        : file.endsWith('.css')
          ? 'text/css; charset=utf-8'
          : 'application/json; charset=utf-8',
    });
    return new Response(output.files[file], { headers });
  }
}
