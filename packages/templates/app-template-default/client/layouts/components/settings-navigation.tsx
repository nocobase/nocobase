import { useTranslation } from '@nocobase/i18n/client';
import { ChevronRight, Search, X } from 'lucide-react';
import { Fragment, useId, useRef, useState, type ReactElement } from 'react';

import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '#components/ui/collapsible';
import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarInput,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarSeparator,
  useSidebar,
} from '#components/ui/sidebar';

import type { SettingsMenuStyle } from '../../config/shell.js';
import {
  routeKey,
  type RouteNavigationItem,
} from '../../routing/route-navigation.js';
import { NavigationItem, NavigationSubItem } from './navigation-menu.js';

/**
 * The system and personal settings menus, in the page's sidebar and in the personal settings dialog alike: each
 * category over its entries, drawn as `client.layout.settingsMenuStyle` asks.
 *
 * - `collapsible` (shadcn's sidebar-02): a heading that folds its entries, the arrow at its end.
 * - `grouped` (sidebar-01): a static heading, always open.
 * - `submenu` (sidebar-07): the category as an entry with its icon, its entries indented under a guide line.
 *
 * Folding categories start open and keep what the viewer chose while they move between settings pages; a page opened
 * from a folded category opens it again. A search (`query`) keeps the entries matching by their own or their
 * category's name, holds every matching category open and cannot fold it, so clearing it brings back exactly what the
 * viewer folded before. In the desktop icon mode the headings hide: the entries of `collapsible` and `grouped`
 * categories stay as icons with a separator between categories, and each `submenu` category is its icon, opening its
 * entries in a popover.
 */
export function SettingsNavigation({
  items,
  label,
  selectedKey,
  menuStyle,
  query = '',
}: {
  /** The categories of `buildSettingsNavigation` or `buildPersonalSettingsNavigation`, each over its modules. */
  readonly items: readonly RouteNavigationItem[];
  readonly label: string;
  readonly selectedKey: string | undefined;
  readonly menuStyle: SettingsMenuStyle;
  /** What `SettingsSearch` holds; empty shows every entry. */
  readonly query?: string;
}): ReactElement {
  const { t } = useTranslation();
  const { state, isMobile } = useSidebar();
  const iconOnly = state === 'collapsed' && !isMobile;
  const folded = useFoldedGroups(items, selectedKey);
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
  const searching = Boolean(needle);
  const expanded = (group: RouteNavigationItem) =>
    searching || !folded.isFolded(group);
  const onExpandedChange = (group: RouteNavigationItem, open: boolean) => {
    if (!searching) folded.set(group, !open);
  };

  let content: ReactElement | ReactElement[];
  if (groups.length === 0)
    content = (
      <p
        className='px-4 py-3 text-center text-xs text-muted-foreground'
        role='status'
      >
        {t('settings.noMatches', { defaultValue: 'No matching settings' })}
      </p>
    );
  else if (iconOnly && menuStyle === 'submenu')
    // Each category is its icon; `NavigationItem` opens a group's entries in a popover in the icon mode.
    content = (
      <SidebarGroup>
        <SidebarGroupContent>
          <SidebarMenu>
            {groups.map(({ group }) => (
              <NavigationItem
                key={routeKey(group.route)}
                item={group}
                selectedKey={selectedKey}
              />
            ))}
          </SidebarMenu>
        </SidebarGroupContent>
      </SidebarGroup>
    );
  else if (iconOnly)
    content = groups.map(({ group, children }, index) => (
      <Fragment key={routeKey(group.route)}>
        {index > 0 ? <SidebarSeparator /> : null}
        <SidebarGroup aria-label={title(group)}>
          <SidebarGroupContent>
            <SidebarMenu>
              {children.map((entry) => (
                <NavigationItem
                  key={routeKey(entry.route)}
                  item={entry}
                  selectedKey={selectedKey}
                />
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </Fragment>
    ));
  else if (menuStyle === 'submenu')
    content = (
      <SidebarGroup>
        <SidebarGroupContent>
          <SidebarMenu>
            {groups.map(({ group, children }) => (
              <SubmenuCategory
                key={routeKey(group.route)}
                category={group}
                label={title(group)}
                entries={children}
                expanded={expanded(group)}
                searching={searching}
                onExpandedChange={(open) => onExpandedChange(group, open)}
                selectedKey={selectedKey}
              />
            ))}
          </SidebarMenu>
        </SidebarGroupContent>
      </SidebarGroup>
    );
  else
    content = groups.map(({ group, children }) => (
      <HeadedCategory
        key={routeKey(group.route)}
        label={title(group)}
        entries={children}
        collapsible={menuStyle === 'collapsible'}
        expanded={expanded(group)}
        searching={searching}
        onExpandedChange={(open) => onExpandedChange(group, open)}
        selectedKey={selectedKey}
      />
    ));

  return (
    <nav aria-label={label} data-navigation='settings' data-menu={menuStyle}>
      {content}
    </nav>
  );
}

interface CategoryProps {
  readonly label: string;
  readonly entries: readonly RouteNavigationItem[];
  readonly expanded: boolean;
  /** A search holds every matching category open, so its heading is disabled until the search is cleared. */
  readonly searching: boolean;
  readonly onExpandedChange: (expanded: boolean) => void;
  readonly selectedKey: string | undefined;
}

/** A `collapsible` or `grouped` category: its heading, then its entries. */
function HeadedCategory({
  label,
  entries,
  collapsible,
  expanded,
  searching,
  onExpandedChange,
  selectedKey,
}: CategoryProps & { readonly collapsible: boolean }): ReactElement {
  const menu = (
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
  );
  if (!collapsible)
    return (
      <SidebarGroup aria-label={label}>
        <SidebarGroupLabel>{label}</SidebarGroupLabel>
        {menu}
      </SidebarGroup>
    );
  return (
    <Collapsible
      open={expanded}
      disabled={searching}
      onOpenChange={onExpandedChange}
      render={<SidebarGroup aria-label={label} />}
    >
      <SidebarGroupLabel
        render={<CollapsibleTrigger />}
        className='w-full cursor-pointer text-left hover:bg-sidebar-accent hover:text-sidebar-accent-foreground data-disabled:cursor-default data-disabled:hover:bg-transparent data-disabled:hover:text-sidebar-foreground/70'
      >
        <span className='min-w-0 flex-1 truncate'>{label}</span>
        <ChevronRight
          aria-hidden
          className='ml-auto transition-transform in-data-panel-open:rotate-90'
        />
      </SidebarGroupLabel>
      <CollapsibleContent>{menu}</CollapsibleContent>
    </Collapsible>
  );
}

/** A `submenu` category: an entry with its icon that folds the indented list of its entries. */
function SubmenuCategory({
  category,
  label,
  entries,
  expanded,
  searching,
  onExpandedChange,
  selectedKey,
}: CategoryProps & {
  readonly category: RouteNavigationItem;
}): ReactElement {
  const Icon = category.route.navigation?.icon;
  // A chosen page closes the phone's sheet, as a top-level entry does.
  const { isMobile, setOpenMobile } = useSidebar();
  const onNavigate = () => {
    if (isMobile) setOpenMobile(false);
  };
  return (
    <Collapsible
      open={expanded}
      disabled={searching}
      onOpenChange={onExpandedChange}
      render={<SidebarMenuItem />}
    >
      <SidebarMenuButton
        render={<CollapsibleTrigger />}
        className='font-medium data-disabled:cursor-default data-disabled:hover:bg-transparent'
      >
        {Icon ? <Icon /> : null}
        <span>{label}</span>
        <ChevronRight
          aria-hidden
          className='ml-auto transition-transform in-data-panel-open:rotate-90'
        />
      </SidebarMenuButton>
      <CollapsibleContent>
        <SidebarMenuSub>
          {entries.map((entry) => (
            <NavigationSubItem
              key={routeKey(entry.route)}
              item={entry}
              selectedKey={selectedKey}
              onNavigate={onNavigate}
            />
          ))}
        </SidebarMenuSub>
      </CollapsibleContent>
    </Collapsible>
  );
}

/**
 * The System settings search box, above the scrolling menu so a long menu never scrolls it away: shadcn's
 * `SidebarInput` with a search icon, and a clear button while it holds text; Escape clears it too. Hidden in the
 * desktop icon mode, where the menu ignores it.
 */
export function SettingsSearch({
  value,
  onChange,
}: {
  readonly value: string;
  readonly onChange: (value: string) => void;
}): ReactElement {
  const { t } = useTranslation();
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const label = t('settings.search', { defaultValue: 'Find a setting' });
  return (
    <div
      className='relative group-data-[collapsible=icon]:hidden'
      data-slot='settings-search'
    >
      <SidebarInput
        ref={input}
        id={id}
        type='search'
        // The clear button below replaces the browser's own.
        className='ps-8 pe-8 [&::-webkit-search-cancel-button]:appearance-none'
        aria-label={label}
        placeholder={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Escape' && value) {
            event.stopPropagation();
            onChange('');
          }
        }}
      />
      <Search
        aria-hidden
        className='pointer-events-none absolute start-2 top-1/2 size-4 -translate-y-1/2 opacity-50 select-none'
      />
      {value ? (
        <button
          type='button'
          aria-label={t('settings.clearSearch', {
            defaultValue: 'Clear search',
          })}
          className='absolute end-1 top-1/2 grid size-6 -translate-y-1/2 place-items-center rounded-md text-muted-foreground outline-hidden hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2 focus-visible:ring-sidebar-ring [&>svg]:size-3.5'
          onClick={() => {
            onChange('');
            input.current?.focus();
          }}
        >
          <X aria-hidden />
        </button>
      ) : null}
    </div>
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
