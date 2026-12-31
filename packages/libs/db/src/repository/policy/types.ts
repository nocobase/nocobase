import type { FilterAst, RepositoryRecord } from '@nocobase/repository-input';
import type {
  CreateNode,
  DeleteNode,
  PolicyRef,
  PolicyScalarValue,
  PolicyScope,
  WriteNode,
} from '@nocobase/repository-input/internal/policy';

export type * from '@nocobase/repository-input/internal/policy';

/**
 * A read node as `narrow` accepts it: every member optional, all the way down.
 *
 * `scope` is optional here although it is required when a Policy is first
 * bound. The two are not in tension: binding must say everything out loud
 * because a half-written Policy reads as configured while leaving the rest
 * wide open, whereas a patch that omits a member is asking for it to stay as
 * it was — which can only keep or tighten what is already in force.
 */
export interface PartialReadNode<TRecord extends object = RepositoryRecord> {
  readonly scope?: true | PolicyScope<TRecord>;
  readonly fields?: false | readonly string[];
  readonly relations?:
    false | Readonly<Record<string, PartialReadNode | PolicyRef>>;
}

export type PartialRepositoryPolicy<TRecord extends object = RepositoryRecord> =
  {
    readonly read?: true | false | PartialReadNode<TRecord>;
    readonly create?: true | false | Partial<CreateNode<TRecord>>;
    readonly update?: true | false | Partial<WriteNode<TRecord>>;
    readonly delete?: true | false | Partial<DeleteNode<TRecord>>;
  };

export interface NormalizedReadNode {
  readonly scope: true | FilterAst;
  readonly fields: readonly string[];
  readonly relations: Readonly<Record<string, NormalizedReadNode | PolicyRef>>;
}

export interface NormalizedRelationWriteNode {
  readonly scope?: true | FilterAst;
  readonly create?: NormalizedRelationShapeNode;
  readonly update?: NormalizedRelationShapeNode;
  readonly upsert?: {
    readonly create: NormalizedRelationShapeNode;
    readonly update: NormalizedRelationShapeNode;
  };
  readonly connect?: NormalizedThroughNode;
  readonly disconnect?: Readonly<Record<string, never>>;
  readonly set?: NormalizedThroughNode;
  readonly delete?: Readonly<Record<string, never>>;
}

export interface NormalizedRelationShapeNode {
  readonly fields: readonly string[];
  readonly relations: Readonly<Record<string, NormalizedRelationWriteNode>>;
  readonly through?: false | { readonly fields: readonly string[] };
}

export interface NormalizedThroughNode {
  readonly through: false | { readonly fields: readonly string[] };
}

export interface NormalizedWriteNode {
  readonly scope: true | FilterAst;
  readonly fields: readonly string[];
  readonly relations: Readonly<Record<string, NormalizedRelationWriteNode>>;
}

export interface NormalizedCreateNode extends NormalizedWriteNode {
  readonly defaults: Readonly<Record<string, PolicyScalarValue>>;
}

export interface NormalizedDeleteNode {
  readonly scope: true | FilterAst;
}

export interface NormalizedRepositoryPolicy {
  readonly read: true | false | NormalizedReadNode;
  readonly create: true | false | NormalizedCreateNode;
  readonly update: true | false | NormalizedWriteNode;
  readonly delete: true | false | NormalizedDeleteNode;
}
