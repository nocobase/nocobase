/**
 * Walking a flow (`docs/approval/spec/engine.md` section 3.2): a sequence of nodes, a branch node holding sequences,
 * a finished branch going on after its branch node. Node keys are unique across the tree, so a position is a key.
 */
import {
  conditionHolds,
  ExpressionEvaluationError,
  ExpressionSyntaxError,
  type ExpressionScope,
} from '../../shared/expressions.js';
import type {
  CompiledBranch,
  CompiledBranchNode,
  CompiledNode,
  FlowModel,
} from '../compiler/index.js';

/** The node after `key`: its next sibling, or what follows the branch node its list belongs to. */
export function nodeAfter(
  model: FlowModel,
  key: string,
): CompiledNode | undefined {
  const place = model.places.get(key);
  if (!place) return undefined;
  const next = place.siblings[place.index + 1];
  if (next) return next;
  return place.parent ? nodeAfter(model, place.parent.node) : undefined;
}

/** The keys from the top of the flow down to `key`: `[branch, branchKey, …, key]`. */
export function pathOf(model: FlowModel, key: string): string[] {
  const path: string[] = [key];
  let place = model.places.get(key);
  while (place?.parent) {
    path.unshift(place.parent.node, place.parent.branch);
    place = model.places.get(place.parent.node);
  }
  return path;
}

/** The result of a step as conditions read it: what it marks as `numbers` stops being text. */
export function stepOutput(
  outcome: string | null,
  result: { readonly values?: unknown; readonly numbers?: readonly string[] },
): { outcome: string | null; values?: unknown } {
  const { values, numbers } = result;
  if (!numbers?.length || !values || typeof values !== 'object')
    return { outcome, values };
  const names = new Set(numbers);
  return {
    outcome,
    values: Object.fromEntries(
      Object.entries(values).map(([name, value]: [string, unknown]) => [
        name,
        names.has(name) &&
        typeof value === 'string' &&
        value.trim() !== '' &&
        !Number.isNaN(Number(value))
          ? Number(value)
          : value,
      ]),
    ),
  };
}

export interface BranchChoice {
  readonly branch: CompiledBranch | undefined;
  /** Conditions that could not be evaluated, taken as not holding (architecture.md section 3.3). */
  readonly errors: readonly {
    readonly branch: string;
    readonly message: string;
  }[];
}

/** The first branch whose condition holds, else the `else` branch. */
export function chooseBranch(
  node: CompiledBranchNode,
  scope: ExpressionScope,
): BranchChoice {
  const errors: { branch: string; message: string }[] = [];
  for (const branch of node.branches) {
    if (branch.else || branch.when === undefined) continue;
    try {
      if (branch.when instanceof ExpressionSyntaxError) throw branch.when;
      if (conditionHolds(branch.when, scope)) return { branch, errors };
    } catch (error) {
      if (
        error instanceof ExpressionEvaluationError ||
        error instanceof ExpressionSyntaxError
      )
        errors.push({ branch: branch.key, message: error.message });
      else throw error;
    }
  }
  const fallback =
    node.branches.find((branch) => branch.else) ??
    node.branches[node.branches.length - 1];
  return { branch: fallback, errors };
}
