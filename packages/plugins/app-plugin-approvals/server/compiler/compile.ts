import { containerBranches } from '../../shared/definition/node-paths.js';
import type { ApprovalNodeTypes } from '../node-types.js';
import type { UsesScope } from '../../shared/user-scope.js';
import {
  sharedDocumentFields,
  unsafeDocumentReferences,
} from '../definitions/document-templates.js';
import { readNoticeConfig } from '../../shared/notifications/config-files.js';
import { flattenMessages } from '../../shared/definition/locale.js';
export { flattenMessages } from '../../shared/definition/locale.js';
import { NOTIFICATIONS_FILE } from '../../shared/notifications/templates.js';
import {
  ExpressionSyntaxError,
  parseExpression,
  referencedFields,
} from '../../shared/expressions.js';
import type {
  ApprovalInfo,
  ApproveNode,
  BranchNode,
  CcNode,
  FieldAccess,
  FieldPermissions,
  Flow,
  FlowNode,
  HandleNode,
} from '../../shared/definition/types.js';
import { allowsDraft } from '../../shared/definition/types.js';
import type {
  CompiledBranch,
  CompiledNode,
  FlowModel,
  NodePlace,
  StoredEnv,
} from './model.js';
import {
  MODEL_FILE,
  parseDocumentModel,
} from '../../shared/definition/model.js';

/** What a version holds that the model is built from. */
export interface CompilableVersion {
  readonly id: string | number;
  readonly no?: number;
  readonly revision?: number;
  readonly key: string;
  readonly hash: string;
  readonly envHash: string;
  /** Path → content; a valid package (the version passed the checks when it was created). */
  readonly files: Readonly<Record<string, string>>;
  readonly env: StoredEnv;
}

export class FlowCompileError extends Error {
  public constructor(message: string) {
    super(message);
    this.name = 'FlowCompileError';
  }
}

function json<T>(files: Readonly<Record<string, string>>, path: string): T {
  const text = files[path];
  if (text === undefined)
    throw new FlowCompileError(`The version has no ${path}.`);
  try {
    return JSON.parse(text) as T;
  } catch {
    throw new FlowCompileError(`The version's ${path} is not valid JSON.`);
  }
}

function compileNode(
  node: FlowNode,
  env: StoredEnv,
  usesScope: UsesScope,
  types?: ApprovalNodeTypes,
): CompiledNode {
  const base = {
    ...((node.type === 'approve' || node.type === 'handle') &&
    [node.assignee].flat().some((entry) => usesScope(entry.type))
      ? { scope: env.scopes?.[node.key] ?? [] }
      : {}),
    key: node.key,
    name: node.name ?? `node.${node.key}`,
    ...(node.description === undefined
      ? {}
      : { description: node.description }),
  };
  const users = [...(env.nodes?.[node.key]?.users ?? [])];
  switch (node.type) {
    case 'approve':
      return compileApprove(node, base, users);
    case 'handle':
      return compileHandle(node, base, users);
    case 'branch':
      return compileBranch(node, base, env, usesScope, types);
    case 'cc':
      return compileCc(node, base, users);
    default: {
      const custom =
        node as import('../../shared/definition/types.js').PluginNode;
      const children = containerBranches(node);
      const stepKeys = new Set<string>();
      const branches = children.map(
        ({ node: child, when }): CompiledBranch => ({
          key: child.key,
          name: child.name ?? child.key,
          else: false,
          when: compileCondition(when, stepKeys),
          nodes: [compileNode(child, env, usesScope, types)],
        }),
      );
      return {
        ...base,
        type: 'plugin',
        ...(children.length || types?.get(custom.type)?.container
          ? { container: { branches, stepKeys: [...stepKeys] } }
          : {}),
        pluginType: custom.type,
        compiled: types
          ?.get(custom.type)
          ?.compile(custom.config, { key: custom.key, users }),
      };
    }
  }
}

type Base = Pick<CompiledNode, 'key' | 'name' | 'description'>;

function compileApprove(
  node: ApproveNode,
  base: Base,
  users: string[],
): CompiledNode {
  const actions = node.actions ?? {};
  return {
    ...node,
    ...base,
    type: 'approve',
    mode: node.mode ?? 'any',
    actions: {
      ...actions,
      approveNeedsComment: actions.approveNeedsComment ?? false,
      rejectNeedsComment: actions.rejectNeedsComment ?? true,
      reject: actions.reject ?? true,
      return: actions.return === false ? [] : (actions.return ?? ['applicant']),
    },
    users: [node.assignee].flat().some((entry) => entry.type === 'env')
      ? users
      : [],
  };
}

function compileHandle(
  node: HandleNode,
  base: Base,
  users: string[],
): CompiledNode {
  const actions = node.actions ?? {};
  return {
    ...node,
    ...base,
    type: 'handle',
    mode: node.mode ?? 'any',
    actions: {
      ...actions,
      doneNeedsComment: actions.doneNeedsComment ?? false,
      return: actions.return === false ? [] : (actions.return ?? ['applicant']),
    },
    users: [node.assignee].flat().some((entry) => entry.type === 'env')
      ? users
      : [],
  };
}

function compileCondition(
  source: string | undefined,
  stepKeys: Set<string>,
): CompiledBranch['when'] {
  let when: CompiledBranch['when'];
  if (source !== undefined) {
    try {
      when = parseExpression(source);
      for (const reference of referencedFields(when))
        if (reference.scope === 'steps') stepKeys.add(reference.step);
    } catch (error) {
      if (!(error instanceof ExpressionSyntaxError)) throw error;
      when = error; // Editable versions can be previewed before passing the publish check.
    }
  }
  return when;
}
function compileBranch(
  node: BranchNode,
  base: Base,
  env: StoredEnv,
  usesScope: UsesScope,
  types?: ApprovalNodeTypes,
): CompiledNode {
  const stepKeys = new Set<string>();
  const branches = (node.branches ?? []).map((branch): CompiledBranch => {
    const when = compileCondition(branch.when, stepKeys);
    return {
      key: branch.key,
      name: branch.name ?? `br.${node.key}.${branch.key}`,
      ...(when === undefined ? {} : { when }),
      else: branch.else === true,
      nodes: branch.nodes.map((child) =>
        compileNode(child, env, usesScope, types),
      ),
    };
  });
  return { ...base, type: 'branch', branches, stepKeys: [...stepKeys] };
}

function compileCc(node: CcNode, base: Base, users: string[]): CompiledNode {
  return {
    ...base,
    type: 'cc',
    ...(node.notifications ? { notifications: node.notifications } : {}),
    to: node.to,
    users: node.to.some((recipient) => recipient.type === 'env') ? users : [],
  };
}

function index(
  nodes: readonly CompiledNode[],
  places: Map<string, NodePlace>,
  parent?: NodePlace['parent'],
  container = false,
): void {
  nodes.forEach((node, position) => {
    places.set(node.key, {
      node,
      index: position,
      ...(container ? { container: true } : {}),
      siblings: nodes,
      ...(parent ? { parent } : {}),
    });
    if (node.type === 'plugin')
      for (const branch of node.container?.branches ?? [])
        index(
          branch.nodes,
          places,
          { node: node.key, branch: branch.key },
          true,
        );
    if (node.type === 'branch')
      for (const branch of node.branches)
        index(branch.nodes, places, { node: node.key, branch: branch.key });
  });
}

/** Builds the model of a version. Throws {@link FlowCompileError} when a required file is missing or unreadable. */

export function compileVersion(
  version: CompilableVersion,
  usesScope: UsesScope = () => false,
  types?: ApprovalNodeTypes,
): FlowModel {
  const { files, env } = version;
  const approval = json<ApprovalInfo>(files, 'approval.json');
  const flow = json<Flow>(files, 'flow.json');
  const documentModel = parseDocumentModel(files[MODEL_FILE]);
  if (!documentModel)
    throw new FlowCompileError(`Invalid or missing ${MODEL_FILE}.`);
  const permissions = json<FieldPermissions>(files, 'permissions.json');
  const sharedFields = sharedDocumentFields(flow.nodes, permissions);
  const nodes = flow.nodes.map((node) =>
    compileNode(node, env, usesScope, types),
  );
  const places = new Map<string, NodePlace>();
  index(nodes, places);

  const columns = new Map<string, Map<string, FieldAccess>>();
  for (const [field, cells] of Object.entries(permissions.fields))
    if (Object.hasOwn(documentModel.properties, field))
      for (const [column, access] of Object.entries(cells)) {
        if (access === 'hide') continue;
        let fields = columns.get(column);
        if (!fields)
          columns.set(column, (fields = new Map<string, FieldAccess>()));
        fields.set(field, access);
      }
  const empty: ReadonlyMap<string, FieldAccess> = new Map();

  const locales = new Map<string, Readonly<Record<string, string>>>();
  for (const [path, text] of Object.entries(files)) {
    const match = /^locales\/([^/]+)\.json$/.exec(path);
    if (!match) continue;
    try {
      const messages = JSON.parse(text) as unknown;
      if (messages && typeof messages === 'object' && !Array.isArray(messages))
        locales.set(match[1], flattenMessages(messages));
    } catch {
      // The checks report a broken locale file; the model goes without it.
    }
  }

  const settings = flow.settings ?? {};
  const initiators =
    flow.start?.allUsers === true ? [] : (flow.start?.initiators ?? []);
  return Object.freeze({
    versionId: String(version.id),
    revision: version.revision ?? 0,
    versionNo: version.no ?? 1,
    key: version.key,
    hash: version.hash,
    envHash: version.envHash,
    env,
    approval,
    sharedFields,
    unsafeReferences: unsafeDocumentReferences(approval, sharedFields, (name) =>
      Object.hasOwn(documentModel.properties, name),
    ),
    documentModel,
    notifications: readNoticeConfig(files[NOTIFICATIONS_FILE]) ?? {},
    start: {
      ...(flow.start?.allUsers === true ? { allUsers: true } : {}),
      draft: allowsDraft(flow.start),
      ...(initiators.some((entry) => usesScope(entry.type))
        ? { scope: env.scopes?.start ?? [] }
        : {}),
      initiators,
      users: flow.start?.allUsers ? [] : [...(env.start?.users ?? [])],
    },
    settings: {
      ...settings,
      withdraw: settings.withdraw ?? 'beforeFirstAction',
      ...(settings.onEmpty ? { onEmpty: settings.onEmpty } : {}),
      onApplicant: settings.onApplicant ?? 'normal',
    },
    nodes,
    places,
    access: (column: string, field: string): FieldAccess =>
      columns.get(column)?.get(field) ?? 'hide',
    columnFields: (column: string) => columns.get(column) ?? empty,
    locales,
    files: new Map(Object.entries(files)),
  });
}
