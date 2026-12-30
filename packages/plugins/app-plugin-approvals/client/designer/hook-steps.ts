import {
  START_HOOK_PHASES,
  type HookManifestItem,
} from '../../shared/definition.js';

/** The step a hook belongs to: its node, `start` for the applicant's moments, `end` after the approval ends. */
export function hookStep(item: HookManifestItem): string {
  if (item.nodeKey) return item.nodeKey;
  return (START_HOOK_PHASES as readonly string[]).includes(item.moment)
    ? 'start'
    : 'end';
}

/** The events defined at a step's moments; each moment holds at most one. */
export function stepHooks(
  items: readonly HookManifestItem[],
  step: string,
): readonly HookManifestItem[] {
  return items.filter((item) => hookStep(item) === step);
}

/** A moment can block when its event may reject what the person is doing. */
export function blockingPhase(phase: string): boolean {
  return phase === 'beforeStart' || phase === 'beforeAct';
}
