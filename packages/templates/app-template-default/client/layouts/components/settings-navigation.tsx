import { useTranslation } from '@nocobase/i18n/client';
import { ChevronRight, Search, X } from 'lucide-react';
import { useId, useState, type ReactElement } from 'react';

import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '#components/ui/collapsible';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from '#components/ui/input-group';
import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  useSidebar,
} from '#components/ui/sidebar';

import {
  routeKey,
  type RouteNavigationItem,
} from '../../routing/route-navigation.js';
import { NavigationItem } from './navigation-menu.js';

/**
 * The System settings menu: a search box that filters the entries by their own or their category's name, then each
 * category as a group that folds under its heading, with its entry count. The category holding the current page starts
 * open, and so does the one a page opened from elsewhere moves into; the others keep what the viewer chose. While a
 * search is typed every matching category is open. In the desktop icon mode the search box and headings hide and every
 * entry keeps its icon.
 */
export function SettingsNavigation({
  items,
  label,
  selectedKey,
}: {
  /** The categories of `buildSettingsNavigation`, each over its modules. */
  readonly items: readonly RouteNavigationItem[];
  readonly label: string;
  readonly selectedKey: string | undefined;
}): ReactElement {
  const { t } = useTranslation();
  const { state, isMobile } = useSidebar();
  const iconOnly = state === 'collapsed' && !isMobile;
  const [query, setQuery] = useState('');
  const folded = useFoldedGroups(items, selectedKey);
  const searchId = useId();
  const needle = iconOnly ? '' : query.trim().toLocaleLowerCase();
  const title = (item: RouteNavigationItem): string => {
    const key = item.route.navigation?.title ?? '';
    return t(key, { ns: item.route.packageName, defaultValue: key });
  };
  const groups = items
    .map((group) => {
      if (!needle || title(group).toLocaleLowerCase().includes(needle))
        return { group, children: group.children };
      return {
        group,
        children: group.children.filter((child) =>
          title(child).toLocaleLowerCase().includes(needle),
        ),
      };
    })
    .filter(({ children }) => children.length > 0);
  const searchLabel = t('settings.search', { defaultValue: 'Find a setting' });

  return (
    <nav aria-label={label} data-navigation='settings'>
      <div className='px-2 pb-1 group-data-[collapsible=icon]:hidden'>
        <InputGroup className='h-8 bg-background'>
          <InputGroupAddon>
            <Search aria-hidden='true' />
          </InputGroupAddon>
          <InputGroupInput
            id={searchId}
            type='search'
            // The clear button below replaces the browser's own.
            className='[&::-webkit-search-cancel-button]:appearance-none'
            aria-label={searchLabel}
            placeholder={searchLabel}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Escape' && query) {
                event.stopPropagation();
                setQuery('');
              }
            }}
          />
          {query ? (
            <InputGroupAddon align='inline-end'>
              <InputGroupButton
                size='icon-xs'
                aria-label={t('settings.clearSearch', {
                  defaultValue: 'Clear search',
                })}
                onClick={() => {
                  setQuery('');
                  document.getElementById(searchId)?.focus();
                }}
              >
                <X aria-hidden='true' />
              </InputGroupButton>
            </InputGroupAddon>
          ) : null}
        </InputGroup>
      </div>
      {groups.length === 0 ? (
        <p
          className='px-4 py-3 text-center text-xs text-muted-foreground'
          role='status'
        >
          {t('settings.noMatches', { defaultValue: 'No matching settings' })}
        </p>
      ) : (
        groups.map(({ group, children }) => (
          <SettingsGroup
            key={routeKey(group.route)}
            label={title(group)}
            entries={children}
            expanded={iconOnly || Boolean(needle) || !folded.isFolded(group)}
            onExpandedChange={(expanded) => folded.set(group, !expanded)}
            selectedKey={selectedKey}
            iconOnly={iconOnly}
          />
        ))
      )}
    </nav>
  );
}

function SettingsGroup({
  label,
  entries,
  expanded,
  onExpandedChange,
  selectedKey,
  iconOnly,
}: {
  readonly label: string;
  /** The desktop icon mode, where the heading is hidden and out of the tab order. */
  readonly iconOnly: boolean;
  readonly entries: readonly RouteNavigationItem[];
  readonly expanded: boolean;
  readonly onExpandedChange: (expanded: boolean) => void;
  readonly selectedKey: string | undefined;
}): ReactElement {
  return (
    <Collapsible
      open={expanded}
      onOpenChange={onExpandedChange}
      render={<SidebarGroup aria-label={label} className='py-1' />}
    >
      <SidebarGroupLabel
        render={<CollapsibleTrigger tabIndex={iconOnly ? -1 : undefined} />}
        className='w-full group-data-[collapsible=icon]:pointer-events-none cursor-pointer gap-1 text-left hover:bg-sidebar-accent hover:text-sidebar-accent-foreground'
      >
        <ChevronRight
          aria-hidden
          className='transition-transform in-data-panel-open:rotate-90'
        />
        <span className='min-w-0 flex-1 truncate'>{label}</span>
        <span
          aria-hidden
          className='shrink-0 text-sidebar-foreground/50 tabular-nums'
          data-slot='settings-group-count'
        >
          {entries.length}
        </span>
      </SidebarGroupLabel>
      <CollapsibleContent>
        <SidebarGroupContent>
          <SidebarMenu>
            {entries.map((entry) => (
              <NavigationItem
                key={routeKey(entry.route)}
                item={entry}
                selectedKey={selectedKey}
              />
            ))}
          </SidebarMenu>
        </SidebarGroupContent>
      </CollapsibleContent>
    </Collapsible>
  );
}

/**
 * Which categories the viewer folded. Only the category holding the current page starts open, and moving to a page
 * opens its category again; otherwise each keeps what the viewer chose.
 */
function useFoldedGroups(
  items: readonly RouteNavigationItem[],
  selectedKey: string | undefined,
): {
  readonly isFolded: (group: RouteNavigationItem) => boolean;
  readonly set: (group: RouteNavigationItem, folded: boolean) => void;
} {
  // Choices keyed by category; a category without one is open only when it holds the current page.
  const [state, setState] = useState<{
    readonly selectedKey: string | undefined;
    readonly choices: Readonly<Record<string, boolean>>;
  }>({ selectedKey, choices: {} });
  if (state.selectedKey !== selectedKey) {
    const choices = { ...state.choices };
    for (const group of items)
      if (containsSelection(group, selectedKey))
        delete choices[routeKey(group.route)];
    setState({ selectedKey, choices });
  }
  // With no settings page selected, such as while `/settings` leads to the first one, the first category is open.
  const opened =
    items.find((group) => containsSelection(group, selectedKey)) ?? items[0];
  return {
    isFolded: (group) =>
      state.choices[routeKey(group.route)] ?? group !== opened,
    set: (group, folded) =>
      setState((current) => ({
        ...current,
        choices: { ...current.choices, [routeKey(group.route)]: folded },
      })),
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
