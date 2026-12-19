# Customizing the application shell

The shell is `client/routing/` and `client/layouts/`, with the header, sidebar and account controls in `client/layouts/components/`. It is template scaffolding this application owns: declare business pages, menus and permissions on the routes instead ([`page.md`](page.md)), and change the shell only when they cannot express the requirement. When you do, comment in the code what you changed and why, so that a later template upgrade can judge whether the change is still needed, and record the shell's application-specific behavior in `.agents/rules/` as [application structure](../../app-structure.md) describes.

## 1. Behaviors to keep

- There is no separate settings layout: every signed-in page renders inside `AppLayout`, except a page or group that declares `layout: 'none'` (or a contribution's `defineAppRoutes(routes, { layout: 'none' })`), which `AppRouter` renders in `StandalonePageLayout` with no header or sidebar after the same sign-in, session preparation and `authz` checks; it still receives `RouteTreeProvider`, so `BackButton` works in its child pages ([`page.md`](page.md#backbutton-only-without-the-shell-header)). Administration pages are System settings routes under `/settings`, shown through one entry, at the bottom of the sidebar or where `client.systemSettings.entry` places it, that opens the first settings page the viewer may open, or on a phone lists them; on any settings page the sidebar shows the settings menu instead of the business menu, and the breadcrumb's System settings level links back to `/settings` ([System settings navigation](../../settings-navigation.md)). Do not add a second layout, a resident settings sidebar or a router split for settings. The shell shares its single page permission check with pages through `RouteTreeProvider`'s `access` (`useRouteAccess`); the settings menu, `/settings` itself and module tabs read it rather than checking again.
- The shell reads its configurable parts from the `client` section of `config.yml`, which the server renders into the HTML so the first paint already follows them (`client/lib/shell-config.ts`, defaults in `client/config/`): `systemSettings.entry` and `enabled` place or remove the System settings entry ([System settings navigation](../../settings-navigation.md#the-entrys-placement)); the main application sidebar menu is composed in `client/config/app-menu.ts` (`appMenu`) and the settings menus are composed in `client/config/settings-menu.ts` (`systemSettingsMenu`, `personalSettingsMenu`), all sharing the `item`, `submenu`, `group`, `divider`, `hide`, and `remaining` primitives from `client/config/menu-primitives.ts` ([the menu's structure](../../settings-navigation.md#the-menus-structure)); `layout.sidebarVariant` is shadcn's `<Sidebar variant>`: `sidebar` against the page's edge (the default), `floating` as a floating card, or `inset`, set into the sidebar's ground with the header and the page as a rounded card beside it (the column carries `SidebarInset`'s classes on a `div`, so the page region stays the only `main` landmark), while the phone keeps its sheet; `layout.sidebarFooter` is the sidebar's footer, `default` (two compact lines with the NocoBase brand, `CE` / `Pro` / `EE` edition badge and template version), `compact` (one line with the brand and edition badge), `false`, or `{ title, subtitle?, href? }` for the application's own text, which only Professional and Enterprise applications offer (a Community application ignores it and does not declare it as a setting), rendered identically on application and settings pages; `app.title`, `app.logo`, `app.favicon` and `app.watermark` brand the shell. `app.logo` is one image or `{ light, dark, mark, markDark }`: `light`/`dark` are the full logo of the expanded sidebar, `mark`/`markDark` the square mark of the collapsed sidebar and the sign-in pages; `dark` and `mark` fall back to `light`, `markDark` to `mark`, `dark`, then `light`, and an image that fails to load gives way to the title. Each is a path under `public/` or an `https://` URL. `app.watermark` is the image behind the content, a path, `https://` URL or inline image drawn at a low opacity; left out it is the NocoBase background geometry, and `''` (or `false`, from earlier versions) draws none, whatever the logo. Configuring a logo leaves the sign-in pages' NocoBase panel out. The server writes `app.title`, `app.favicon` (in place of the page's `icon` links, keeping `apple-touch-icon` and `mask-icon`, or right after `<head>` when there is none; only the ordinary spelling `<link rel="icon" …>` in `index.html` is recognized, with or without quotes around `icon`) and the logo's mark (`og:image`, `twitter:image`) into the HTML it returns, so the tab and shared links show them without the client running. Sites a link is shared to need a full image URL: an `https://` logo is used as it is, and a path becomes one on the top-level `app.publicOrigin` and the mount path when that is set; without it the path stays relative. The icon's path becomes a full URL on `app.publicOrigin` the same way, so a proxy rewriting the page's root-relative URLs cannot point it elsewhere. Brand the application through these settings rather than editing `app-brand.tsx`, `sidebar-footer.tsx` or `index.html`.
- `AppLayout` wraps the `Outlet` in a full-height container centered within the theme's `--app-content-max-width` ([`theme.md`](theme.md#content-width)), so every page, a plugin's included, shares one maximum width, and a page with `h-full` still fills the content area's height. The container publishes the width it applies as `--app-layout-content-width`; a covering `RouteChildPage` layer spans the content area and centers its page within that width, so outside the shell, on a `layout: 'none'` page, the layer has no limit of its own. A signed-in route that needs the whole column, such as a board or a diagram, declares `layout: 'fullWidth'` (or a contribution's `defineAppRoutes(routes, { layout: 'fullWidth' })`), and so may a system settings page; a page and its children share it. Do not add a maximum width to `PageContainer` or to single pages.
- The content area is what remains of the window below the header and anything above it, such as a banner: the column is a flex column of the full viewport height, `main` takes the rest (`flex-1 min-h-0`) and scrolls inside. A page that fills it, such as a workbench with its own scrolling panes and an input bar at the bottom, uses `h-full` (or `min-h-full` to grow and scroll with the page), never `h-[calc(100svh-4rem)]` or another viewport calculation, which breaks under a banner or another density preset and adds a second scrollbar. The header's height is published as `--app-header-height` (`client/styles.css`, in spacing units so it follows the density preset) for what has to line up with it, such as the sidebar's brand row; read it with `h-(--app-header-height)` rather than repeating `h-16`.
- The account menu's language control (`client/layouts/components/language-switcher.tsx`) is a submenu with radio items and must stay inside `DropdownMenuContent`, which provides its keyboard navigation and selected state.
- Collapsible navigation groups keep their expanded or collapsed state while the navigation tree stays mounted; opening a new page expands its ancestor groups without collapsing the others.
- The sidebar is shadcn's `Sidebar`, composed in `client/layouts/components/app-sidebar.tsx` (provider, desktop sidebar, phone sheet, header toggle) and `navigation-menu.tsx` (the route tree as `SidebarMenu*` entries: a top-level group with no page is a section under a heading, its entries always shown; clickable parents and nested groups are controlled `Collapsible` sub-menus; counts beside entries come from the route's `navigation.badge` or the layout's `badges`, [`page.md`](page.md#a-count-beside-an-entry)). Keep `client/components/ui/sidebar.tsx` as the shadcn CLI writes it and change the sidebar from these two files: the widths are set through the provider's `style` in spacing units (`--sidebar-width`, `--sidebar-width-icon`) so they follow the density preset; the phone sheet is rendered in `app-sidebar.tsx` with a translated title instead of the primitive's own; and the provider's Ctrl/Cmd+B shortcut is stopped by a `document` keydown listener, so the key stays with editors.
- The desktop sidebar can collapse to icons: leaf entries then show their label in a tooltip without delay and section headings hide and their entries keep their icons, collapsible groups open in a popover on hover or keyboard focus, keeping the filtered entries, parent-page links, nested groups and the highlight of the group holding the current page. The collapsed state is shared through `useSidebarPreference` under `nocobase:sidebar:collapsed` by every application on the same origin, while whether the phone sheet is open stays local to each layout.
- Keep `RouteLeaveBoundary` in `AppLayout` outside every page Activity, including nested routes. Settings forms register with this shell boundary so navigation, confirmation dialogs and `beforeunload` protection remain active during permission checks. A final denial or session change removes the retained form guards. Activity restores Effects after a successful check, so mounted data hooks re-fetch; count those requests when assessing refresh cost.
- The authorization provider clears the permission snapshot before rendering a new session; route navigation and page guards subscribe to the authorization revision, so account switches and permission changes take effect without a reload.
- When signing out, the account menu checks the result from Better Auth and shows a localized error message on failure; do not treat navigating away as having signed out.

## 2. Header icon buttons

The icon button area in the top-right corner of the page is rendered by `client/layouts/components/header-actions.tsx` (the layout's header, not `PageHeader`'s `actions`): the buttons the application and its plugins register as header actions, by `order`, then the account menu, always last. Actions with `placement: 'beforeAccount'` stay inline next to the account menu. On a phone the remaining actions share two inline positions with the More popover; a button that renders nothing takes no place and shows no badge. A signed-out visitor sees only buttons registered with `auth: 'optional'`, without badges: the layout passes `signedIn` to `useHeaderActions({ signedIn })`, which leaves the others out. Add a button by registering it in `client/header-actions.ts` — `{ name, order, component, auth?, badge? }`, where `badge` is a hook like a [navigation entry's](page.md#a-count-beside-an-entry) drawn on the button's corner — and hide or replace a plugin's button by name there with `headerActionOverrides` (`{ name: 'inbox', hidden: true }` or `{ name: 'inbox', component: MyInboxButton }`); do not edit `header-actions.tsx` for it. A plugin registers its own with `headerActions` in `defineClientPlugin()`. Choose the hover behavior by what the entry does:

| What the entry does                                     | On hover                                                                                                           | Examples            |
| ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ | ------------------- |
| Navigates to another page                               | Show a short tooltip describing the destination or purpose                                                         | Help, Notifications |
| Opens a menu or configuration panel on the current page | Open the panel on hover; close it once the pointer leaves the trigger and panel area. Do not add a tooltip as well | Account menu        |

Actions linked to a page through `routeId` and their badges stay hidden while the shell checks page access. When allowed actions appear, phone layouts recalculate which actions are inline and which are in More.

### Navigation entries

Use `Tooltip`, `TooltipTrigger`, and `TooltipContent`, and pass the router's `Link` through the trigger's `render`. The header already provides a `TooltipProvider`; show the tooltip below (`side='bottom'`). Declare the target page in `client/routes.ts` first ([`page.md`](page.md#1-declare-the-route)).

```tsx
// client/components/help-header-button.tsx, registered in client/header-actions.ts:
// defineHeaderActions([{ name: 'help', order: 100, component: HelpHeaderButton }])
import { useTranslation } from '@nocobase/i18n/client';
import { CircleHelp } from 'lucide-react';
import type { ReactElement } from 'react';
import { Link } from 'react-router';
import {
  Tooltip,
  TooltipTrigger,
  TooltipContent,
} from '#components/ui/tooltip';

const ACTION_LINK_CLASS =
  'inline-flex size-10 items-center justify-center rounded-xl border border-border bg-background/60 text-foreground transition-colors hover:bg-muted';

// Goes to the help page and shows a short hint on hover and keyboard focus.
export function HelpHeaderButton(): ReactElement {
  const { t } = useTranslation();
  return (
    <Tooltip>
      <TooltipTrigger
        render={<Link to='/help' className={ACTION_LINK_CLASS} />}
        aria-label={t('help.title', { defaultValue: 'Help' })}
      >
        <CircleHelp className='size-5' />
      </TooltipTrigger>
      <TooltipContent side='bottom'>
        {t('help.title', { defaultValue: 'Help' })}
      </TooltipContent>
    </Tooltip>
  );
}
```

- `ACTION_LINK_CLASS` above matches the size, radius and border of the header's other icon buttons, such as More in `header-actions.tsx`; keep header entries the same size and style. It sets no focus style: the shared focus rule in `client/styles.css` draws the same 2px focus for links and buttons ([section 11 of `styling.md`](styling.md#11-what-clientstylescss-provides)).
- Translate both the tooltip and the `aria-label` (an unread count can go in the `aria-label`). The tooltip also shows on keyboard focus; do not turn that off. Do not also set a native `title`, or a second browser tooltip appears.

### Menus and configuration panels

- Use `DropdownMenu` for action menus and submenus, and `Popover` for configuration panels. Set `openOnHover` and `delay={0}` on the trigger; closing has no delay (`closeDelay` defaults to 0). See `client/layouts/components/user-menu.tsx`.
- Leave the hover region between trigger, panel and submenu, positioning, focus and dismissal (click, touch, keyboard, Esc) to the component, including near the screen edge.
- Keep the component's default distinction: a panel opened by hover closes when the pointer leaves; a panel opened by click stays open until an outside click or Esc. Do not force a click-opened panel to close like a hover-opened one with mouseleave handlers, coordinate checks, timers or extra open state.
- When selecting an item completes the action, use the component's built-in dismissal: the language radio items in the account menu have `closeOnClick`, so the menu closes immediately after a selection (`language-switcher.tsx` in the same directory); by default, radio items do not close the menu on selection. The account menu's Theme submenu (`client/theme/theme-settings.tsx`) keeps `closeOnClick={false}` so you can keep adjusting; Escape closes the submenu before the account menu.

Whichever entry you change, reuse its existing interaction tests; do not simulate layout or submenu pointer geometry in jsdom, which does not match a real browser.

## 3. Verify

- Run the shell tests that cover what you changed: `tests/client/layout-i18n.test.tsx` (the configured entry, footer, brand, sidebar variant, and the settings menus' primitives, search, folding, icon mode and dialog), `shell-config.test.ts`, `tests/client/header-hover.test.tsx` (hover, keyboard and Escape), `navigation-menu.test.tsx`, `sidebar-permissions.test.tsx`, `sidebar-preference.test.tsx` and `language-switcher.test.tsx` under `tests/client/`, and `tests/client/client-shell.test.tsx` and `tests/client/user-menu-sign-out.test.tsx`.
- Look at the App layout in the browser, on the desktop and at 375px, with the sidebar expanded and collapsed.
