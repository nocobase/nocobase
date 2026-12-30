import type {
  ApprovalNodeView,
  ApprovalPathStepView,
} from '../../shared/views.js';

/** A step with the child steps it holds; only a container has any. */
export interface StepGroup<T> {
  readonly item: T;
  readonly children: T[];
}

/** Puts each child under the closest container before it; a child without its container stands on its own. */
function group<T>(
  items: readonly T[],
  holds: (container: T, child: T) => boolean,
): StepGroup<T>[] {
  const groups: StepGroup<T>[] = [];
  for (const item of items) {
    const home = groups.filter((other) => holds(other.item, item)).at(-1);
    if (home) home.children.push(item);
    else groups.push({ item, children: [] });
  }
  return groups;
}

/** A round's steps, each visit of a container with the children that visit entered. */
export const groupNodes = (
  nodes: readonly ApprovalNodeView[],
): StepGroup<ApprovalNodeView>[] =>
  group(nodes, (container, child) =>
    child.containerId
      ? container.id === child.containerId
      : child.containerKey !== undefined &&
        container.key === child.containerKey,
  );

export const groupPath = (
  steps: readonly ApprovalPathStepView[],
): StepGroup<ApprovalPathStepView>[] =>
  group(
    steps,
    (container, child) =>
      child.containerKey !== undefined &&
      container.nodeKey === child.containerKey,
  );
