import type { HookMetadata } from './hooks.js';

export const START_HOOK_PHASES = ['beforeStart', 'afterStart'] as const;
export const NODE_HOOK_PHASES = [
  'afterEnter',
  'beforeAct',
  'afterAct',
  'afterLeave',
] as const;
export const CC_HOOK_PHASES = ['afterEnter', 'afterLeave'] as const;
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

/** Values the engine can actually produce at a moment (hooks.md section 3). */
/** The hook actions installed extensions' task actions report, for `beforeAct` and `afterAct` or `afterAct` only. */
export interface ExtensionHookActions {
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
  if (phase === 'afterEnd')
    outcome.push('approved', 'rejected', 'withdrawn', 'terminated');
  if (phase === 'afterLeave') {
    outcome.push('approved');
    if (nodeType !== 'cc') outcome.push('returned', 'cancelled');
    if (nodeType !== 'handle' && nodeType !== 'cc') outcome.push('rejected');
  }
  if ((phase === 'beforeAct' || phase === 'afterAct') && nodeType !== 'cc') {
    action.push('return', ...(extensions.act ?? []));
    if (nodeType !== 'handle') action.push('approve', 'reject');
    if (nodeType !== 'approve') action.push('done');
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
  if (nodeType === 'cc' && !/\.(afterEnter|afterLeave)$/.test(item.moment))
    return false;
  const allowed = hookConditions(item.moment, nodeType, extensions);
  return (
    (!item.when?.action ||
      item.when.action.some((a) => allowed.action.includes(a))) &&
    (!item.when?.outcome ||
      item.when.outcome.some((o) => allowed.outcome.includes(o)))
  );
}
