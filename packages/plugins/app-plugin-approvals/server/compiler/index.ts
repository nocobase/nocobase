/** Compiles versions to flow models, caching them by content and environment hash (architecture.md section 3). */
import type { ApprovalNodeTypes } from '../node-types.js';
import type { UsesScope } from '../../shared/user-scope.js';
import { compileVersion, type CompilableVersion } from './compile.js';
import type { FlowModel } from './model.js';

export { compileVersion, FlowCompileError } from './compile.js';
export type { CompilableVersion } from './compile.js';
export type * from './model.js';

/** How many models a process keeps; the least recently used goes first. */
const CACHE_SIZE = 256;

export class FlowCompiler {
  private readonly cache = new Map<
    string,
    {
      model: FlowModel;
      types: ApprovalNodeTypes | undefined;
      usesScope: UsesScope | undefined;
    }
  >();

  public constructor(private readonly size: number = CACHE_SIZE) {}

  /** The model of `version`. Two versions with the same content and people share it, apart from their ids. */
  public compile(
    version: CompilableVersion,
    usesScope?: UsesScope,
    types?: ApprovalNodeTypes,
  ): FlowModel {
    const cacheKey = `${version.key}\0${version.id}\0${version.revision ?? 0}\0${version.hash}\0${version.envHash}`;
    const cached = this.cache.get(cacheKey);
    if (cached && cached.types === types && cached.usesScope === usesScope) {
      this.cache.delete(cacheKey);
      this.cache.set(cacheKey, cached);
      return cached.model;
    }
    const model = compileVersion(version, usesScope, types);
    this.cache.set(cacheKey, { model, usesScope, types });
    if (this.cache.size > this.size)
      this.cache.delete(this.cache.keys().next().value as string);
    return model;
  }
}
