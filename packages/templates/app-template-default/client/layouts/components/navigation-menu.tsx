import {
  badgeCount,
  type AppClientBadge,
  type AppClientRouteIcon,
} from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import { ChevronRight } from 'lucide-react';
import {
  createContext,
  useContext,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
} from 'react';
import { Link } from 'react-router';

import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '#components/ui/collapsible';
import {
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from '#components/ui/popover';
import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuAction,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  useSidebar,
} from '#components/ui/sidebar';

import {
  routeKey,
  type RouteNavigationItem,
} from '../../routing/route-navigation.js';

// The selected entry uses the theme's `--sidebar-primary` pair (`theme.md`), where shadcn's menu buttons use the
// hover color; the class is passed in, the primitive stays unchanged.
const SELECTED =
  'data-active:bg-sidebar-primary data-active:text-sidebar-primary-foreground data-active:hover:bg-sidebar-primary data-active:hover:text-sidebar-primary-foreground';

/** A disclosure arrow at the end of its row: towards the row's end while closed, down while open. */
export const DISCLOSURE_ARROW =
  'ms-auto transition-transform in-data-panel-open:rotate-90 rtl:rotate-180 rtl:in-data-panel-open:rotate-90';
/** The same turn for an arrow in an expand button of its own, beside the row's link. */
const DISCLOSURE_ACTION =
  'data-panel-open:rotate-90 rtl:rotate-180 rtl:data-panel-open:rotate-90';

/**
 * A count the layout passes for a menu entry, in place of the one its route declares (`navigation.badge`). A number is
 * what waits on the viewer, such as unread messages or requests to decide; `live` is work under way, such as runs in
 * progress, with `hint` as its words for the tooltip and screen readers. Zero shows nothing.
 */
export type NavigationBadge =
  | number
  | { readonly count: number; readonly live: true; readonly hint: string };

/** Counts keyed by the route name of the entry they stand beside. */
export type NavigationBadges = Readonly<Record<string, NavigationBadge>>;

const NavigationBadgesContext = createContext<NavigationBadges>({});

export interface NavigationItemOverride {
  readonly label?: string;
  readonly icon?: AppClientRouteIcon;
}

export type NavigationItemOverrides = ReadonlyMap<
  string,
  NavigationItemOverride
>;

const NavigationItemOverridesContext = createContext<
  NavigationItemOverrides | undefined
>(undefined);

export function NavigationItemOverridesProvider({
  value,
  children,
}: {
  readonly value: NavigationItemOverrides | undefined;
  readonly children: ReactNode;
}): ReactElement {
  return (
    <NavigationItemOverridesContext value={value}>
      {children}
    </NavigationItemOverridesContext>
  );
}

export function NavigationBadgesProvider({
  value,
  children,
}: {
  readonly value: NavigationBadges;
  readonly children: ReactNode;
}): ReactElement {
  return (
    <NavigationBadgesContext value={value}>{children}</NavigationBadgesContext>
  );
}

const noBadge = (): AppClientBadge | undefined => undefined;

type DeclaredTone = NonNullable<AppClientBadge['tone']>;

/**
 * The entry's count: the one the layout passes for it, else the one its route declares. The declared hook is called on
 * every render either way, so the hooks of an entry stay the same while the layout's counts come and go.
 */
function useNavigationBadge(item: RouteNavigationItem): {
  readonly count: number;
  readonly live: boolean;
  readonly tone: DeclaredTone;
  readonly text: string;
} {
  const useDeclaredBadge = item.route.navigation?.badge ?? noBadge;
  const declared = useDeclaredBadge();
  const badge = useContext(NavigationBadgesContext)[item.route.name];
  if (typeof badge === 'object')
    return {
      count: badge.count,
      live: true,
      tone: 'default',
      text: badge.hint,
    };
  const count = badge ?? badgeCount(declared);
  return {
    count,
    live: false,
    tone: (badge === undefined && declared?.tone) || 'default',
    text: String(count),
  };
}

/**
 * A permission-filtered route tree as the sidebar's menu, drawn with shadcn's Sidebar primitives. A top-level group
 * with no page of its own is a section: a sidebar group under a small heading, its entries always shown. Nested groups
 * and parents with a page are collapsible sub-menus. In the desktop icon mode the labels and headings hide, every entry
 * carries its label as a tooltip, and an entry with children opens them in a popover.
 */
export function NavigationMenu({
  items,
  label,
  selectedKey,
  sections = true,
  badges = {},
}: {
  readonly items: readonly RouteNavigationItem[];
  readonly label: string;
  readonly selectedKey: string | undefined;
  /** `false` draws top-level groups as collapsible sub-menus too. */
  readonly sections?: boolean;
  /**
   * Counts beside page entries, keyed by route name, at any depth. A route usually declares its own
   * (`navigation.badge`); a count given here, 0 included, replaces it.
   */
  readonly badges?: NavigationBadges;
}): ReactElement {
  // A group already divided into `section`s by the navigation stays one collapsible entry over them.
  const isSection = (item: RouteNavigationItem): boolean =>
    sections &&
    item.children.length > 0 &&
    !item.route.componentLoader &&
    !item.children.some((child) => child.section);
  // Consecutive plain entries share one sidebar group; each section is a group of its own.
  const runs: (RouteNavigationItem | RouteNavigationItem[])[] = [];
  for (const item of items) {
    const last = runs.at(-1);
    if (isSection(item)) runs.push(item);
    else if (Array.isArray(last) && !item.startGroup) last.push(item);
    else runs.push([item]);
  }
  return (
    <NavigationBadgesContext value={badges}>
      <nav aria-label={label}>
        {runs.map((run) =>
          Array.isArray(run) ? (
            <SidebarGroup key={routeKey(run[0].route)}>
              <SidebarGroupContent>
                <SidebarMenu>
                  {run.map((item) => (
                    <NavigationItem
                      key={routeKey(item.route)}
                      item={item}
                      selectedKey={selectedKey}
                    />
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          ) : (
            <NavigationGroup
              key={routeKey(run.route)}
              item={run}
              selectedKey={selectedKey}
            />
          ),
        )}
      </nav>
    </NavigationBadgesContext>
  );
}

/**
 * A top-level group with no page of its own, as a sidebar group under a heading, its entries always shown. A section
 * the navigation marks deeper in the tree (`section`) is a `NavigationSection` inside its menu instead.
 */
function NavigationGroup({
  item,
  selectedKey,
}: {
  readonly item: RouteNavigationItem;
  readonly selectedKey: string | undefined;
}): ReactElement {
  const label = useItemLabel(item);
  return (
    <SidebarGroup aria-label={label}>
      <SidebarGroupLabel>{label}</SidebarGroupLabel>
      <SidebarGroupContent>
        <SidebarMenu>
          {item.children.map((child) => (
            <NavigationItem
              key={routeKey(child.route)}
              item={child}
              selectedKey={selectedKey}
            />
          ))}
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  );
}

/** Navigation sections are labels with direct links, rather than another collapsible menu level. */
function NavigationSection({
  item,
  selectedKey,
  onNavigate,
  inPopover = false,
}: ItemProps): ReactElement {
  const contextOverride = useContext(NavigationItemOverridesContext)?.get(
    routeKey(item.route),
  );
  const label = useItemLabel(item, contextOverride?.label);
  return (
    <SidebarMenuItem>
      <SidebarGroup role='group' aria-label={label} className='p-0'>
        <SidebarGroupLabel
          className={
            inPopover
              ? 'text-sidebar-foreground/50 group-data-[collapsible=icon]:mt-0 group-data-[collapsible=icon]:opacity-100'
              : 'text-sidebar-foreground/50'
          }
        >
          {label}
        </SidebarGroupLabel>
        <SidebarGroupContent>
          <SidebarMenu>
            {item.children.map((child) => (
              <NavigationSubItem
                key={routeKey(child.route)}
                item={child}
                selectedKey={selectedKey}
                onNavigate={onNavigate}
              />
            ))}
          </SidebarMenu>
        </SidebarGroupContent>
      </SidebarGroup>
    </SidebarMenuItem>
  );
}

function useItemLabel(item: RouteNavigationItem, override?: string): string {
  const { t } = useTranslation(item.route.packageName || undefined);
  if (override !== undefined) return override;
  const title = item.route.navigation?.title ?? '';
  return t(title, { defaultValue: title });
}

/** Closes the phone's sheet once an entry is chosen; the desktop sidebar stays as it is. */
function useCloseOnNavigate(): () => void {
  const { isMobile, setOpenMobile } = useSidebar();
  return () => {
    if (isMobile) setOpenMobile(false);
  };
}

export interface ItemProps {
  readonly item: RouteNavigationItem;
  readonly selectedKey: string | undefined;
  /** Rendered inside the icon mode's popover, where tooltips and the icon mode's popovers do not apply. */
  readonly inPopover?: boolean;
  readonly onNavigate?: () => void;
  /** Optional display label overriding the route's own `navigation.title`. */
  readonly labelOverride?: string;
  /** Optional icon overriding the route's own `navigation.icon`. */
  readonly iconOverride?: AppClientRouteIcon;
}

/** One top-level entry of a menu: a link, a collapsible sub-menu, or in the icon mode a popover of its children. */
export function NavigationItem({
  item,
  selectedKey,
  inPopover = false,
  onNavigate,
  labelOverride,
  iconOverride,
}: ItemProps): ReactElement | null {
  const { state, isMobile } = useSidebar();
  const closeSheet = useCloseOnNavigate();
  const navigate = onNavigate ?? closeSheet;
  const contextOverride = useContext(NavigationItemOverridesContext)?.get(
    routeKey(item.route),
  );
  const label = useItemLabel(item, labelOverride ?? contextOverride?.label);
  const Icon =
    iconOverride ?? contextOverride?.icon ?? item.route.navigation?.icon;
  const isSelected = routeKey(item.route) === selectedKey;
  const children = item.children;
  const disclosure = useDisclosure(item, selectedKey);
  const badge = useNavigationBadge(item);
  const counted = badge.count > 0 ? `${label} · ${badge.text}` : null;
  const tooltip = inPopover
    ? undefined
    : { children: label, role: 'tooltip', sideOffset: 8 };

  if (item.section)
    return (
      <NavigationSection
        item={item}
        selectedKey={selectedKey}
        onNavigate={navigate}
        inPopover={inPopover}
      />
    );

  if (children.length > 0 && state === 'collapsed' && !isMobile && !inPopover)
    return (
      <SidebarMenuItem>
        <NavigationPopover
          item={item}
          label={label}
          name={counted ?? label}
          iconOverride={Icon}
          selectedKey={selectedKey}
        />
        {badge.count > 0 && <EntryBadge {...badge} dot />}
      </SidebarMenuItem>
    );

  if (children.length === 0 && !item.route.componentLoader) return null;

  const link = item.route.componentLoader ? (
    <Link
      to={item.route.path}
      onClick={navigate}
      aria-current={isSelected ? 'page' : undefined}
    />
  ) : undefined;

  if (children.length === 0)
    return (
      <SidebarMenuItem>
        <SidebarMenuButton
          render={link}
          isActive={isSelected}
          // A counted entry is named with its count, as its tooltip shows it.
          aria-label={counted ?? undefined}
          tooltip={
            tooltip && counted ? { ...tooltip, children: counted } : tooltip
          }
          className={SELECTED}
        >
          {Icon ? <Icon /> : null}
          <span>{label}</span>
        </SidebarMenuButton>
        {badge.count > 0 && (
          <EntryBadge
            {...badge}
            dot={state === 'collapsed' && !isMobile && !inPopover}
          />
        )}
      </SidebarMenuItem>
    );

  return (
    <Collapsible
      open={disclosure.expanded}
      onOpenChange={disclosure.setExpanded}
      render={<SidebarMenuItem />}
    >
      {link ? (
        <>
          <SidebarMenuButton
            render={link}
            isActive={isSelected}
            aria-label={counted ?? undefined}
            tooltip={
              tooltip && counted ? { ...tooltip, children: counted } : tooltip
            }
            // `styles.css` leaves room for the count before the disclosure arrow.
            className={SELECTED}
          >
            {Icon ? <Icon /> : null}
            <span>{label}</span>
          </SidebarMenuButton>
          {counted ? <EntryBadge {...badge} dot={false} beside /> : null}
          <SidebarMenuAction
            render={<CollapsibleTrigger />}
            aria-label={label}
            className={DISCLOSURE_ACTION}
          >
            <ChevronRight />
          </SidebarMenuAction>
        </>
      ) : (
        <SidebarMenuButton render={<CollapsibleTrigger />} tooltip={tooltip}>
          {Icon ? <Icon /> : null}
          <span>{label}</span>
          <ChevronRight className={DISCLOSURE_ARROW} />
        </SidebarMenuButton>
      )}
      <CollapsibleContent>
        <SidebarMenuSub>
          {children.map((child) => (
            <NavigationSubItem
              key={routeKey(child.route)}
              item={child}
              selectedKey={selectedKey}
              onNavigate={navigate}
            />
          ))}
        </SidebarMenuSub>
      </CollapsibleContent>
    </Collapsible>
  );
}

/**
 * An entry's count at the row's end, on a round ground of its own; work under way in the primary color behind a
 * pulsing dot. The primitive hides it in the icon mode, where a dot on the icon's corner keeps it noticed and the
 * tooltip carries the count. The words are the entry's, so this is hidden from screen readers.
 */
function EntryBadge({
  count,
  live,
  tone,
  text,
  dot,
  beside = false,
}: {
  readonly count: number;
  readonly live: boolean;
  /** A declared badge's tone: `attention` on the primary color, `danger` in red. */
  readonly tone: DeclaredTone;
  readonly text: string;
  readonly dot: boolean;
  /** The row also has a disclosure arrow at its end, so the count sits before it. */
  readonly beside?: boolean;
}): ReactElement {
  return (
    <>
      <SidebarMenuBadge
        aria-hidden
        title={live ? text : undefined}
        className={`${badgeTone({ live, tone })}${beside ? ' end-8' : ''}`}
      >
        <BadgeCount count={count} live={live} />
      </SidebarMenuBadge>
      {dot && (
        <span
          aria-hidden
          data-slot='navigation-badge-dot'
          className={`pointer-events-none absolute top-1 end-1 size-2 rounded-full ${tone === 'danger' && !live ? 'bg-destructive' : 'bg-primary'} ${live ? PULSE : ''}`}
        />
      )}
    </>
  );
}

/**
 * A sub-menu entry's count, at the end of its row inside the link, in the same colors as a top-level entry's. The
 * words are the entry's, so this is hidden from screen readers.
 */
function SubEntryBadge({
  count,
  live,
  tone,
  text,
}: {
  readonly count: number;
  readonly live: boolean;
  readonly tone: DeclaredTone;
  readonly text: string;
}): ReactElement {
  return (
    <span
      aria-hidden
      data-slot='navigation-sub-badge'
      title={live ? text : undefined}
      className={`ms-auto flex h-5 min-w-5 shrink-0 items-center justify-center px-1 text-xs font-medium tabular-nums ${badgeTone({ live, tone })}`}
    >
      <BadgeCount count={count} live={live} />
    </span>
  );
}

const PULSE = 'animate-pulse motion-reduce:animate-none';

/** The colors of an entry's count: work under way, a declared `attention` or `danger` tone, or a neutral count. */
function badgeTone({
  live,
  tone,
}: {
  readonly live: boolean;
  readonly tone: DeclaredTone;
}): string {
  if (live)
    return 'gap-1 rounded-full bg-primary/10 px-1.5 text-primary dark:bg-primary/20';
  if (tone === 'danger')
    return 'rounded-full bg-destructive/10 px-1.5 text-destructive peer-hover/menu-button:text-destructive peer-data-active/menu-button:text-destructive dark:bg-destructive/20';
  if (tone === 'attention')
    return 'rounded-full bg-primary px-1.5 text-primary-foreground peer-hover/menu-button:text-primary-foreground peer-data-active/menu-button:text-primary-foreground';
  return 'rounded-full bg-foreground/8 px-1.5 dark:bg-foreground/15';
}

function BadgeCount({
  count,
  live,
}: {
  readonly count: number;
  readonly live: boolean;
}): ReactElement {
  return (
    <>
      {live && <span className={`size-1.5 rounded-full bg-primary ${PULSE}`} />}
      {count > 99 ? '99+' : count}
    </>
  );
}

/** An entry inside a sub-menu: a link, or a collapsible sub-menu of its own. */
export function NavigationSubItem({
  item,
  selectedKey,
  onNavigate,
  labelOverride,
  iconOverride,
}: ItemProps): ReactElement | null {
  const contextOverride = useContext(NavigationItemOverridesContext)?.get(
    routeKey(item.route),
  );
  const label = useItemLabel(item, labelOverride ?? contextOverride?.label);
  const Icon =
    iconOverride ?? contextOverride?.icon ?? item.route.navigation?.icon;
  const isSelected = routeKey(item.route) === selectedKey;
  const disclosure = useDisclosure(item, selectedKey);
  const badge = useNavigationBadge(item);
  const children = item.children;
  if (item.section)
    return (
      <NavigationSection
        item={item}
        selectedKey={selectedKey}
        onNavigate={onNavigate}
      />
    );
  if (children.length === 0 && !item.route.componentLoader) return null;

  const link = item.route.componentLoader ? (
    <Link
      to={item.route.path}
      onClick={onNavigate}
      aria-current={isSelected ? 'page' : undefined}
    />
  ) : undefined;
  // A page entry, with or without a sub-menu of its own, carries its count at the end of the link.
  const counted = link && badge.count > 0 ? `${label} · ${badge.text}` : null;
  const content = (
    <>
      {Icon ? <Icon /> : null}
      {counted ? (
        <>
          <span className='min-w-0 truncate'>{label}</span>
          <SubEntryBadge {...badge} />
        </>
      ) : (
        <span>{label}</span>
      )}
    </>
  );

  if (children.length === 0)
    return (
      <SidebarMenuSubItem>
        <SidebarMenuSubButton
          render={link}
          isActive={isSelected}
          // A counted entry is named with its count, as a top-level entry is.
          aria-label={counted ?? undefined}
          className={SELECTED}
        >
          {content}
        </SidebarMenuSubButton>
      </SidebarMenuSubItem>
    );

  return (
    <Collapsible
      open={disclosure.expanded}
      onOpenChange={disclosure.setExpanded}
      render={<SidebarMenuSubItem />}
    >
      {link ? (
        <>
          <SidebarMenuSubButton
            render={link}
            isActive={isSelected}
            aria-label={counted ?? undefined}
            className={`${SELECTED} pe-8!`}
          >
            {content}
          </SidebarMenuSubButton>
          <SidebarMenuAction
            render={<CollapsibleTrigger />}
            aria-label={label}
            className={`top-1 ${DISCLOSURE_ACTION}`}
          >
            <ChevronRight />
          </SidebarMenuAction>
        </>
      ) : (
        <SidebarMenuSubButton render={<CollapsibleTrigger />}>
          {Icon ? <Icon /> : null}
          <span>{label}</span>
          <ChevronRight className={DISCLOSURE_ARROW} />
        </SidebarMenuSubButton>
      )}
      <CollapsibleContent>
        <SidebarMenuSub>
          {children.map((child) => (
            <NavigationSubItem
              key={routeKey(child.route)}
              item={child}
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
 * A disclosure that opens when the selection moves into it and otherwise keeps what the person chose, so navigating
 * elsewhere does not discard other groups' state.
 */
function useDisclosure(
  item: RouteNavigationItem,
  selectedKey: string | undefined,
): { expanded: boolean; setExpanded: (expanded: boolean) => void } {
  const selected = containsSelection(item, selectedKey);
  const [disclosure, setDisclosure] = useState({
    key: selectedKey,
    expanded: selected,
  });
  if (disclosure.key !== selectedKey)
    setDisclosure({
      key: selectedKey,
      expanded: selected || disclosure.expanded,
    });
  return {
    expanded: disclosure.expanded,
    setExpanded: (expanded) => setDisclosure({ key: selectedKey, expanded }),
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

/**
 * The icon mode's entry with children: the icon opens its children in a popover on hover or keyboard focus, as a
 * tooltip cannot hold links. A parent with a page of its own stays a link, and a group holding the selected page is
 * highlighted.
 */
function NavigationPopover({
  item,
  label,
  name,
  iconOverride,
  selectedKey,
}: {
  readonly item: RouteNavigationItem;
  readonly label: string;
  /** The entry's accessible name: its label, with its count when it has one. */
  readonly name: string;
  readonly iconOverride?: AppClientRouteIcon;
  readonly selectedKey: string | undefined;
}): ReactElement {
  const [open, setOpen] = useState(false);
  const restoringFocusRef = useRef(false);
  const Icon = iconOverride ?? item.route.navigation?.icon;
  const page = Boolean(item.route.componentLoader);
  const close = () => setOpen(false);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <SidebarMenuButton
        isActive={containsSelection(item, selectedKey)}
        className={`${SELECTED} data-popup-open:bg-sidebar-accent data-popup-open:text-sidebar-accent-foreground`}
        render={
          <PopoverTrigger
            openOnHover
            delay={0}
            closeDelay={0}
            onClick={
              page
                ? (event) => {
                    event.preventBaseUIHandler();
                    close();
                  }
                : undefined
            }
            onFocus={(event) => {
              if (restoringFocusRef.current) {
                restoringFocusRef.current = false;
                return;
              }
              if (event.currentTarget.matches(':focus-visible')) setOpen(true);
            }}
            nativeButton={!page}
            role={page ? 'link' : undefined}
            render={
              page ? (
                <Link
                  to={item.route.path}
                  aria-current={
                    routeKey(item.route) === selectedKey ? 'page' : undefined
                  }
                />
              ) : (
                <button type='button' />
              )
            }
          />
        }
        aria-label={name}
      >
        {Icon ? <Icon /> : <span>{label}</span>}
      </SidebarMenuButton>
      <PopoverContent
        side='right'
        align='start'
        sideOffset={8}
        initialFocus={false}
        // Returning focus after Escape must not reopen the popup.
        finalFocus={(interaction) => {
          restoringFocusRef.current = interaction === 'keyboard';
          return interaction === 'keyboard';
        }}
        // `styles.css` lines up the rows of its sub-menus as it does in the sidebar.
        className='app-navigation-popover max-h-(--available-height) w-max min-w-40 max-w-sm gap-0.5 overflow-y-auto border border-sidebar-border bg-sidebar p-1.5 text-sidebar-foreground shadow-lg'
      >
        <PopoverTitle className='px-2 pt-1 pb-0.5 text-xs font-medium whitespace-nowrap text-muted-foreground'>
          {label}
        </PopoverTitle>
        <SidebarMenu>
          {item.children.map((child) => (
            <NavigationItem
              key={routeKey(child.route)}
              item={child}
              selectedKey={selectedKey}
              inPopover
              onNavigate={close}
            />
          ))}
        </SidebarMenu>
      </PopoverContent>
    </Popover>
  );
}
