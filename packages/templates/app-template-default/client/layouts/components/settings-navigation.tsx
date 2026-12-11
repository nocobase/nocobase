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
 * category as a group that folds under its heading, with its entry count. Every category starts open and keeps what
 * the viewer chose while they move between settings pages; a page opened from a folded category opens it again. While
 * a search is typed every matching category is open and its heading cannot fold it, so clearing the search brings back
 * exactly what the viewer folded before. In the desktop icon mode the search box and headings hide and every entry
 * keeps its icon.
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
            searching={Boolean(needle)}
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
  searching,
  onExpandedChange,
  selectedKey,
  iconOnly,
}: {
  readonly label: string;
  /** The desktop icon mode, where the heading is hidden and out of the tab order. */
  readonly iconOnly: boolean;
  readonly entries: readonly RouteNavigationItem[];
  readonly expanded: boolean;
  /** A search holds every matching category open, so its heading is disabled until the search is cleared. */
  readonly searching: boolean;
  readonly onExpandedChange: (expanded: boolean) => void;
  readonly selectedKey: string | undefined;
}): ReactElement {
  return (
    <Collapsible
      open={expanded}
      disabled={searching}
      onOpenChange={(open) => {
        if (!searching) onExpandedChange(open);
      }}
      render={<SidebarGroup aria-label={label} className='py-1' />}
    >
      <SidebarGroupLabel
        render={<CollapsibleTrigger tabIndex={iconOnly ? -1 : undefined} />}
        className='w-full group-data-[collapsible=icon]:pointer-events-none cursor-pointer gap-1 text-left hover:bg-sidebar-accent hover:text-sidebar-accent-foreground data-disabled:cursor-default data-disabled:hover:bg-transparent data-disabled:hover:text-sidebar-foreground/70'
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
 * Which categories the viewer folded. Every category starts open and keeps what the viewer chose across settings pages,
 * except that moving to a page opens its category again.
 */
function useFoldedGroups(
  items: readonly RouteNavigationItem[],
  selectedKey: string | undefined,
): {
  readonly isFolded: (group: RouteNavigationItem) => boolean;
  readonly set: (group: RouteNavigationItem, folded: boolean) => void;
} {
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
