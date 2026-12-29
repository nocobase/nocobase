import { containerBranches } from '../../shared/definition/node-paths.js';
import type {
  ApproveNode,
  HandleNode,
  FlowNode,
} from '../../shared/definition/types.js';
import { isSequential } from '../../shared/definition/approval-mode.js';
import { nodePolicy } from '../engine/policies.js';
import type { ApprovalCheckExtension } from '../spi.js';
import type { ActContext } from '../../shared/hooks.js';
import { actionAllowsSet } from './hook-set.js';

type WorkNode = ApproveNode | HandleNode;
type Action = string;

interface Probe {
  event: string;
  column: string;
  canSet: boolean;
  action?: Action;
  extra: object;
}

export const probeActor = { id: '0' };
const other = { id: '1' };

/** One representative call of an action a `beforeAct` hook answers in the hook check. */
export interface HookProbe {
  readonly action: Action;
  readonly needsComment?: boolean;
  readonly target?: ActContext<object>['target'];
  readonly holder?: { readonly id: string };
  readonly owner?: { readonly id: string };
  /** Whether the hook may set fields, as for a decision. */
  readonly canSet?: boolean;
  /** The task was added by another person, who holds the node's main task. */
  readonly added?: boolean;
}

function* actions(
  node: WorkNode,
  previous: string | undefined,
): Generator<HookProbe> {
  if (node.type === 'approve') {
    yield {
      action: 'approve',
      needsComment: node.actions?.approveNeedsComment ?? false,
    };
    if (node.actions?.reject !== false)
      yield {
        action: 'reject',
        needsComment: node.actions?.rejectNeedsComment ?? true,
      };
  } else
    yield {
      action: 'done',
      needsComment: node.actions?.doneNeedsComment ?? false,
    };
  const targets = node.actions?.return ?? ['applicant'];
  if (Array.isArray(targets)) {
    const target = targets.includes('applicant')
      ? 'applicant'
      : targets.includes('previous') || targets.includes('visited')
        ? previous
        : undefined;
    if (target)
      yield { action: 'return', needsComment: true, target: { node: target } };
  }
}

interface HookSite {
  node: Exclude<FlowNode, { type: 'branch' }>;
  previous: string | undefined;
}

/** A representative predecessor for returns. Sibling branches never precede one another. */
export function hookSites(nodes: readonly FlowNode[] | undefined): HookSite[] {
  const sites: HookSite[] = [];
  function walk(
    list: readonly FlowNode[],
    previous?: string,
  ): string | undefined {
    for (const node of list) {
      if (!node || typeof node.key !== 'string') continue;
      if (node.type === 'branch') {
        let last = previous;
        for (const branch of Array.isArray(node.branches)
          ? node.branches
          : []) {
          if (!Array.isArray(branch?.nodes)) continue;
          const end = walk(branch.nodes, previous);
          if (end !== previous) last = end;
        }
        previous = last;
      } else {
        sites.push({ node, previous });
        for (const child of containerBranches(node))
          walk([child.node], previous);
        if (node.type === 'approve' || node.type === 'handle')
          previous = node.key;
      }
    }
    return previous;
  }
  if (Array.isArray(nodes)) walk(nodes);
  return sites;
}

export function* hookProbes(
  sites: readonly HookSite[],
  messages: Record<string, string>,
  extensions: readonly ApprovalCheckExtension[] = [],
): Generator<Probe> {
  const registered = new Set<string>(
    extensions.flatMap(({ runtime }) => [...runtime.taskActions.keys()]),
  );
  const policies = extensions.map(({ runtime }) => runtime.policies);
  for (const resubmit of [false, true])
    yield {
      event: 'beforeStart',
      column: resubmit ? 'resubmit' : 'start',
      canSet: true,
      extra: { resubmit },
    };

  for (const { node, previous } of sites) {
    if (node.type !== 'approve' && node.type !== 'handle') continue;
    const event = 'node.' + node.key + '.beforeAct';
    const seats = extensions.find(({ runtime }) => runtime.seatResolver)
      ?.runtime.seatResolver;
    const probes: HookProbe[] = [
      ...actions(node, previous),
      ...extensions.flatMap(({ runtime }) =>
        [...runtime.taskActions.values()].flatMap(
          (handler) => handler.probes?.(node, probeActor, other) ?? [],
        ),
      ),
      ...(seats?.probes?.(node, probeActor, other) ?? []).filter(({ action }) =>
        registered.has(action),
      ),
    ];
    for (const {
      action,
      needsComment,
      target,
      holder = probeActor,
      owner,
      canSet,
      added = false,
    } of probes) {
      const fields = seats?.hookFields?.(owner ?? null);
      const name = node.name ?? 'node.' + node.key;
      yield {
        event,
        column: node.key,
        action,
        canSet: canSet ?? actionAllowsSet(action),
        extra: {
          node: {
            key: node.key,
            type: node.type,
            name: messages[name] ?? name,
            policy: nodePolicy(node, policies),
            verdict: { kind: 'continue' },
          },
          round: 1,
          assignees: (added ? [other, holder] : [holder]).map((person) => ({
            ...person,
            ...fields,
            vacant: false,
          })),
          task: {
            id: '0',
            user: holder,
            ...fields,
            kind: added ? 'addsign' : 'main',
            ...(added ? { addedBy: other } : {}),
            ...(!added && isSequential(node) ? { order: 1 } : {}),
          },
          action,
          comment: needsComment ? 'Comment' : null,
          ...(target ? { target } : {}),
          progress: {
            total: added ? 2 : 1,
            approved: 0,
            pending: added ? 2 : 1,
          },
          completes: ['approve', 'done', 'reject', 'return'].includes(action),
          auto: false,
          ...extensions.reduce(
            (fields, { runtime }) => ({
              ...fields,
              ...runtime.actionViews.hookFields?.(undefined, [], new Map()),
            }),
            {},
          ),
        },
      };
    }
  }
}
