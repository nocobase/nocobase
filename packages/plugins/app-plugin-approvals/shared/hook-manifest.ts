import {
  NODE_TYPES,
  nodeHookPhases,
  type PluginNodeHooks,
} from './definition/node-types.js';
export { NODE_HOOK_PHASES, CC_HOOK_PHASES } from './definition/node-types.js';
import type { HookMetadata } from './hooks.js';

export const START_HOOK_PHASES = ['beforeStart', 'afterStart'] as const;
export const END_HOOK_PHASES = ['afterEnd'] as const;
export interface HookEffects {
  readonly dataAccess?: readonly import('./definition/access.js').HookAccess[];
  readonly reads: readonly string[];
  readonly writes: readonly string[];
  readonly functions: readonly string[];
  readonly setFields: readonly string[];
  readonly setsRefKey: boolean;
}
export interface HookManifestItem extends Partial<HookMetadata> {
  readonly id: string;
  readonly moment: string;
  readonly scope: 'approval' | 'node';
  readonly nodeKey?: string;
  readonly blocking: boolean;
  readonly line?: number;
  readonly file?: string;
  readonly detectedEffects: HookEffects;
}

export type HookManifest = readonly HookManifestItem[];

/** What installed extensions add to hooks. */
export interface ExtensionHookActions {
  /** The plugin step types with hooks. */
  readonly nodeTypes?: ReadonlyMap<string, PluginNodeHooks>;
  /** The hook actions their task actions report, for `beforeAct` and `afterAct` or `afterAct` only. */
  readonly act?: readonly string[];
  readonly afterAct?: readonly string[];
}

export function hookConditions(
  moment: string,
  nodeType?: string,
  extensions: ExtensionHookActions = {},
): { action: readonly string[]; outcome: readonly string[] } {
  const phase = moment.split('.').at(-1);
  const action: string[] = [];
  const outcome: string[] = [];
  if (phase === 'afterEnd' && nodeType === undefined)
    outcome.push('approved', 'rejected', 'withdrawn', 'terminated');
  // Runtime declaration validation has no flow, so accept the union of supported conditions.
  const types = NODE_TYPES.filter(
    (type) =>
      (nodeType === undefined || type.type === nodeType) &&
      type.hooks.some((hook) => hook === phase),
  );
  if (phase === 'afterLeave') {
    const plugins = [...(extensions.nodeTypes ?? [])].filter(
      ([type, { hooks }]) =>
        (nodeType === undefined || type === nodeType) && hooks.includes(phase),
    );
    outcome.push(
      ...new Set([
        ...types.flatMap((type) => type.hookOutcomes),
        ...plugins.flatMap(([, { outcomes }]) => outcomes),
      ]),
    );
  }
  if (types.length && (phase === 'beforeAct' || phase === 'afterAct')) {
    action.push(
      ...new Set(types.flatMap((type) => type.hookActions)),
      ...(extensions.act ?? []),
    );
    if (phase === 'afterAct')
      action.push('autoApprove', ...(extensions.afterAct ?? []));
  }
  return { action, outcome };
}

export function appliesToNode(
  item: HookManifestItem,
  nodeType: string,
  extensions?: ExtensionHookActions,
): boolean {
  const phase = item.moment.split('.').at(-1);
  if (
    !nodeHookPhases(nodeType, extensions?.nodeTypes).some(
      (hook) => hook === phase,
    )
  )
    return false;
  const allowed = hookConditions(item.moment, nodeType, extensions);
  return (
    (!item.when?.action ||
      item.when.action.some((a) => allowed.action.includes(a))) &&
    (!item.when?.outcome ||
      item.when.outcome.some((o) => allowed.outcome.includes(o)))
  );
}
