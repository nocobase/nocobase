import {
  buildDefaultSettingsMenu,
  normalizeMenu,
  resolveMenuIcon,
  resolveMenuTitle,
  routeKey,
  useMenuFolds,
  type AppClientRouteIcon,
  type MenuFolds,
  type MenuGroupNode,
  type MenuIcon,
  type MenuItemNode,
  type MenuNode,
  type MenuSubmenuNode,
  type RouteNavigationItem,
} from '@nocobase/app-client';
import type { AppClientRegisteredRoute } from '@nocobase/app-client/plugins';
import { useTranslation } from '@nocobase/i18n/client';
import { ChevronRight, Search, X } from 'lucide-react';
import {
  createElement,
  Fragment,
  useId,
  useMemo,
  useRef,
  type ReactElement,
} from 'react';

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

import { menuIcons } from '../../config/menu-icons.js';
import {
  NavigationBadgesProvider,
  NavigationItem,
  NavigationItemOverridesProvider,
  NavigationSubItem,
  type NavigationBadges,
  type NavigationItemOverride,
} from './navigation-menu.js';

export interface ComposedNavigationProps {
  /** Composed menu nodes (`resolveAppMenu` or `resolveSettingsMenu`). */
  readonly nodes: readonly MenuNode[];
  readonly label: string;
  readonly selectedKey: string | undefined;
  /** Identifies the menu surface on the `<nav>` element: `app`, `settings`, or `workspace` for a route sidebar. */
  readonly surface?: 'app' | 'settings' | 'workspace';
  /** Optional search query; empty shows every entry. */
  readonly query?: string;
  /** Optional message rendered when `query` matches no entries. */
  readonly emptySearchMessage?: string;
  /** The folded containers, when they must outlive the menu, as in the phone's sheet; otherwise the menu keeps its own. */
  readonly folds?: MenuFolds;
  /** Optional badge counts overriding route-declared `navigation.badge` hooks, keyed by route name. */
  readonly badges?: NavigationBadges;
  /** Maps icon names in the menu configuration to components; defaults to `client/config/menu-icons.ts`. */
  readonly iconRegistry?: Readonly<Record<string, AppClientRouteIcon>>;
}

/**
 * Shared renderer for composed sidebar menus (main application navigation, System settings, and Personal settings).
 * Renders `item`, `submenu`, `group`, and `divider` nodes, preserves route badges and clickable parent links, supports
 * desktop icon-only mode (tooltips and popovers), mobile sheet dismissal, fold persistence, and optional search.
 */
export function ComposedNavigation({
  nodes,
  label,
  selectedKey,
  surface = 'app',
  query = '',
  emptySearchMessage,
  folds,
  badges = {},
  iconRegistry = menuIcons,
}: ComposedNavigationProps): ReactElement {
  const { t, i18n } = useTranslation();
  const { state, isMobile } = useSidebar();
  const iconOnly = state === 'collapsed' && !isMobile;
  const own = useMenuFolds(nodes, selectedKey);
  const folded = folds ?? own;
  const needle = iconOnly ? '' : query.trim().toLocaleLowerCase();
  const searching = Boolean(needle);

  const resolveTitle: TitleResolver = (node) => {
    if (node.kind === 'item') {
      if (node.title !== undefined)
        return resolveMenuTitle(node.title, t, i18n.language);
      const key = node.item.route.navigation?.title ?? '';
      return t(key, { ns: node.item.route.packageName, defaultValue: key });
    }
    return resolveMenuTitle(node.title, t, i18n.language, node.titleNamespace);
  };

  const resolveIcon: IconResolver = (icon) =>
    resolveMenuIcon(icon, iconRegistry);

  const visibleNodes = searching
    ? filterComposedMenu(nodes, needle, resolveTitle)
    : nodes;

  const isExpanded = (id: string, defaultOpen: boolean): boolean =>
    searching || !folded.isFolded(id, defaultOpen);

  const onExpandedChange = (id: string, open: boolean): void => {
    if (!searching) folded.set(id, !open);
  };

  let content: ReactElement | ReactElement[] | null;
  let iconOverrides: ReadonlyMap<string, NavigationItemOverride> | undefined;
  if (visibleNodes.length === 0) {
    content = searching ? (
      <p
        className='px-4 py-3 text-center text-xs text-muted-foreground'
        role='status'
      >
        {emptySearchMessage ??
          t('settings.noMatches', { defaultValue: 'No matching settings' })}
      </p>
    ) : null;
  } else if (iconOnly) {
    const collected = new Map<string, NavigationItemOverride>();
    content = renderIconOnly(
      visibleNodes,
      selectedKey,
      resolveTitle,
      resolveIcon,
      collected,
    );
    iconOverrides = collected.size > 0 ? collected : undefined;
  } else {
    content = renderExpandedTopLevel(
      visibleNodes,
      selectedKey,
      searching,
      resolveTitle,
      resolveIcon,
      isExpanded,
      onExpandedChange,
    );
  }

  return (
    <NavigationBadgesProvider value={badges}>
      <NavigationItemOverridesProvider value={iconOverrides}>
        <nav aria-label={label} data-navigation={surface}>
          {content}
        </nav>
      </NavigationItemOverridesProvider>
    </NavigationBadgesProvider>
  );
}

/**
 * The system and personal settings menus, in the page's sidebar and in the personal settings dialog alike.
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
  readonly nodes?: readonly MenuNode[];
  /** Convenience fallback: categories from `buildSettingsNavigation` or `buildPersonalSettingsNavigation`. */
  readonly items?: readonly RouteNavigationItem[];
  readonly label: string;
  readonly selectedKey: string | undefined;
  /** What `SettingsSearch` holds; empty shows every entry. */
  readonly query?: string;
  /** The folded containers, when they must outlive the menu, as in the phone's sheet; otherwise the menu keeps its own. */
  readonly folds?: MenuFolds;
}): ReactElement {
  const { t } = useTranslation();
  const resolvedNodes = useMemo(
    () => providedNodes ?? buildDefaultSettingsMenu(items ?? []),
    [providedNodes, items],
  );
  return (
    <ComposedNavigation
      nodes={resolvedNodes}
      label={label}
      selectedKey={selectedKey}
      surface='settings'
      query={query}
      emptySearchMessage={t('settings.noMatches', {
        defaultValue: 'No matching settings',
      })}
      folds={folds}
    />
  );
}

type TitleResolver = (
  node: Exclude<MenuNode, { readonly kind: 'divider' }>,
) => string;

type IconResolver = (
  icon: MenuIcon | undefined,
) => AppClientRouteIcon | undefined;

function filterComposedMenu(
  nodes: readonly MenuNode[],
  needle: string,
  resolveTitle: TitleResolver,
): MenuNode[] {
  const matched: MenuNode[] = [];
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
    const children = filterComposedMenu(node.children, needle, resolveTitle);
    if (children.length > 0) matched.push({ ...node, children });
  }
  return normalizeMenu(matched);
}

type TopLevelBlock =
  | { readonly kind: 'run'; readonly nodes: MenuNode[] }
  | { readonly kind: 'group'; readonly node: MenuGroupNode }
  | { readonly kind: 'divider'; readonly id: string };

function groupTopLevelBlocks(nodes: readonly MenuNode[]): TopLevelBlock[] {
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
  nodes: readonly MenuNode[],
  selectedKey: string | undefined,
  searching: boolean,
  resolveTitle: TitleResolver,
  resolveIcon: IconResolver,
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
          resolveIcon={resolveIcon}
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
                resolveIcon={resolveIcon}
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
  nodes: readonly MenuNode[],
  selectedKey: string | undefined,
  resolveTitle: TitleResolver,
  resolveIcon: IconResolver,
  overridesOut: Map<string, NavigationItemOverride>,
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
      const iconEntries = collectIconEntries(
        block.node.children,
        resolveTitle,
        resolveIcon,
        overridesOut,
      );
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
                    labelOverride={entry.labelOverride}
                    iconOverride={entry.iconOverride}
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
    const iconEntries = collectIconEntries(
      block.nodes,
      resolveTitle,
      resolveIcon,
      overridesOut,
    );
    if (iconEntries.length > 0) {
      elements.push(
        <SidebarGroup key={block.nodes[0].id}>
          <SidebarGroupContent>
            <SidebarMenu>
              {iconEntries.map((entry) => (
                <NavigationItem
                  key={entry.key}
                  item={entry.item}
                  labelOverride={entry.labelOverride}
                  iconOverride={entry.iconOverride}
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

interface IconEntry {
  readonly key: string;
  readonly item: RouteNavigationItem;
  readonly labelOverride?: string;
  readonly iconOverride?: AppClientRouteIcon;
}

function itemOverrides(
  node: MenuItemNode,
  resolveTitle: TitleResolver,
  resolveIcon: IconResolver,
): Pick<IconEntry, 'labelOverride' | 'iconOverride'> {
  return {
    ...(node.title !== undefined ? { labelOverride: resolveTitle(node) } : {}),
    ...(node.icon !== undefined
      ? { iconOverride: resolveIcon(node.icon) }
      : {}),
  };
}

function collectIconEntries(
  nodes: readonly MenuNode[],
  resolveTitle: TitleResolver,
  resolveIcon: IconResolver,
  overridesOut: Map<string, NavigationItemOverride>,
): IconEntry[] {
  const entries: IconEntry[] = [];
  for (const node of nodes) {
    if (node.kind === 'item') {
      const overrides = itemOverrides(node, resolveTitle, resolveIcon);
      if (
        overrides.labelOverride !== undefined ||
        overrides.iconOverride !== undefined
      ) {
        overridesOut.set(node.id, {
          ...(overrides.labelOverride !== undefined
            ? { label: overrides.labelOverride }
            : {}),
          ...(overrides.iconOverride !== undefined
            ? { icon: overrides.iconOverride }
            : {}),
        });
      }
      entries.push({
        key: node.id,
        item: node.item,
        ...overrides,
      });
    } else if (node.kind === 'submenu') {
      const submenuItem = toSubmenuRouteItem(
        node,
        resolveTitle,
        resolveIcon,
        overridesOut,
      );
      const labelOverride = resolveTitle(node);
      const iconOverride = resolveIcon(node.icon);
      entries.push({
        key: node.id,
        item: submenuItem,
        labelOverride,
        ...(iconOverride ? { iconOverride } : {}),
      });
    } else if (node.kind === 'group') {
      entries.push(
        ...collectIconEntries(
          node.children,
          resolveTitle,
          resolveIcon,
          overridesOut,
        ),
      );
    }
  }
  return entries;
}

function toSubmenuRouteItem(
  node: MenuSubmenuNode,
  resolveTitle: TitleResolver,
  resolveIcon: IconResolver,
  overridesOut: Map<string, NavigationItemOverride>,
): RouteNavigationItem {
  const children: RouteNavigationItem[] = [];
  for (const child of node.children) {
    if (child.kind === 'item') {
      const overrides = itemOverrides(child, resolveTitle, resolveIcon);
      if (
        overrides.labelOverride !== undefined ||
        overrides.iconOverride !== undefined
      ) {
        overridesOut.set(child.id, {
          ...(overrides.labelOverride !== undefined
            ? { label: overrides.labelOverride }
            : {}),
          ...(overrides.iconOverride !== undefined
            ? { icon: overrides.iconOverride }
            : {}),
        });
      }
      children.push(child.item);
    } else if (child.kind === 'submenu') {
      children.push(
        toSubmenuRouteItem(child, resolveTitle, resolveIcon, overridesOut),
      );
    } else if (child.kind === 'group') {
      const sectionChildren = collectIconEntries(
        child.children,
        resolveTitle,
        resolveIcon,
        overridesOut,
      ).map(({ item }) => item);
      if (sectionChildren.length > 0) {
        const sectionRoute = syntheticRoute(child.id, resolveTitle(child));
        overridesOut.set(routeKey(sectionRoute), {
          label: resolveTitle(child),
        });
        children.push({
          route: sectionRoute,
          section: true,
          children: sectionChildren,
        });
      }
    }
  }
  const icon = resolveIcon(node.icon);
  const label = resolveTitle(node);
  const route = node.route ?? syntheticRoute(node.id, label, undefined, icon);
  overridesOut.set(routeKey(route), {
    label,
    ...(icon ? { icon } : {}),
  });
  return { route, children };
}

function syntheticRoute(
  id: string,
  title: string,
  titleNamespace?: string,
  icon?: AppClientRouteIcon,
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
  readonly resolveIcon: IconResolver;
  readonly isExpanded: (id: string, defaultOpen: boolean) => boolean;
  readonly onExpandedChange: (id: string, open: boolean) => void;
}

function MenuLevelNode({
  node,
  selectedKey,
  searching,
  resolveTitle,
  resolveIcon,
  isExpanded,
  onExpandedChange,
}: SharedNodeProps & { readonly node: MenuNode }): ReactElement | null {
  if (node.kind === 'divider')
    return (
      <li role='presentation'>
        <SidebarSeparator className='my-1 data-horizontal:w-auto' />
      </li>
    );
  if (node.kind === 'item') {
    const overrides = itemOverrides(node, resolveTitle, resolveIcon);
    return (
      <NavigationItem
        item={node.item}
        labelOverride={overrides.labelOverride}
        iconOverride={overrides.iconOverride}
        selectedKey={selectedKey}
      />
    );
  }
  if (node.kind === 'submenu')
    return (
      <SubmenuItem
        node={node}
        selectedKey={selectedKey}
        searching={searching}
        resolveTitle={resolveTitle}
        resolveIcon={resolveIcon}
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
        resolveIcon={resolveIcon}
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
  resolveIcon,
  isExpanded,
  onExpandedChange,
}: SharedNodeProps & {
  readonly node: MenuGroupNode;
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
            resolveIcon={resolveIcon}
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
  resolveIcon,
  isExpanded,
  onExpandedChange,
}: SharedNodeProps & {
  readonly node: MenuSubmenuNode;
}): ReactElement {
  const label = resolveTitle(node);
  const Icon = resolveIcon(node.icon);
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
        {Icon ? createElement(Icon) : null}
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
              resolveIcon={resolveIcon}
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
  resolveIcon,
  isExpanded,
  onExpandedChange,
  onNavigate,
}: SharedNodeProps & {
  readonly node: MenuNode;
  readonly onNavigate: () => void;
}): ReactElement | null {
  if (node.kind === 'divider')
    return (
      <li role='presentation'>
        <SidebarSeparator className='my-1 data-horizontal:w-auto' />
      </li>
    );
  if (node.kind === 'item') {
    const overrides = itemOverrides(node, resolveTitle, resolveIcon);
    return (
      <NavigationSubItem
        item={node.item}
        labelOverride={overrides.labelOverride}
        iconOverride={overrides.iconOverride}
        selectedKey={selectedKey}
        onNavigate={onNavigate}
      />
    );
  }
  if (node.kind === 'submenu') {
    const label = resolveTitle(node);
    const Icon = resolveIcon(node.icon);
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
          {Icon ? createElement(Icon) : null}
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
                resolveIcon={resolveIcon}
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
                resolveIcon={resolveIcon}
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
          resolveIcon={resolveIcon}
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
        // The icon and the text start where a menu row's do (`.app-navigation` in client/styles.css), 3.5 and 9.5 units
        // in; the input's border takes a quarter unit of the text's. The clear button below replaces the browser's own.
        className='border-transparent bg-muted/70 ps-9.25 pe-8 hover:bg-muted focus-visible:bg-background dark:bg-muted/60 dark:hover:bg-muted dark:focus-visible:bg-background [&::-webkit-search-cancel-button]:appearance-none'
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
        className='pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 opacity-50 select-none'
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
