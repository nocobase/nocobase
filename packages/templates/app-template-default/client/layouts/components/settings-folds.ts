import { useState } from 'react';

import {
  routeKey,
  type RouteNavigationItem,
} from '../../routing/route-navigation.js';

/** Which categories of a settings menu the viewer folded, and how to change it. */
export interface SettingsFolds {
  readonly isFolded: (group: RouteNavigationItem) => boolean;
  readonly set: (group: RouteNavigationItem, folded: boolean) => void;
}

/**
 * Which categories the viewer folded. Every category starts open and keeps what the viewer chose across settings pages,
 * except that moving to a page opens its category again. The phone's sheet unmounts the menu whenever it closes, so the
 * application layout holds this, one per settings area, and passes it to `SettingsNavigation`.
 */
export function useSettingsFolds(
  items: readonly RouteNavigationItem[],
  selectedKey: string | undefined,
): SettingsFolds {
  const [state, setState] = useState<{
    readonly selectedKey: string | undefined;
    readonly folded: ReadonlySet<string>;
  }>({ selectedKey, folded: new Set() });
  if (state.selectedKey !== selectedKey) {
    const opened = items.find((group) => containsSelection(group, selectedKey));
    const folded = new Set(state.folded);
    if (opened) folded.delete(routeKey(opened.route));
    setState({ selectedKey, folded });
  }
  return {
    isFolded: (group) => state.folded.has(routeKey(group.route)),
    set: (group, fold) =>
      setState((current) => {
        const folded = new Set(current.folded);
        if (fold) folded.add(routeKey(group.route));
        else folded.delete(routeKey(group.route));
        return { ...current, folded };
      }),
  };
}

function containsSelection(
  item: RouteNavigationItem,
  id: string | undefined,
): boolean {
  return (
    routeKey(item.route) === id ||
    item.children.some((child) => containsSelection(child, id))
  );
}
