import {
  badgeCount,
  collectHeaderActionItems,
  resolveHeaderActionsMenu,
  useHeaderActions,
  type AppClientBadge,
  type AppClientBadgeHook,
  type AppClientNavigationVisibility,
  type AppClientRegisteredHeaderAction,
  type HeaderActionsMenuConfig,
  type HeaderActionsMenuNode,
} from '@nocobase/app-client';
import { useAuthentication } from '@nocobase/app-plugin-authentication/client';
import { useTranslation } from '@nocobase/i18n/client';
import { Ellipsis } from 'lucide-react';
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
  type ReactPortal,
  type RefObject,
} from 'react';
import { createPortal } from 'react-dom';
import { cn } from 'cn';

import manifest from '../../../package.json' with { type: 'json' };
import { Button } from '#components/ui/button';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '#components/ui/popover';
import { TooltipProvider } from '#components/ui/tooltip';
import { useIsMobile } from '#hooks/use-mobile';

import { headerActionsMenu as defaultHeaderActionsMenu } from '../../config/header-menu.js';
import { useAllowedPageIds } from '../../routing/route-context.js';
import { SystemSettingsButton } from './system-settings-button.js';
import { UserMenu } from './user-menu.js';

/**
 * The System settings entry as a header action named `systemSettings`. By default it sits last among the ordinary
 * actions, just left of the account menu, and on a phone moves into More with them.
 */
const SYSTEM_SETTINGS_HEADER_ACTION: AppClientRegisteredHeaderAction =
  Object.freeze({
    name: 'systemSettings',
    order: Number.MAX_SAFE_INTEGER,
    component: SystemSettingsButton,
    auth: 'required',
    packageName: manifest.name,
    source: 'application',
  });
const OPTIONAL_SYSTEM_SETTINGS_HEADER_ACTION: AppClientRegisteredHeaderAction =
  Object.freeze({ ...SYSTEM_SETTINGS_HEADER_ACTION, visibility: 'optional' });

/**
 * How many shown actions a phone's header holds beside the account menu. With more, the first stays and the rest move
 * into a More popover, so the header keeps one line at 390px.
 */
const PHONE_INLINE_ACTIONS = 2;

/**
 * On a phone the ordinary actions in the bar are drawn as bare icons, without the border and ground their buttons have
 * on a wider screen. An open button keeps its tint, the current page's its border too. Set here,
 * around the button, so that every plugin's action follows; actions placed `beforeAccount` and those inside More keep
 * their own look. A bare icon carries its count on its own corner, the button's corner being out of sight. The bare
 * buttons stand side by side and are a little narrower, so a count is kept short of the next icon and drawn above the next button's ground.
 */
const PHONE_BARE_BADGE =
  'max-md:[&_[data-slot=header-action-badge]]:top-0 max-md:[&_[data-slot=header-action-badge]]:right-auto max-md:[&_[data-slot=header-action-badge]]:left-5 max-md:[&_[data-slot=header-action-badge]]:px-0.5 max-md:[&_[data-slot=header-action-badge]]:z-10';
const PHONE_BARE_ACTION =
  'max-md:[&_:is(a,button).size-10]:w-9 max-md:[&_:is(a,button):not([aria-current],[data-active])]:border-transparent max-md:[&_:is(a,button):not([aria-current],[aria-expanded=true],[data-active])]:bg-transparent';

/**
 * The header's right-hand actions: the buttons the application and its plugins register (`headerActions`) that the
 * viewer may see, composed by `headerActionsMenu` (`client/config/header-menu.ts`), then the account menu, always last.
 * `systemSettings` adds the built-in System settings entry for a viewer who may open a settings page: `default` (or
 * `true`, with `client.systemSettings.entry: header`) follows the ordinary actions, and `optional` shows it only where
 * `headerActionsMenu` names it.
 */
export function HeaderActions({
  systemSettings = false,
  menu = defaultHeaderActionsMenu,
}: {
  readonly systemSettings?: boolean | AppClientNavigationVisibility;
  /** Replaces `headerActionsMenu` from `client/config/header-menu.ts`, for tests or custom shells. */
  readonly menu?: HeaderActionsMenuConfig;
} = {}): ReactElement {
  const { session } = useAuthentication();
  const actions = useHeaderActions({ signedIn: Boolean(session?.user) });
  const allowedPages = useAllowedPageIds();
  const nodes = useMemo(() => {
    const allowed = actions.filter(
      ({ routeId }) => routeId === undefined || allowedPages.has(routeId),
    );
    const catalog =
      systemSettings === false
        ? allowed
        : [
            ...allowed,
            systemSettings === 'optional'
              ? OPTIONAL_SYSTEM_SETTINGS_HEADER_ACTION
              : SYSTEM_SETTINGS_HEADER_ACTION,
          ];
    return resolveHeaderActionsMenu(catalog, menu);
  }, [actions, allowedPages, systemSettings, menu]);
  return (
    <HeaderActionBar menu={nodes}>
      <UserMenu />
    </HeaderActionBar>
  );
}

/**
 * The actions, each with its badge, and `children` after them. An action that renders nothing, such as a feature this
 * viewer cannot use, takes no place: the phone's More popover holds only actions that render something, and a badge
 * shows only on a shown action. A divider in `menu` draws a vertical line before the next shown action, never at
 * either end, twice in a row or inside More.
 */
export function HeaderActionBar({
  actions,
  menu,
  children,
}: {
  readonly actions?: readonly AppClientRegisteredHeaderAction[];
  /** A resolved header with dividers (`resolveHeaderActionsMenu`); takes the place of `actions`. */
  readonly menu?: readonly HeaderActionsMenuNode[];
  readonly children?: ReactNode;
}): ReactElement {
  const nodes = useMemo(
    () =>
      menu ??
      (actions ?? []).map((action): HeaderActionsMenuNode => ({
        kind: 'item',
        id: action.name,
        action,
      })),
    [actions, menu],
  );
  const items = useMemo(() => collectHeaderActionItems(nodes), [nodes]);
  const isMobile = useIsMobile();
  // Each action's component and badge hook stay mounted once, whether the action sits in the bar, in the More popover
  // or nowhere: the component renders into an element of its own, which moves between those places as plain DOM, so
  // moving it never remounts the component or calls its hooks twice.
  // oxlint-disable-next-line react/hook-use-state -- Keep the initial value for this mount.
  const [hosts] = useState(() => new Map<string, HTMLElement>());
  const hostOf = (name: string): HTMLElement => {
    let host = hosts.get(name);
    if (!host) {
      host = document.createElement('div');
      host.style.display = 'contents';
      hosts.set(name, host);
    }
    return host;
  };
  const [rendered, setRendered] = useState<Readonly<Record<string, boolean>>>(
    {},
  );
  const [badges, setBadges] = useState<Badges>({});
  const reportRendered = useCallback(
    (name: string, value: boolean) =>
      setRendered((current) =>
        current[name] === value ? current : { ...current, [name]: value },
      ),
    [],
  );
  const reportBadge = useCallback(
    (name: string, badge: AppClientBadge | undefined) =>
      setBadges((current) =>
        sameBadge(current[name], badge)
          ? current
          : { ...current, [name]: badge },
      ),
    [],
  );
  // An action that held focus when it moved into the closed More popover hands focus to More, so keyboard focus is not
  // dropped on the page.
  const moreRef = useRef<HTMLButtonElement>(null);
  const focusLostRef = useRef(false);
  const onFocusedDetach = useCallback(() => {
    focusLostRef.current = true;
  }, []);
  useLayoutEffect(() => {
    if (!focusLostRef.current) return;
    focusLostRef.current = false;
    moreRef.current?.focus();
  });
  const shown = items.filter((action) => rendered[action.name]);
  // A divider counts only between two shown actions: it is drawn before the next shown action after it.
  const dividerBefore = new Set<string>();
  let pendingDivider = false;
  let anyShown = false;
  for (const node of nodes) {
    if (node.kind === 'divider') {
      pendingDivider = anyShown;
      continue;
    }
    if (!rendered[node.action.name]) continue;
    if (pendingDivider) dividerBefore.add(node.action.name);
    pendingDivider = false;
    anyShown = true;
  }
  const regular = shown.filter(
    (action) => action.placement !== 'beforeAccount',
  );
  const pinned = shown.filter((action) => action.placement === 'beforeAccount');
  const inlineCount =
    isMobile && regular.length > PHONE_INLINE_ACTIONS
      ? PHONE_INLINE_ACTIONS - 1
      : regular.length;
  const inline = regular.slice(0, inlineCount);
  const overflow = regular.slice(inlineCount);
  // The bar in display order; a line never leads the bar, and More takes the line of its first action.
  const bar: ReactNode[] = [];
  const place = (key: string, divider: boolean, element: ReactNode): void => {
    if (divider && bar.length > 0)
      bar.push(<HeaderActionDivider key={`divider:${key}`} />);
    bar.push(element);
  };
  const renderSlot = (action: AppClientRegisteredHeaderAction): void =>
    place(
      action.name,
      dividerBefore.has(action.name),
      <HeaderActionSlot
        key={action.name}
        name={action.name}
        host={hostOf(action.name)}
        badge={badges[action.name]}
        className={
          action.placement === 'beforeAccount'
            ? undefined
            : cn(PHONE_BARE_ACTION, PHONE_BARE_BADGE)
        }
        onFocusedDetach={onFocusedDetach}
      />,
    );
  inline.forEach(renderSlot);
  if (overflow.length)
    place(
      'more',
      dividerBefore.has(overflow[0].name),
      <MoreActions
        key='more'
        actions={overflow}
        hostOf={hostOf}
        badges={badges}
        triggerRef={moreRef}
      />,
    );
  // On a phone the bare buttons stand side by side; those with a border of their own keep their distance.
  const ordinaryCount = bar.length;
  pinned.forEach(renderSlot);
  return (
    <TooltipProvider>
      <div
        className='flex shrink-0 items-center gap-2'
        data-testid='header-actions'
      >
        {items.map((action) => (
          <ActionHost
            key={action.name}
            action={action}
            host={hostOf(action.name)}
            report={reportRendered}
          />
        ))}
        {items.map((action) =>
          action.badge ? (
            <BadgeProbe
              key={action.name}
              name={action.name}
              useBadge={action.badge}
              report={reportBadge}
            />
          ) : null,
        )}
        {ordinaryCount > 0 ? (
          <div
            data-slot='header-actions-ordinary'
            className='flex items-center gap-2 max-md:gap-0'
          >
            {bar.slice(0, ordinaryCount)}
          </div>
        ) : null}
        {bar.slice(ordinaryCount)}
        {children}
      </div>
    </TooltipProvider>
  );
}

/** A vertical line between two groups of header actions, like the one beside the sidebar toggle. */
function HeaderActionDivider(): ReactElement {
  return (
    <div
      aria-hidden
      data-slot='header-action-divider'
      className='h-5 w-px shrink-0 bg-border'
    />
  );
}

type Badges = Readonly<Record<string, AppClientBadge | undefined>>;

/** The phone's More popover, its button carrying the sum of the badges inside. */
function MoreActions({
  actions,
  hostOf,
  badges,
  triggerRef,
}: {
  readonly actions: readonly AppClientRegisteredHeaderAction[];
  readonly hostOf: (name: string) => HTMLElement;
  readonly badges: Badges;
  readonly triggerRef: RefObject<HTMLButtonElement | null>;
}): ReactElement {
  const { t } = useTranslation();
  // Controlled so that following a link inside, such as System settings, closes it; focus then returns to More.
  const [open, setOpen] = useState(false);
  const count = actions.reduce(
    (sum, action) => sum + badgeCount(badges[action.name]),
    0,
  );
  const tones = new Set(
    actions
      .filter((action) => badgeCount(badges[action.name]) > 0)
      .map((action) => badges[action.name]?.tone),
  );
  // The most urgent tone among the actions it holds.
  const tone = tones.has('danger')
    ? 'danger'
    : tones.has('attention')
      ? 'attention'
      : 'default';
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button
            ref={triggerRef}
            variant='outline'
            size='icon'
            className={cn(
              'relative size-10 max-md:w-9 rounded-xl border-border bg-background/60 text-foreground max-md:border-transparent max-md:not-aria-expanded:bg-transparent dark:border-border max-md:dark:border-transparent max-md:dark:not-aria-expanded:bg-transparent',
              PHONE_BARE_BADGE,
            )}
            aria-label={t('navigation.moreActions')}
            data-testid='header-actions-more'
          />
        }
      >
        <Ellipsis />
        {count > 0 ? <CornerBadge count={count} tone={tone} /> : null}
      </PopoverTrigger>
      <PopoverContent
        align='end'
        className='w-auto flex-row flex-wrap items-center gap-2 p-2'
        aria-label={t('navigation.moreActions')}
        onClick={(event) => {
          if ((event.target as Element).closest('a[href]')) setOpen(false);
        }}
      >
        {actions.map((action) => (
          <HeaderActionSlot
            key={action.name}
            name={action.name}
            host={hostOf(action.name)}
            badge={badges[action.name]}
          />
        ))}
      </PopoverContent>
    </Popover>
  );
}

/** Renders one action's component into its own element and tells the bar whether it rendered anything. */
function ActionHost({
  action,
  host,
  report,
}: {
  readonly action: AppClientRegisteredHeaderAction;
  readonly host: HTMLElement;
  readonly report: (name: string, rendered: boolean) => void;
}): ReactPortal {
  const { name, component: Component } = action;
  useLayoutEffect(() => {
    const update = () => report(name, host.hasChildNodes());
    update();
    const observer = new MutationObserver(update);
    observer.observe(host, { childList: true });
    return () => {
      observer.disconnect();
      report(name, false);
    };
  }, [name, host, report]);
  return createPortal(<Component />, host);
}

/** Calls one action's badge hook and hands its result to the bar. */
function BadgeProbe({
  name,
  useBadge,
  report,
}: {
  readonly name: string;
  readonly useBadge: AppClientBadgeHook;
  readonly report: (name: string, badge: AppClientBadge | undefined) => void;
}): null {
  const badge = useBadge();
  const count = badgeCount(badge);
  const tone = badge?.tone;
  useEffect(() => {
    report(name, count > 0 ? { count, ...(tone ? { tone } : {}) } : undefined);
  }, [name, count, tone, report]);
  useEffect(() => () => report(name, undefined), [name, report]);
  return null;
}

/** Where a shown action sits, in the bar or in More: its rendered element moved in, and its badge on the corner. */
function HeaderActionSlot({
  name,
  host,
  badge,
  className,
  onFocusedDetach,
}: {
  readonly name: string;
  readonly host: HTMLElement;
  readonly badge: AppClientBadge | undefined;
  readonly className?: string;
  /** Called when the slot goes away while its action holds focus. */
  readonly onFocusedDetach?: () => void;
}): ReactElement {
  const anchorRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const target = anchorRef.current;
    if (!target) return;
    target.append(host);
    return () => {
      if (host.parentNode !== target) return;
      if (host.contains(document.activeElement)) onFocusedDetach?.();
      target.removeChild(host);
    };
  }, [host, onFocusedDetach]);
  const count = badgeCount(badge);
  return (
    <div
      className={cn('relative flex shrink-0', className)}
      data-header-action={name}
    >
      <div ref={anchorRef} className='contents' />
      {count > 0 ? (
        <CornerBadge count={count} tone={badge?.tone ?? 'default'} />
      ) : null}
    </div>
  );
}

/**
 * A count on a button's top-right corner, ringed in the background so it stays apart from the border. The action's own
 * accessible name carries what the count means, so this is hidden from screen readers.
 */
function CornerBadge({
  count,
  tone,
}: {
  readonly count: number;
  readonly tone: NonNullable<AppClientBadge['tone']>;
}): ReactElement {
  return (
    // ui-component-exception: an 11 px count badge on an icon button; text-xs would overflow its 18 px circle
    <span
      aria-hidden
      data-slot='header-action-badge'
      data-tone={tone}
      className={cn(
        'pointer-events-none absolute -top-1.5 -right-1.5 flex h-4.5 min-w-4.5 items-center justify-center rounded-full px-1 text-[0.6875rem] leading-none font-medium tabular-nums ring-2 ring-background',
        tone === 'danger'
          ? 'bg-destructive text-background'
          : tone === 'attention'
            ? 'bg-primary text-primary-foreground'
            : 'bg-muted-foreground text-background',
      )}
    >
      {count > 99 ? '99+' : count}
    </span>
  );
}

function sameBadge(
  left: AppClientBadge | undefined,
  right: AppClientBadge | undefined,
): boolean {
  return left?.count === right?.count && left?.tone === right?.tone;
}
