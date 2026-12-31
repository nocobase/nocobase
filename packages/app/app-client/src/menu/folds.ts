import { useState } from 'react';

import type { MenuNode } from './primitives.js';
import { routeKey, type RouteNavigationItem } from './route-match.js';

/** Which collapsible containers (`submenu` or collapsible `group`) of a composed menu are folded, and how to change it. */
export interface MenuFolds {
  readonly isFolded: (id: string, defaultOpen?: boolean) => boolean;
  readonly set: (id: string, folded: boolean) => void;
}

export type SettingsFolds = MenuFolds;

/**
 * Tracks the open/folded state of collapsible menu nodes (`submenu` defaults to folded; collapsible `group` defaults to
 * open). User toggles persist across pages, and navigating to a page inside a folded container opens every ancestor
 * container along its path. Held by the application layout so closing the phone's sheet does not discard what the
 * viewer toggled.
 */
export function useMenuFolds(
  nodes: readonly MenuNode[],
  selectedKey: string | undefined,
): MenuFolds {
  const defaults = collectDefaultOpen(nodes);
  const ancestors = ancestorCollapsibleIds(nodes, selectedKey);
  const [state, setState] = useState<{
    readonly selectedKey: string | undefined;
    readonly applied: boolean;
    readonly openById: ReadonlyMap<string, boolean>;
  }>(() => ({
    selectedKey,
    applied: ancestors.length > 0,
    openById: new Map(ancestors.map((id) => [id, true])),
  }));

  if (
    state.selectedKey !== selectedKey ||
    (!state.applied && ancestors.length > 0)
  ) {
    const openById = new Map(state.openById);
    for (const id of ancestors) openById.set(id, true);
    setState({
      selectedKey,
      applied: ancestors.length > 0,
      openById,
    });
  }

  return {
    isFolded: (id, fallbackDefaultOpen = true) => {
      const explicit = state.openById.get(id);
      if (explicit !== undefined) return !explicit;
      const defaultOpen = defaults.get(id) ?? fallbackDefaultOpen;
      return !defaultOpen;
    },
    set: (id, folded) =>
      setState((current) => {
        const openById = new Map(current.openById);
        openById.set(id, !folded);
        return { ...current, openById };
      }),
  };
}

export const useSettingsFolds: (
  nodes: readonly MenuNode[],
  selectedKey: string | undefined,
) => MenuFolds = useMenuFolds;

function collectDefaultOpen(
  nodes: readonly MenuNode[],
  out = new Map<string, boolean>(),
): Map<string, boolean> {
  for (const node of nodes) {
    if (node.kind === 'submenu') {
      out.set(node.id, node.defaultOpen ?? false);
      collectDefaultOpen(node.children, out);
    } else if (node.kind === 'group') {
      if (node.collapsible) out.set(node.id, node.defaultOpen ?? true);
      collectDefaultOpen(node.children, out);
    }
  }
  return out;
}

function routeItemMatches(
  entry: RouteNavigationItem,
  selectedKey: string,
): boolean {
  if (routeKey(entry.route) === selectedKey) return true;
  if (entry.activeRouteKeys?.includes(selectedKey)) return true;
  return entry.children.some((child) => routeItemMatches(child, selectedKey));
}

function ancestorCollapsibleIds(
  nodes: readonly MenuNode[],
  selectedKey: string | undefined,
): string[] {
  if (!selectedKey) return [];
  const path: string[] = [];
  const visit = (list: readonly MenuNode[]): boolean => {
    for (const node of list) {
      if (node.kind === 'item') {
        if (routeItemMatches(node.item, selectedKey)) return true;
      } else if (node.kind === 'submenu' || node.kind === 'group') {
        if (visit(node.children)) {
          if (node.kind === 'submenu' || node.collapsible) path.push(node.id);
          return true;
        }
      }
    }
    return false;
  };
  visit(nodes);
  return path;
}
