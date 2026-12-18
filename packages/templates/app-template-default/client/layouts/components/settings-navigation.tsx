import type { AppClientRegisteredRoute } from '@nocobase/app-client/plugins';
import { useTranslation } from '@nocobase/i18n/client';
import { ChevronRight, Search, X } from 'lucide-react';
import { Fragment, useId, useMemo, useRef, type ReactElement } from 'react';

import { Button } from '#components/ui/button';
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
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarSeparator,
  useSidebar,
} from '#components/ui/sidebar';

import {
  buildDefaultSettingsMenu,
  normalizeSettingsMenu,
  type SettingsMenuGroupNode,
  type SettingsMenuNode,
  type SettingsMenuSubmenuNode,
} from '../../config/settings-menu.js';
import type { RouteNavigationItem } from '../../routing/route-navigation.js';
import { NavigationItem, NavigationSubItem } from './navigation-menu.js';
import { useSettingsFolds, type SettingsFolds } from './settings-folds.js';

/**
 * The system and personal settings menus, in the page's sidebar and in the personal settings dialog alike. Renders
 * composable menu primitives (`item`, `submenu`, `group`, `divider`) freely:
 *
 * - `item`: a direct link row at the current level.
 * - `submenu`: a collapsible row with its icon and an indented list of children (`defaultOpen` defaults to `false`).
 * - `group`: a titled section, static by default or collapsible when `collapsible: true` (`defaultOpen` defaults to `true`).
 * - `divider`: a visual separator line; leading, trailing, and duplicate dividers are stripped automatically.
 *
 * Collapsible containers keep what the viewer toggled across settings pages, and opening a page inside a folded
 * container opens its ancestors automatically. A search (`query`) keeps entries matching by their own or any ancestor
 * container's name, holds matching containers open while active, and restores the prior fold state when cleared. In
 * desktop icon-only mode, `item`s render as icons with tooltips, `submenu`s open their children in a popover, `group`
 * headings hide behind separators, and `divider`s stay as separators.
 */
export function SettingsNavigation({
  nodes: providedNodes,
  items,
  label,
  selectedKey,
  query = '',
  folds,
}: {
  /** Composed settings menu nodes (`resolveSettingsMenu`). When omitted, derived from `items`. */
  readonly nodes?: readonly SettingsMenuNode[];
  /** Convenience fallback: categories from `buildSettingsNavigation` or `buildPersonalSettingsNavigation`. */
  readonly items?: readonly RouteNavigationItem[];
  readonly label: string;
  readonly selectedKey: string | undefined;
  /** What `SettingsSearch` holds; empty shows every entry. */
  readonly query?: string;
  /** The folded containers, when they must outlive the menu, as in the phone's sheet; otherwise the menu keeps its own. */
  readonly folds?: SettingsFolds;
}): ReactElement {
  const { t } = useTranslation();
  const { state, isMobile } = useSidebar();
  const iconOnly = state === 'collapsed' && !isMobile;
  const resolvedNodes = useMemo(
    () => providedNodes ?? buildDefaultSettingsMenu(items ?? []),
    [providedNodes, items],
  );
  const own = useSettingsFolds(resolvedNodes, selectedKey);
  const folded = folds ?? own;
  const needle = iconOnly ? '' : query.trim().toLocaleLowerCase();
  const searching = Boolean(needle);

  const resolveTitle = (
    node: Exclude<SettingsMenuNode, { readonly kind: 'divider' }>,
  ): string => {
    if (node.kind === 'item') {
      const key = node.item.route.navigation?.title ?? '';
      return t(key, { ns: node.item.route.packageName, defaultValue: key });
    }
    return node.titleNamespace
      ? t(node.title, { ns: node.titleNamespace, defaultValue: node.title })
      : t(node.title, { defaultValue: node.title });
  };

  const visibleNodes = searching
    ? filterSettingsMenu(resolvedNodes, needle, resolveTitle)
    : resolvedNodes;

  const isExpanded = (id: string, defaultOpen: boolean): boolean =>
    searching || !folded.isFolded(id, defaultOpen);

  const onExpandedChange = (id: string, open: boolean): void => {
    if (!searching) folded.set(id, !open);
  };

  let content: ReactElement | ReactElement[];
  if (visibleNodes.length === 0) {
    content = (
      <p
        className='px-4 py-3 text-center text-xs text-muted-foreground'
        role='status'
      >
        {t('settings.noMatches', { defaultValue: 'No matching settings' })}
      </p>
    );
  } else if (iconOnly) {
    content = renderIconOnly(visibleNodes, selectedKey, resolveTitle);
  } else {
    content = renderExpandedTopLevel(
      visibleNodes,
      selectedKey,
      searching,
      resolveTitle,
      isExpanded,
      onExpandedChange,
    );
  }

  return (
    <nav aria-label={label} data-navigation='settings'>
      {content}
    </nav>
  );
}

type TitleResolver = (
  node: Exclude<SettingsMenuNode, { readonly kind: 'divider' }>,
) => string;

function filterSettingsMenu(
  nodes: readonly SettingsMenuNode[],
  needle: string,
  resolveTitle: TitleResolver,
): SettingsMenuNode[] {
  const matched: SettingsMenuNode[] = [];
  for (const node of nodes) {
    if (node.kind === 'divider') {
      matched.push(node);
      continue;
    }
    const label = resolveTitle(node).toLocaleLowerCase();
    if (node.kind === 'item') {
      if (label.includes(needle)) matched.push(node);
      continue;
    }
    if (label.includes(needle)) {
      matched.push(node);
      continue;
    }
    const children = filterSettingsMenu(node.children, needle, resolveTitle);
    if (children.length > 0) matched.push({ ...node, children });
  }
  return normalizeSettingsMenu(matched);
}

type TopLevelBlock =
  | { readonly kind: 'run'; readonly nodes: SettingsMenuNode[] }
  | { readonly kind: 'group'; readonly node: SettingsMenuGroupNode }
  | { readonly kind: 'divider'; readonly id: string };

function groupTopLevelBlocks(
  nodes: readonly SettingsMenuNode[],
): TopLevelBlock[] {
  const blocks: TopLevelBlock[] = [];
  for (const node of nodes) {
    if (node.kind === 'group') {
      blocks.push({ kind: 'group', node });
    } else if (node.kind === 'divider') {
      blocks.push({ kind: 'divider', id: node.id });
    } else {
      const last = blocks.at(-1);
      if (last?.kind === 'run') last.nodes.push(node);
      else blocks.push({ kind: 'run', nodes: [node] });
    }
  }
  return blocks;
}

function renderExpandedTopLevel(
  nodes: readonly SettingsMenuNode[],
  selectedKey: string | undefined,
  searching: boolean,
  resolveTitle: TitleResolver,
  isExpanded: (id: string, defaultOpen: boolean) => boolean,
  onExpandedChange: (id: string, open: boolean) => void,
): ReactElement[] {
  const blocks = groupTopLevelBlocks(nodes);
  return blocks.map((block) => {
    if (block.kind === 'divider')
      return (
        <SidebarSeparator key={block.id} className='data-horizontal:w-auto' />
      );
    if (block.kind === 'group')
      return (
        <GroupSection
          key={block.node.id}
          node={block.node}
          selectedKey={selectedKey}
          searching={searching}
          resolveTitle={resolveTitle}
          isExpanded={isExpanded}
          onExpandedChange={onExpandedChange}
        />
      );
    return (
      <SidebarGroup key={block.nodes[0].id}>
        <SidebarGroupContent>
          <SidebarMenu>
            {block.nodes.map((node) => (
              <MenuLevelNode
                key={node.id}
                node={node}
                selectedKey={selectedKey}
                searching={searching}
                resolveTitle={resolveTitle}
                isExpanded={isExpanded}
                onExpandedChange={onExpandedChange}
              />
            ))}
          </SidebarMenu>
        </SidebarGroupContent>
      </SidebarGroup>
    );
  });
}

function renderIconOnly(
  nodes: readonly SettingsMenuNode[],
  selectedKey: string | undefined,
  resolveTitle: TitleResolver,
): ReactElement[] {
  const blocks = groupTopLevelBlocks(nodes);
  const elements: ReactElement[] = [];
  let lastWasDivider = false;

  const pushSeparator = (key: string): void => {
    if (elements.length === 0 || lastWasDivider) return;
    elements.push(
      <SidebarSeparator key={key} className='data-horizontal:w-auto' />,
    );
    lastWasDivider = true;
  };

  for (const block of blocks) {
    if (block.kind === 'divider') {
      pushSeparator(block.id);
      continue;
    }
    if (block.kind === 'group') {
      pushSeparator(`sep-before:${block.node.id}`);
      const iconEntries = collectIconEntries(block.node.children);
      if (iconEntries.length > 0) {
        elements.push(
          <SidebarGroup
            key={block.node.id}
            aria-label={resolveTitle(block.node)}
          >
            <SidebarGroupContent>
              <SidebarMenu>
                {iconEntries.map((entry) => (
                  <NavigationItem
                    key={entry.key}
                    item={entry.item}
                    selectedKey={selectedKey}
                  />
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>,
        );
        lastWasDivider = false;
      }
      continue;
    }
    // If preceded by a group without an explicit divider, separate the run cleanly.
    if (elements.length > 0 && !lastWasDivider)
      pushSeparator(`sep-before:${block.nodes[0].id}`);
    const iconEntries = collectIconEntries(block.nodes);
    if (iconEntries.length > 0) {
      elements.push(
        <SidebarGroup key={block.nodes[0].id}>
          <SidebarGroupContent>
            <SidebarMenu>
              {iconEntries.map((entry) => (
                <NavigationItem
                  key={entry.key}
                  item={entry.item}
                  selectedKey={selectedKey}
                />
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>,
      );
      lastWasDivider = false;
    }
  }
  return elements;
}

function collectIconEntries(
  nodes: readonly SettingsMenuNode[],
): { readonly key: string; readonly item: RouteNavigationItem }[] {
  const entries: {
    readonly key: string;
    readonly item: RouteNavigationItem;
  }[] = [];
  for (const node of nodes) {
    if (node.kind === 'item') {
      entries.push({ key: node.id, item: node.item });
    } else if (node.kind === 'submenu') {
      entries.push({
        key: node.id,
        item: toSubmenuRouteItem(node),
      });
    } else if (node.kind === 'group') {
      entries.push(...collectIconEntries(node.children));
    }
  }
  return entries;
}

function toSubmenuRouteItem(
  node: SettingsMenuSubmenuNode,
): RouteNavigationItem {
  const children: RouteNavigationItem[] = [];
  for (const child of node.children) {
    if (child.kind === 'item') {
      children.push(child.item);
    } else if (child.kind === 'submenu') {
      children.push(toSubmenuRouteItem(child));
    } else if (child.kind === 'group') {
      const sectionChildren = collectIconEntries(child.children).map(
        ({ item }) => item,
      );
      if (sectionChildren.length > 0) {
        children.push({
          route: syntheticRoute(child.id, child.title, child.titleNamespace),
          section: true,
          children: sectionChildren,
        });
      }
    }
  }
  return {
    route:
      node.route ??
      syntheticRoute(node.id, node.title, node.titleNamespace, node.icon),
    children,
  };
}

function syntheticRoute(
  id: string,
  title: string,
  titleNamespace?: string,
  icon?: SettingsMenuSubmenuNode['icon'],
): AppClientRegisteredRoute {
  return {
    name: id,
    id,
    path: '',
    auth: 'required',
    authz: 'skip',
    packageName: titleNamespace ?? '',
    source: 'application',
    navigation: {
      title,
      ...(icon ? { icon } : {}),
    },
  };
}

interface SharedNodeProps {
  readonly selectedKey: string | undefined;
  readonly searching: boolean;
  readonly resolveTitle: TitleResolver;
  readonly isExpanded: (id: string, defaultOpen: boolean) => boolean;
  readonly onExpandedChange: (id: string, open: boolean) => void;
}

function MenuLevelNode({
  node,
  selectedKey,
  searching,
  resolveTitle,
  isExpanded,
  onExpandedChange,
}: SharedNodeProps & { readonly node: SettingsMenuNode }): ReactElement | null {
  if (node.kind === 'divider')
    return (
      <li role='presentation'>
        <SidebarSeparator className='my-1 data-horizontal:w-auto' />
      </li>
    );
  if (node.kind === 'item')
    return <NavigationItem item={node.item} selectedKey={selectedKey} />;
  if (node.kind === 'submenu')
    return (
      <SubmenuItem
        node={node}
        selectedKey={selectedKey}
        searching={searching}
        resolveTitle={resolveTitle}
        isExpanded={isExpanded}
        onExpandedChange={onExpandedChange}
      />
    );
  return (
    <SidebarMenuItem>
      <GroupSection
        node={node}
        nested
        selectedKey={selectedKey}
        searching={searching}
        resolveTitle={resolveTitle}
        isExpanded={isExpanded}
        onExpandedChange={onExpandedChange}
      />
    </SidebarMenuItem>
  );
}

function GroupSection({
  node,
  nested = false,
  selectedKey,
  searching,
  resolveTitle,
  isExpanded,
  onExpandedChange,
}: SharedNodeProps & {
  readonly node: SettingsMenuGroupNode;
  readonly nested?: boolean;
}): ReactElement {
  const label = resolveTitle(node);
  const menu = (
    <SidebarGroupContent>
      <SidebarMenu>
        {node.children.map((child) => (
          <MenuLevelNode
            key={child.id}
            node={child}
            selectedKey={selectedKey}
            searching={searching}
            resolveTitle={resolveTitle}
            isExpanded={isExpanded}
            onExpandedChange={onExpandedChange}
          />
        ))}
      </SidebarMenu>
    </SidebarGroupContent>
  );
  const groupClass = nested ? 'p-0' : undefined;
  if (!node.collapsible)
    return (
      <SidebarGroup aria-label={label} className={groupClass}>
        <SidebarGroupLabel>{label}</SidebarGroupLabel>
        {menu}
      </SidebarGroup>
    );
  const expanded = isExpanded(node.id, node.defaultOpen ?? true);
  return (
    <Collapsible
      open={expanded}
      disabled={searching}
      onOpenChange={(open) => onExpandedChange(node.id, open)}
      render={<SidebarGroup aria-label={label} className={groupClass} />}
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

function SubmenuItem({
  node,
  selectedKey,
  searching,
  resolveTitle,
  isExpanded,
  onExpandedChange,
}: SharedNodeProps & {
  readonly node: SettingsMenuSubmenuNode;
}): ReactElement {
  const label = resolveTitle(node);
  const Icon = node.icon;
  const expanded = isExpanded(node.id, node.defaultOpen ?? false);
  const { isMobile, setOpenMobile } = useSidebar();
  const onNavigate = () => {
    if (isMobile) setOpenMobile(false);
  };
  return (
    <Collapsible
      open={expanded}
      disabled={searching}
      onOpenChange={(open) => onExpandedChange(node.id, open)}
      render={<SidebarMenuItem />}
    >
      <SidebarMenuButton
        render={<CollapsibleTrigger />}
        className='data-disabled:cursor-default data-disabled:hover:bg-transparent'
      >
        {Icon ? <Icon /> : null}
        {/* The primitive truncates only its last child, which here is the arrow: cut a long name short itself. */}
        <span className='min-w-0 flex-1 truncate' title={label}>
          {label}
        </span>
        <ChevronRight
          aria-hidden
          className='ml-auto transition-transform in-data-panel-open:rotate-90'
        />
      </SidebarMenuButton>
      <CollapsibleContent>
        <SidebarMenuSub>
          {node.children.map((child) => (
            <SubmenuChildNode
              key={child.id}
              node={child}
              selectedKey={selectedKey}
              searching={searching}
              resolveTitle={resolveTitle}
              isExpanded={isExpanded}
              onExpandedChange={onExpandedChange}
              onNavigate={onNavigate}
            />
          ))}
        </SidebarMenuSub>
      </CollapsibleContent>
    </Collapsible>
  );
}

function SubmenuChildNode({
  node,
  selectedKey,
  searching,
  resolveTitle,
  isExpanded,
  onExpandedChange,
  onNavigate,
}: SharedNodeProps & {
  readonly node: SettingsMenuNode;
  readonly onNavigate: () => void;
}): ReactElement | null {
  if (node.kind === 'divider')
    return (
      <li role='presentation'>
        <SidebarSeparator className='my-1 data-horizontal:w-auto' />
      </li>
    );
  if (node.kind === 'item')
    return (
      <NavigationSubItem
        item={node.item}
        selectedKey={selectedKey}
        onNavigate={onNavigate}
      />
    );
  if (node.kind === 'submenu') {
    const label = resolveTitle(node);
    const Icon = node.icon;
    const expanded = isExpanded(node.id, node.defaultOpen ?? false);
    return (
      <Collapsible
        open={expanded}
        disabled={searching}
        onOpenChange={(open) => onExpandedChange(node.id, open)}
        render={<SidebarMenuSubItem />}
      >
        <SidebarMenuSubButton
          render={<CollapsibleTrigger />}
          className='w-full data-disabled:cursor-default data-disabled:hover:bg-transparent'
        >
          {Icon ? <Icon /> : null}
          <span className='min-w-0 flex-1 truncate' title={label}>
            {label}
          </span>
          <ChevronRight
            aria-hidden
            className='ml-auto transition-transform in-data-panel-open:rotate-90'
          />
        </SidebarMenuSubButton>
        <CollapsibleContent>
          <SidebarMenuSub>
            {node.children.map((child) => (
              <SubmenuChildNode
                key={child.id}
                node={child}
                selectedKey={selectedKey}
                searching={searching}
                resolveTitle={resolveTitle}
                isExpanded={isExpanded}
                onExpandedChange={onExpandedChange}
                onNavigate={onNavigate}
              />
            ))}
          </SidebarMenuSub>
        </CollapsibleContent>
      </Collapsible>
    );
  }
  const label = resolveTitle(node);
  if (node.collapsible) {
    const expanded = isExpanded(node.id, node.defaultOpen ?? true);
    return (
      <Collapsible
        open={expanded}
        disabled={searching}
        onOpenChange={(open) => onExpandedChange(node.id, open)}
        render={<SidebarMenuSubItem />}
      >
        <SidebarMenuSubButton
          render={<CollapsibleTrigger />}
          className='w-full text-xs font-medium text-sidebar-foreground/70 data-disabled:cursor-default data-disabled:hover:bg-transparent'
        >
          <span className='min-w-0 flex-1 truncate' title={label}>
            {label}
          </span>
          <ChevronRight
            aria-hidden
            className='ml-auto transition-transform in-data-panel-open:rotate-90'
          />
        </SidebarMenuSubButton>
        <CollapsibleContent>
          <SidebarMenuSub>
            {node.children.map((child) => (
              <SubmenuChildNode
                key={child.id}
                node={child}
                selectedKey={selectedKey}
                searching={searching}
                resolveTitle={resolveTitle}
                isExpanded={isExpanded}
                onExpandedChange={onExpandedChange}
                onNavigate={onNavigate}
              />
            ))}
          </SidebarMenuSub>
        </CollapsibleContent>
      </Collapsible>
    );
  }
  return (
    <Fragment>
      <li
        role='presentation'
        className='px-2 pt-2 pb-1 text-xs font-medium text-sidebar-foreground/70'
      >
        {label}
      </li>
      {node.children.map((child) => (
        <SubmenuChildNode
          key={child.id}
          node={child}
          selectedKey={selectedKey}
          searching={searching}
          resolveTitle={resolveTitle}
          isExpanded={isExpanded}
          onExpandedChange={onExpandedChange}
          onNavigate={onNavigate}
        />
      ))}
    </Fragment>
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
  const label = t('settings.search', { defaultValue: 'Search settings' });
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
        <Button
          type='button'
          variant='ghost'
          size='icon-xs'
          aria-label={t('settings.clearSearch', {
            defaultValue: 'Clear search',
          })}
          className='absolute end-1 top-1/2 -translate-y-1/2 text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-sidebar-ring'
          onClick={() => {
            onChange('');
            input.current?.focus();
          }}
        >
          <X aria-hidden />
        </Button>
      ) : null}
    </div>
  );
}
