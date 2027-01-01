# System settings navigation

Every administration surface of an application lives under `/settings`, behind one System settings entry, at the bottom of the sidebar unless `config.yml` places it elsewhere ([the entry's placement](#the-entrys-placement)); what each person configures for themselves lives under `/me` as [personal settings](#personal-settings). Opening it goes straight to the first page the viewer may open, in menu order, as `/me` does for personal settings; on a phone, where the sidebar is a closed drawer, `/settings` and `/me` instead show their menu as the page, with Back beside the page title and, for System settings, a full-width search box above the menu, so a page's way back lands on that list; while the viewer is on any `/settings` page, the sidebar shows the settings menu instead of the business menu: the sidebar's top header switches to Back with the System settings title and a compact home brand mark on expanded desktop, while the full-width search box that filters the menu by an entry's or a container's name stays in view above the menu (`client/layouts/components/settings-top.tsx`), with a subtle divider appearing only while the menu scrolls, then the [settings menu primitives](#the-menus-structure) render regular pages flat at top level and keep submenu-marked suites (such as AI) collapsed by default. Collapsible containers keep what the viewer toggled while moving between settings pages, opening a page inside a folded container expands its ancestors automatically, and a search holds every matching container open until it is cleared. A module with several views shows them as tabs. Build every administration page into this structure without the user asking for it, and keep everyday business entries — the inbox, approval to-dos, a team's mailbox, a knowledge base people read — in the business navigation even when their names sound administrative.

## The entry's placement

The `client.systemSettings` section of `config.yml` places the entry, and the page renders with it from the first paint because the server puts the `client` section into the HTML:

```yaml
client:
  systemSettings:
    entry: sidebar # sidebar (default) | header | none
    enabled: true # false mounts no /settings page at all
```

- `header` shows a settings button left of the account menu, after the other header actions. On settings pages it is highlighted and leads back where Back does, the page the viewer left; on a phone it moves into More with them, and More closes once it is picked. Like the sidebar entry, it appears only to a viewer who may open a settings page.
- `none` shows no entry; `/settings` still opens for those allowed, for example from a link the application places itself.
- `enabled: false` leaves every System settings page out of the router, a plugin's included, so `/settings` and its pages lead home. Header actions linked to a settings page disappear with it.

Do not move or hide the entry by editing `AppLayout`; set the configuration.

## The menu's structure

The System settings menu, the personal settings menu, and the personal settings dialog share one composable primitive model (`client/config/settings-menu.ts`):

- `item`: a direct link row at the current level. By default, every built-in category except `ai` flattens its modules straight into top-level `item` rows in category and page `navigation.order` order, with no built-in headings or dividers. When referencing a submenu-marked category such as `item('ai')`, pass `{ flatten: true }` to flatten its entries to the current level or `{ defaultOpen: true }` to open it by default.
- `submenu`: a collapsible row with its icon and an indented list of children (`defaultOpen` defaults to `false`). The built-in `ai` category is marked as a default-collapsed submenu; plugins can also mark a shared `category: true` group with `submenu: true` (so sibling plugins can still join it by `parent`) or declare a root `kind: 'submenu'` group.
- `group`: an optional titled section that an application can compose in `client/config/settings-menu.ts`, static by default or foldable with `collapsible: true`.
- `divider`: an optional visual separator between adjacent entries or sections. Normalization automatically trims empty containers as well as leading, trailing, and duplicate dividers after permission filtering or search.

By default both `systemSettingsMenu` and `personalSettingsMenu` in `client/config/settings-menu.ts` are `undefined`, so the menu follows category and page `navigation.order` directly: Accounts and permissions (Users first, so a desktop `/settings` opens it for an administrator), the AI submenu (Agent, Model services, Runtimes, Skills, MCP, CLI, Usage), Messages, Workflows and automation, Data and files, Application & appearance, System, and Other, with any custom `category: true` category placed at its own `navigation.order`.

Customize the menu order or add custom groups, submenus, dividers, and hidden entries by exporting `systemSettingsMenu` or `personalSettingsMenu` in `client/config/settings-menu.ts` using `item`, `submenu`, `group`, `divider`, `hide`, and `remaining` from `@nocobase/app-client`, ending with `remaining()` so newly installed plugins remain visible automatically; use `hide(...)` to omit specific entries while keeping `remaining()`. To compose the main application sidebar with the same primitives—including pulling in `visibility: 'optional'` built-in pages or promoting a System settings page into the main sidebar so it opens without switching into the Settings sidebar—export `appMenu` in `client/config/app-menu.ts`. Entries reference routes by route `id` (`<packageName>:<name>`), `name`, category id or route key, not by URL path. `item`, `submenu` and `group` take a `title` as a translation key, plain string or locale map (`{ 'en-US': 'Workspace', 'zh-CN': '工作台' }`), and `item` and `submenu` an `icon` as a Lucide component or a name registered in `client/config/menu-icons.ts` (`menuIcons`, Lucide kebab-case names); add an icon there before naming it, since an unregistered name renders no override. The settings menus share the sidebar's standard `.app-navigation` row sizing with the application menu so switching between application and settings pages keeps row height and alignment consistent. In desktop icon-only mode, the search and group headings hide and Back stays as an icon: `item` rows stay as icons with tooltips, `submenu` rows open their children in a popover on hover or keyboard focus, and `group` or `divider` boundaries draw separators. Legacy `client.layout.settingsMenuStyle` values in existing `config.yml` files are silently ignored without validation errors. Do not fork `settings-navigation.tsx` to regroup entries.

## Declare settings pages with `defineSystemSettingsRoutes()`

A settings page is declared with `defineSystemSettingsRoutes()` from `@nocobase/app-client/plugins`, by the application or by a plugin. Its definition is the same as an application page's (`name`, `path`, `auth`, `authz`, `navigation`, `breadcrumb`, `presentation`, `componentLoader`, `children`), and it joins the same route tree, guards, breadcrumbs and lazy loading; only three things differ:

- Its `path` is relative to `/settings`: `path: '/users'` opens at `/settings/users`, and `path: '/'` at `/settings` itself. The category never appears in the URL.
- A top-level page names its category with `parent`, such as `parent: SYSTEM_SETTINGS_CATEGORIES.account` (the id `'account'`). A page naming a category nobody declares, or one the application hides, is shown under `other`, with a warning in development. A top-level group must declare `kind: 'module'`, `kind: 'submenu'`, or `category: true` to add a category, as [categories](#categories) describes.
- Give the first protected page a stable `pageAccess` check. Missing checks fall back to `'unrestricted'`. The API separately guards a settings action.

```ts
import {
  defineSystemSettingsRoutes,
  pageAccess,
  SYSTEM_SETTINGS_CATEGORIES,
} from '@nocobase/app-client/plugins';

export default defineSystemSettingsRoutes([
  {
    parent: SYSTEM_SETTINGS_CATEGORIES.data,
    name: 'storage',
    path: '/storage', // /settings/storage
    authz: pageAccess('settings.fileStorage'),
    navigation: {
      title: 'settings.storage',
      description: 'settings.storageDescription',
      icon: HardDrive,
    },
    breadcrumb: { title: 'settings.storage' },
    componentLoader: () => import('./pages/settings/storage.js'),
  },
]);
```

A plugin contributes its settings pages the same way, from its client entry. `defineAppRoutes()` stays for business pages: an application page cannot join a settings category, and a settings page cannot join an application group.

## The structure is the route tree

| Level    | Declared by                                                                                                                         | Shown as                                                                                                      |
| -------- | ----------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| Settings | the application's `settings` group, which `withSettingsShell` (`client/routing/settings-shell.ts`) wraps around every settings page | the Settings entry at the bottom of the sidebar; its title and icon are the application's                     |
| Home     | `settingsHome` at `path: '/'`                                                                                                       | `/settings` itself: opens the first page the viewer may open; on a phone it lists the pages                   |
| Category | a built-in category (`systemSettings.<id>`, see [categories](#categories)), or a root group with `category: true` from any package  | flattens its entries to top level by default, or renders as a collapsible submenu when marked `submenu: true` |
| Module   | a page, or a group with `kind: 'module'`, inside a category                                                                         | one entry in the settings menu (icon and `navigation.title`)                                                  |
| Tab      | a page with `navigation` inside a module group                                                                                      | a URL-backed tab in `SettingsModulePage`                                                                      |

- Give every module `navigation.title`, `navigation.description` (one sentence on what it is for, translated like the title) and an icon; the description is kept for overviews such as the permission editor.
- A module with one view is a page; it renders its content directly, with no single tab. A module with several views is a group with `breadcrumb` whose pages each declare `navigation` and `authz` but no `breadcrumb`, since a tab is a view of its module; wrap each view in `SettingsModulePage` from `client/pages/settings/settings-module-page.tsx`, which derives the tabs, hides the ones the viewer may not open and drops the tab bar when only one remains. The menu entry opens the first tab the viewer may open, and the menu entry stays selected on every view and child page of the module. A module whose page already has its own tabs, such as workflow management's definitions and executions layout, stays a page. The menu has at most two levels, category and module; deeper levels are tabs, child pages or drawers.
- Back returns to the page the viewer left for settings, whether in the business menu or in another sidebar such as a module's or personal settings, and leaves one sidebar area at a time. The areas passed through are kept as a stack in session storage, which a reload preserves; moving between settings pages does not change the target, returning to an area already passed through cuts the stack back to it, and a page opened directly leads to `/`. On a phone the same settings menu is the sidebar drawer, and `/settings` and `/me` themselves show it as their page, starting with the same Back; the header's arrow on every settings page leads to that list.
- Never add another sidebar entry for administration, a second settings layout or a hand-written list of settings pages. Never register a placeholder entry for a capability the application does not use, and never put a dead link or a page that only says "coming soon" in a category.
- The home page (`settingsHome`) is `authz: 'skip'`: it grants nothing and only forwards to the first page the viewer may open, or lists the pages the viewer may open on a phone, or shows an empty state when there is none. Hiding a menu entry is presentation; every module keeps its own `authz` and its server checks.

## Categories

The categories are built in, so every application and plugin shares the same default placement slots. `@nocobase/app-client` adds them to each settings surface something contributes to, titled with `settings.categories.<id>` and `settings.personal.categories.<id>` in app-client's own namespace (`APP_CLIENT_NAMESPACE`, `@nocobase/app-client`), which ships the English and Chinese titles below. Name one with `SYSTEM_SETTINGS_CATEGORIES` or `PERSONAL_SETTINGS_CATEGORIES` from `@nocobase/app-client/plugins`. Regular categories flatten directly into top-level menu items; only categories marked `submenu: true` (such as `ai`) render their category title in the sidebar. The orders below place the categories in the flat layout; the built-in plugins give their pages explicit orders 100 apart within a category, so another page fits between two without depending on registration order.

| System settings id | Title                    | Order | Holds                                                                |
| ------------------ | ------------------------ | ----- | -------------------------------------------------------------------- |
| `account`          | Accounts and permissions | 100   | users, roles and permissions, authentication, API keys               |
| `ai`               | AI                       | 200   | agents, models, runners, skills, MCP, CLI, usage, knowledge indexing |
| `messages`         | Messages                 | 300   | notifications, mailboxes                                             |
| `automation`       | Workflows and automation | 400   | workflows, approvals, scheduled jobs                                 |
| `data`             | Data and files           | 500   | file storage, databases                                              |
| `application`      | Application & appearance | 600   | the application's name, logos, theme, layout and default language    |
| `system`           | System                   | 700   | plugins, configuration, cluster, logs, deployment, App Foundation    |
| `other`            | Other                    | 900   | pages that fit no other category; cannot be hidden                   |

Personal settings have `account` (100, account security, preferences and notifications) and `integrations` (200, API keys and connected accounts). A category no page joins is not shown.

- There is no built-in business category. An application or plugin with business configuration adds its own: a root group with `category: true` and a `navigation.order` between the built-in ones, such as `{ name: 'crm', category: true, navigation: { title: 'crm.settings', order: 150 }, children: [] }`. Its id is its name, and other packages join it with `parent: 'crm'`. Declaring an id twice in one settings surface, or redeclaring a built-in one, is a registration error; the same id in System and personal settings are two categories. A category declares no `path` and no `breadcrumb`: it only groups the menu, so its pages keep their own URLs and the trail never names it, wherever the page is filed.
- A plugin that ships ready-made settings pages registers them in a built-in category when the application asks. `@nocobase/app-plugin-agents` does so with `agents({ settingsRoutes: true })` in `client/plugins.ts`: Agents, Models, Runtimes, Skills, MCP, CLI and Usage join AI at `/settings/agents`, `/settings/models`, `/settings/runtimes`, `/settings/skills`, `/settings/mcp`, `/settings/cli` and `/settings/usage`, each keeping its own page grant, and their links to one another (a new skill, back to the library, an agent from Usage) stay under `/settings`. Without the option the plugin registers nothing and the application routes the definitions from `@nocobase/app-plugin-agents/client/routes` where it keeps them.
- To customize how settings entries are ordered, grouped, flattened, hidden, or collapsed into submenus in an application, export `systemSettingsMenu` or `personalSettingsMenu` in `client/config/settings-menu.ts` (`defineSettingsCategories()` is deprecated). Both menus share the same `navigation.visibility: 'optional'` semantics as `client/config/app-menu.ts`: a System or Personal settings route marked `visibility: 'optional'` stays out of the default settings menu and `remaining()` until the application places it explicitly with `item('<route-id>')`.
- Every other top-level group is a module (`kind: 'module'`) or a submenu (`kind: 'submenu'`); a group with none of those is a registration error, so a former category declaration cannot silently become a module.
- Registered routes carry `kind: 'category'`, `kind: 'submenu'`, or `kind: 'module'` and, on a category, `category: '<id>'`; the route name is `<surface>.<id>`, such as `systemSettings.account`, for built-in and added categories alike, and a built-in category's `packageName` is `@nocobase/app-client`. Submenu-enabled categories (such as the built-in `ai` category) and `kind: 'submenu'` groups carry `submenu: true` and `defaultOpen?: boolean`.

## URLs, breadcrumbs and permissions

Each module and tab keeps a URL of its own under `/settings`, so refresh, bookmarks and Back and Forward work, and System settings links back to the home from every trail. A module's page and each of its horizontal tabs read System settings → module, whether the tabs are pages of a module group or child routes of one page; only an independent child page or a record's detail page under the module adds a level, System settings → module → record name or page name, whose module level returns to the list or tab it came from. Dialogs and drawers leave the trail as it is, and so does a record selected beside its list on the same page. A record's page names the record with `usePageBreadcrumb`, with a static title while it loads, and lists only the module and the record: the shell adds System settings in front. Navigate inside a module with relative links or `useResolvedPath('..')` rather than a hard-coded absolute path, so the module works wherever it is mounted. When moving a module across surfaces, migrate the stored grants and give administration its own IDs. When its URL changes, as for a page that was declared with `defineAppRoutes()` outside `/settings`, keep the old URL working with a redirect and say so in the delivery; route definitions reject wildcards, so a template lists its redirects in `client/lib/settings-redirects.ts`, which the shared `AppRouter` renders; Default lists none.

## Personal settings

Pages where each signed-in person configures their own account — their profile, their own API keys, their mail accounts, language and appearance — are personal settings, declared with `definePersonalSettingsRoutes()` and mounted under `/me`. They follow the same rules as system settings (definitions, built-in categories named by `parent`, a URL that never contains the category, at most two menu levels) with these differences:

- The entry is the first item of the account (avatar) menu, opening `/me`, which leads to the first personal page; Language and Theme stay in that menu as shortcuts to the same preferences. Personal settings never appear in the business menu or the System settings menu.
- Without an `authz` of its own, a personal page admits every signed-in person (`authz: 'skip'`, `auth: 'required'`) and stays out of page permissions. Its server reads and writes only the current person's data, taken from the session, never a user id from the request.
- The categories are the built-in `account` and `integrations`; the templates ship Preferences (`personalAppearance`, `/me/preferences`). While on `/me/*`, the sidebar places Back with the Personal settings title in its top header and the person's identity with their email above the personal settings menu, which has no search, and the trail reads Personal settings → page. The personal settings dialog shows its title, the person's identity with their email, and the same flat menu. Back returns to the page the viewer left for personal settings, which is the system settings page when they came from there.
- A feature that has both an application-wide and a personal side, such as API keys, declares one page on each surface; routes of one surface cannot join a group of the other.

```ts
import {
  definePersonalSettingsRoutes,
  PERSONAL_SETTINGS_CATEGORIES,
} from '@nocobase/app-client/plugins';

export default definePersonalSettingsRoutes([
  {
    parent: PERSONAL_SETTINGS_CATEGORIES.integrations,
    name: 'myMailAccounts',
    path: '/mail-accounts', // /me/mail-accounts
    navigation: { title: 'me.mailAccounts' },
    breadcrumb: { title: 'me.mailAccounts' },
    componentLoader: () => import('./pages/me/mail-accounts.js'),
  },
]);
```

## Standard modules

| Module                | Route                                                                                                                                                                                          | Views                                                                                                                                                                                                                |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Appearance            | `appearance` page in `application` (`@nocobase/app-plugin-config`)                                                                                                                             | one page                                                                                                                                                                                                             |
| Users                 | `settingsUsers` in `account` (`@nocobase/app-plugin-users`)                                                                                                                                    | one page                                                                                                                                                                                                             |
| Roles and permissions | `permissionManagement` in `account` (`@nocobase/app-plugin-authorization`)                                                                                                                     | Roles (`settingsRoles`), the installed rule plugins' pages (`settingsDefaultAccess`, `settingsSharingRules`, `settingsRestrictionRules`) and Permission check (`settingsPermissionCheck`)                            |
| Schedules             | `schedules` page in `automation` (`@nocobase/app-plugin-scheduler`)                                                                                                                            | one page                                                                                                                                                                                                             |
| Workflow management   | a module in `automation` the application registers with its first process ([Lifecycle UI](lifecycle-ui.md)); name it `workflowManagement` so the Default home page's Workflow card links to it | Definitions and Executions tabs                                                                                                                                                                                      |
| Notifications         | `notificationManagement` module in `messages`, path prefix `/notifications`                                                                                                                    | the views the application actually has: Delivery logs (`notificationLogs`, the UI Library `notification-logs-ui` page); Notification templates (`notificationTemplates`) when the application provides the catalogue |
| Plugins               | the Foundation plugin's `plugins` page, in `system`                                                                                                                                            | one page                                                                                                                                                                                                             |

The templates' `includeNotificationTemplateRoutes` (`client/pages/settings/notification-routes.ts`) adds the Notification templates view (`/settings/notifications/templates`, `page:notification.templates`) to an existing `notificationManagement` group exactly once, or creates the module in `messages` when notification business is in use. Register Delivery logs and any later notification view in the same group rather than as another module, adding its title key to the application's locales:

```ts
defineSystemSettingsRoutes([
  {
    parent: SYSTEM_SETTINGS_CATEGORIES.messages,
    name: 'notificationManagement',
    kind: 'module',
    navigation: {
      title: 'settings.notificationManagement',
      description: 'settings.notificationManagementDescription',
      icon: Bell,
    },
    breadcrumb: { title: 'settings.notificationManagement' },
    children: [
      {
        // The logs API separately requires notification/read.
        name: 'notificationLogs',
        path: '/notifications/logs',
        auth: 'required',
        authz: pageAccess('settings.notifications'),
        navigation: { title: 'settings.notificationLogs' },
        componentLoader: () => import('./pages/settings/notification-logs.js'),
      },
    ],
  },
]);
```

Install the block with `yes n | pnpm exec shadcn add @nocobase/notification-logs-ui`. While Delivery logs is the module's only view, the page renders `NotificationLogsPage` from `#extensions/nocobase-notification-logs-ui/index` in a `PageContainer`; the block brings its own heading. When a second view such as Notification templates joins the group, render each view inside `SettingsModulePage` (titled with the module) and render the block as `<NotificationLogsPage showHeading={false} />`, so the module has one heading above its tabs. A copy installed before the block had `showHeading` needs the block updated first, or its heading removed in the installed source.

## Checks

Cover the structure in the application's tests: the sidebar has one Settings entry apart from the business menu; personal settings open from the account menu, not from the sidebar; on every settings URL the sidebar shows the settings menu by category with the module selected and Back leading to the page the viewer came from; on a desktop `/settings` opens the first page the viewer may open, and on a phone it lists only those pages, with the search and Back; an empty category is hidden; a restricted viewer sees only the menu entries and tabs their grants open; and the `authz` of moved pages is unchanged, with redirects for any changed URL. `tests/client/settings-navigation.test.ts`, `tests/client/personal-settings-navigation.test.ts`, `tests/client/settings-home.test.tsx` and `tests/client/layout-i18n.test.tsx` in the templates are the starting point.
