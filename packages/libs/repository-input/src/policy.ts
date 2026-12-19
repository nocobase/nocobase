import type {
  FilterAst,
  FilterBuilder,
  FilterNode,
  FilterShorthand,
  RepositoryRecord,
} from './types.js';

export type PolicyScalarValue = string | number | boolean | null | Date;

export type PolicyScope<TRecord extends object = RepositoryRecord> =
  | FilterShorthand<TRecord>
  | FilterAst
  | ((filter: FilterBuilder<TRecord>) => FilterNode);

export interface PolicyRef {
  readonly kind: 'policyRef';
  readonly target: string;
}

export interface ReadNode<TRecord extends object = RepositoryRecord> {
  readonly scope: true | PolicyScope<TRecord>;
  readonly fields?: false | readonly string[];
  readonly relations?: false | Readonly<Record<string, ReadNode | PolicyRef>>;
}

export interface RelationShapeNode {
  readonly fields?: false | readonly string[];
  readonly relations?: false | Readonly<Record<string, RelationWriteNode>>;
}

export interface ThroughNode {
  readonly through?: false | { readonly fields?: false | readonly string[] };
}

export interface RelationCreateNode extends RelationShapeNode, ThroughNode {}

export interface RelationWriteNode<TRecord extends object = RepositoryRecord> {
  readonly scope?: true | PolicyScope<TRecord>;
  readonly create?: RelationCreateNode;
  readonly update?: RelationShapeNode;
  readonly upsert?: {
    readonly create: RelationShapeNode;
    readonly update: RelationShapeNode;
  };
  readonly connect?: ThroughNode;
  readonly disconnect?: Readonly<Record<string, never>>;
  readonly set?: ThroughNode;
  readonly delete?: Readonly<Record<string, never>>;
}

export interface WriteNode<TRecord extends object = RepositoryRecord> {
  readonly scope: true | PolicyScope<TRecord>;
  readonly fields?: false | readonly string[];
  readonly relations?:
    false | Readonly<Record<string, RelationWriteNode<TRecord>>>;
}

export interface CreateNode<
  TRecord extends object = RepositoryRecord,
> extends WriteNode<TRecord> {
  readonly defaults?: Readonly<Record<string, PolicyScalarValue>>;
}

export interface DeleteNode<TRecord extends object = RepositoryRecord> {
  readonly scope: true | PolicyScope<TRecord>;
}

export interface RepositoryPolicy<TRecord extends object = RepositoryRecord> {
  readonly read: true | false | ReadNode<TRecord>;
  readonly create: true | false | CreateNode<TRecord>;
  readonly update: true | false | WriteNode<TRecord>;
  readonly delete: true | false | DeleteNode<TRecord>;
}
