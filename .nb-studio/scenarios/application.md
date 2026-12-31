---
function: Application shell and plugin inventory
---

```json
[
  {
    "key": "application.home",
    "title": "A signed-in user opens the application home",
    "expected": "The user sees the home content and navigation for their permitted pages.",
    "permission": true
  },
  {
    "key": "application.settings",
    "title": "An administrator opens application settings",
    "expected": "The settings index opens a permitted settings module from its navigation.",
    "permission": true
  },
  {
    "key": "application.default-settings-menu",
    "title": "An administrator of a new Default application opens Schedules from Workflows & automation",
    "expected": "In a newly created Default application, System settings › Workflows & automation lists only Schedules, which opens the Schedules page at /settings/automation/schedules; no Workflow management entry or empty Definitions and Executions pages appear, and opening /settings/workflows/definitions leads to the home page."
  },
  {
    "key": "application.plugin-list",
    "title": "An administrator reviews the application's plugins",
    "expected": "The plugin list identifies registered plugins and distinguishes built-in plugins.",
    "permission": true
  },
  {
    "key": "application.navigation",
    "title": "A user returns to a bookmarked application page",
    "expected": "The saved page URL reopens the matching view inside the application's base path.",
    "permission": true
  },
  {
    "key": "application.overlay-entry-draft",
    "title": "用户在有未保存修改的页面上打开并用返回关闭临时面板",
    "expected": "页面表单有未保存修改时，打开会写入浏览器历史的临时面板，再用浏览器返回或面板自己的关闭按钮关闭它，都不会出现离开确认，表单内容保持不变；面板关闭后再返回离开页面时，离开确认照常出现。"
  },
  {
    "key": "application.same-url-record-draft",
    "title": "用户在同一地址下切换到另一条记录时保留未保存草稿",
    "expected": "页面表单有未保存修改时，在同一地址下通过前进、返回或页面内操作切换到另一条记录，会出现离开确认；选择留下后仍显示原记录，草稿内容不变。"
  },
  {
    "key": "application.settings-entry-placement",
    "title": "An operator moves the System settings entry to the header or hides it",
    "expected": "With systemSettings.entry set to header, the settings button sits left of the account menu on every page, is highlighted on settings pages and from any of them leads back to the page the user left, and on a 390px phone moves into More without wrapping the header, More closing once the user picks it; with none, no entry is shown and /settings still opens. A member who may open no settings page never sees the button.",
    "permission": true
  },
  {
    "key": "application.settings-disabled",
    "title": "An operator turns System settings off",
    "expected": "With systemSettings.enabled set to false, no settings entry is shown anywhere and opening /settings or a settings page leads to the home page."
  },
  {
    "key": "application.settings-search",
    "title": "An administrator finds a setting by name in the settings menu",
    "expected": "The search box stays in view above the menu while a long menu scrolls; typing part of a setting's or a category's name leaves only the matching entries, with their categories held open even when a heading is clicked; a search with no match says no settings match, and clearing it, with its clear button or Escape, restores the categories the user had folded."
  },
  {
    "key": "application.settings-groups",
    "title": "An administrator opens and folds submenus in the settings menu",
    "expected": "Regular settings categories flatten directly into top-level entries, while submenu-marked suites such as AI render as default-collapsed submenu rows with an arrow at the right end; clicking a submenu toggles it, fold state persists while visiting other settings pages, and opening a page inside a folded submenu expands it automatically."
  },
  {
    "key": "application.white-label",
    "title": "An operator brands the application with its own logo, title and icon",
    "expected": "After app.title, app.logo and app.favicon are configured, the expanded sidebar, the collapsed sidebar, the sign-in page and the browser tab show the configured title, logo, square mark and icon from the first paint, a link to the application shared elsewhere previews the square mark, the sign-in page's NocoBase panel is gone while the background watermark follows app.watermark alone, and a logo that fails to load gives way to the title."
  },
  {
    "key": "application.settings-menu-style",
    "title": "An application composes its settings menus with primitives and tolerates legacy settingsMenuStyle",
    "expected": "Exporting systemSettingsMenu or personalSettingsMenu in client/config/settings-menu.ts composes item, submenu, group, divider, and remaining freely across the System settings menu, personal settings menu, and personal settings dialog with unified .app-navigation row spacing; in the icon-only sidebar, items show tooltips, submenus open their children in a popover, and group or divider boundaries draw separators; legacy layout.settingsMenuStyle values in config.yml are silently ignored without error."
  },
  {
    "key": "application.sidebar-variant",
    "title": "An operator chooses the sidebar's container",
    "expected": "With layout.sidebarVariant set to sidebar, floating or inset, the sidebar sits against the edge, floats as a rounded card, or blends into the background with the header and page as a raised rounded card beside it, expanded and collapsed, with a single scroll bar; on a 390px phone the navigation still opens as a drawer."
  },
  {
    "key": "application.sidebar-footer",
    "title": "An operator chooses the sidebar footer",
    "expected": "layout.sidebarFooter shows two compact lines with the NocoBase brand, CE/Pro/EE edition badge and template version by default, a one-line footer in compact mode, the operator's own title and subtitle without a NocoBase link, or no footer, staying consistent between application and settings pages."
  },
  {
    "key": "application.full-height-page",
    "title": "A user works on a full-height page under a banner",
    "expected": "A page that fills the content area, such as Agent conversations, ends at the bottom of the window with a single scroll area, also when a banner sits above the header and with either density preset."
  },
  {
    "key": "plugins.view-access",
    "title": "Only a role with Plugins · View sees which plugins the application uses",
    "expected": "An identity holding Plugins · View opens System settings › System › Plugins and its older URLs lead there. A member without it does not see the entry, the page and its older URLs show \"Access denied\", and the plugin list API answers 403.",
    "permission": true
  },
  {
    "key": "examples-ui.content-width",
    "title": "A user reads ordinary pages and a covering child page on a wide screen",
    "expected": "With the default theme, on a screen wider than 1440px plus the sidebar, the content of each ordinary page, including plugin pages and their covering child pages, is at most 1440px wide and centered beside the sidebar; on a phone it uses the full width."
  },
  {
    "key": "examples-ui.full-width-page",
    "title": "A user works on a full-width page and its child page on a wide screen",
    "expected": "On a screen wider than 1440px plus the sidebar, a page declared full width and the covering child page it opens both span the whole content column beside the sidebar."
  },
  {
    "key": "application.enter-without-websocket",
    "title": "A signed-in user opens the application while WebSocket connections are blocked",
    "expected": "With /ws unreachable, the user goes straight to the home page and permitted pages load their data without a long wait or a full-screen connection error; after a few seconds a warning notice below the top bar says the network connection is unstable and pages can't update automatically, and the page stays usable."
  },
  {
    "key": "application.network-notice-retry",
    "title": "A user retries after the connection drops and sees the notice clear when it recovers",
    "expected": "When the connection stays down for a few seconds a notice with Retry now appears without blocking the page; once the server is reachable again, after Retry now or on its own, the notice disappears and the page shows current data and permissions."
  },
  {
    "key": "application.offline-notice",
    "title": "A user whose device goes offline is told to check the network",
    "expected": "A few seconds after the device goes offline, a notice says the user is offline and should check the network connection, with no retry button; it disappears as soon as the device is back online."
  },
  {
    "key": "application.permission-revoked-while-disconnected",
    "title": "A member keeps a page open while an administrator revokes access during a connection outage",
    "expected": "While the member's WebSocket connection is down, an administrator removes the member's access to the open page; once the connection recovers, the same page shows \"Access denied\" without a manual reload, while an administrator keeps seeing the page.",
    "permission": true
  },
  {
    "key": "application.network-notice-phone",
    "title": "A phone user uses the navigation and reaches the last item of a long page while the network notice shows",
    "expected": "On a 390px-wide phone with the connection notice showing as a one-line warning strip below the top bar, the top bar's buttons still respond, and on a long page such as System settings › System › Plugins the last item and its button are fully visible at the end of the scroll and respond to a tap; Retry now still works."
  },
  {
    "key": "application.network-notice-expand",
    "title": "A phone user reads the full network notice and folds it again",
    "expected": "On a 390px-wide phone the network notice shows on one line ending in an ellipsis with Retry now beside it; tapping the expand toggle or the message shows the whole message, and tapping again folds it back to one line. On a 1440px-wide desktop the full message shows on one line with no expand toggle."
  },
  {
    "key": "application.optional-pages-hidden",
    "title": "An administrator of a new Default application finds Agent conversations and Inbox out of the sidebar while Mail appears by default",
    "expected": "With no appMenu configured, the main sidebar lists the application's own pages and Mail (when permitted), but not Agent conversations or Inbox; opening /chat or /inbox directly still shows that page, and the header's existing entries such as the notification bell and Agent button still lead there.",
    "permission": true
  },
  {
    "key": "application.app-menu-composition",
    "title": "An application composes its main sidebar with menu primitives",
    "expected": "With appMenu set in client/config/app-menu.ts, the sidebar shows the configured items, submenus, titled groups and dividers in order, hides the entries named by hide, adds the remaining default pages where remaining() sits, lists an optional page such as Mail only when an item names it, and shows a child page pulled out of its parent once, outside the parent; custom titles follow the interface language and custom icons, given by name or as a component, replace the route's own, with badges such as Mail's unread count kept."
  },
  {
    "key": "application.app-menu-viewports",
    "title": "A user uses the composed main sidebar expanded, collapsed to icons and on a phone",
    "expected": "On a 1440px desktop the expanded sidebar shows the composed titles, icons and badges, with the counts and expand arrows of every menu level lined up at the right edge and short third-level names shown in full; collapsed to icons, each entry keeps its custom icon with its title in a tooltip and a submenu opens its children in a popover; on a 390px phone the same menu opens as a drawer that closes once a page is picked, and submenus the user folded stay folded after reopening the drawer or reloading the page. An entry whose count needs the user to act before something works again, such as Mail settings with an account to reconnect, shows its count in red when expanded and a red dot when collapsed to icons, while other entries keep their usual badge colors."
  },
  {
    "key": "application.app-menu-promoted-settings",
    "title": "A user opens a System settings page placed in the main sidebar",
    "expected": "When appMenu names a System settings page, such as Schedules, with its own title and icon, clicking it opens the page inside the main sidebar with that entry highlighted, also after a reload; the breadcrumb has no System settings level, and opening /settings goes to the first settings page not placed in the main sidebar, inside the settings sidebar."
  },
  {
    "key": "application.optional-pages-all-menus",
    "title": "An application shows an optional page only where a menu names it",
    "expected": "A page declared as optional stays out of the main sidebar, the System settings menu and the personal settings menu, even where remaining() fills in the other pages, and appears in each of them as soon as that menu names it with item."
  },
  {
    "key": "application.header-menu-default",
    "title": "A user sees the unchanged header and account menu without a header menu configuration",
    "expected": "With headerActionsMenu and userMenu left undefined, the header shows the registered buttons in their usual order with System settings last when systemSettings.entry is header and absent when it is sidebar, and the account menu shows the name and email, Personal settings, the plugin entries, Language, Theme, a divider and Sign out, as before."
  },
  {
    "key": "application.header-actions-composition",
    "title": "An application arranges the header buttons with headerActionsMenu",
    "expected": "With headerActionsMenu set in client/config/header-menu.ts, the header shows the named buttons in the configured order, a vertical line where a divider sits between two shown buttons and none at either end or twice in a row, leaves out buttons named by hideItems, adds the other default buttons where remaining() sits, shows an optional button or System settings only when named, keeps a button given placement beforeAccount next to the account menu, and keeps the account menu last."
  },
  {
    "key": "application.header-actions-phone",
    "title": "A phone user opens the composed header buttons folded into More",
    "expected": "On a 390px phone the composed header keeps one line with a gap between the page path and the buttons, the inbox and More buttons show as icons close together without a border until opened, with their count on the icon, fully visible and clear of the next icon even at 99+ and while More is open, the extra buttons move into More with only their badge counts added on the More button, which turns red while one of them shows a red count and goes back to the color of the remaining counts once that count reaches zero, the More popover shows only the buttons without any vertical lines, and no line is left dangling beside More or the account menu."
  },
  {
    "key": "application.user-menu-composition",
    "title": "An application arranges the account menu with userMenu",
    "expected": "With userMenu set in client/config/header-menu.ts, the account menu shows the configured entries in order below the name and email, titled groups whose label follows the interface language, dividers only between shown entries, leaves out entries named by hideItems, adds the other entries where remaining() sits and shows an optional entry only when named; a group or divider left empty because its entries show nothing for this user, such as Language with one language, does not appear."
  },
  {
    "key": "application.user-menu-registered-items",
    "title": "An application adds and replaces account menu entries in client/user-menu.ts",
    "expected": "An entry registered in client/user-menu.ts appears in the account menu where userMenu places it and opens its dialog, which stays open after the menu closes; an override hides or replaces a plugin's entry by name; an entry linked to an excluded page does not show."
  },
  {
    "key": "application.header-menu-page-access",
    "title": "Users with and without access to a page see its header button and account menu entry accordingly",
    "expected": "For a header button and an account menu entry linked to the same page, a user allowed to open that page sees both and reaches the page from each, while a user without access sees neither, and the dividers around them close up so no line is left at either end or twice in a row.",
    "permission": true
  },
  {
    "key": "application.route-sidebar-enter",
    "title": "A user enters a module that has its own sidebar",
    "expected": "Opening a page of a route that declares sidebar replaces the main menu with that module's menu: the sidebar header shows a back arrow with the module's title instead of the full logo, followed by the module's full-width primary action, when it has one the user may use, and its footer shortcuts, with no empty row or extra line without a primary action; the page header, breadcrumb and account menu stay, the main menu shows the module as one entry without its pages, and the same menu opens from the navigation sheet on a phone.",
    "permission": true
  },
  {
    "key": "application.route-sidebar-back",
    "title": "A user leaves a module sidebar with Back",
    "expected": "Back leaves one sidebar at a time, however many pages the user opened in it: from System settings opened from the module it returns to the module page the user left, and from the module to the last main-menu page, with its query. After going from System settings to the module through a link instead, Back in the module still leads to that main-menu page, not to System settings. Reloading the page keeps where Back leads; on a module page opened directly from the address bar, Back leads to the home page."
  },
  {
    "key": "application.sidebar-header-home",
    "title": "A user goes to the home page from a module, System settings or personal settings sidebar on a desktop",
    "expected": "Clicking the small application logo at the right of the expanded sidebar header opens the home page with the main menu, whichever page the user came from; with the sidebar folded to icons and in the phone's navigation sheet the small logo is not shown."
  },
  {
    "key": "application.sidebar-header-unsaved",
    "title": "A user with unsaved changes leaves through the sidebar header",
    "expected": "Clicking the back arrow or the small application logo asks for confirmation first; staying keeps the page and the changes as typed, and confirming opens the page the control leads to."
  },
  {
    "key": "application.sidebar-scroll-divider",
    "title": "A user scrolls a long menu in a module, System settings or personal settings sidebar",
    "expected": "While the menu is at its top, no line separates it from the primary action, search box or user identity above it; scrolling down shows a line under that area, which stays in place, and scrolling back to the top hides the line again. When nothing is shown above the menu, such as in a module without a primary action or with the settings sidebar folded to icons, there is no empty space or line of that area under the sidebar header, whether the menu is scrolled or not."
  },
  {
    "key": "application.route-sidebar-permissions",
    "title": "A user without the administration page opens a module sidebar",
    "expected": "The module's menu, primary action and footer shortcuts list only pages the user may open; an administrator sees the administration shortcut, and while permissions load no shortcut appears.",
    "permission": true
  },
  {
    "key": "application.route-sidebar-menu",
    "title": "A developer arranges or turns off a module sidebar in sidebarMenus",
    "expected": "Entries reordered, renamed or hidden in sidebarMenus appear that way in the module's sidebar; with false for the module, its pages stay in the main sidebar and no Back appears."
  },
  {
    "key": "application.route-sidebar-detail",
    "title": "A user opens a record detail from a module list",
    "expected": "On the detail page the module's sidebar keeps the list the user came from highlighted, and the highlight follows the URL again after leaving the detail."
  },
  {
    "key": "application.route-sidebar-content",
    "title": "A user browses a module whose sidebar is drawn from its data",
    "expected": "Entering a module that declares sidebar content shows its folders, labels or other entries from the module's data in the sidebar, below Back and the primary action and above the footer shortcuts, and moving between the module's pages keeps the sidebar in place without reloading it."
  },
  {
    "key": "application.route-sidebar-content-collapse",
    "title": "A user collapses a data-driven module sidebar",
    "expected": "Collapsing the desktop sidebar turns the module's entries into icons with their names as tooltips, and expanding it shows the full entries again."
  },
  {
    "key": "application.route-sidebar-content-phone",
    "title": "A user picks an entry of a data-driven module sidebar on a phone",
    "expected": "On a phone, the navigation sheet shows the module's entries; picking one closes the sheet and shows the chosen page."
  },
  {
    "key": "application.route-sidebar-content-off",
    "title": "A user opens a module whose data-driven sidebar the application turned off",
    "expected": "When sidebarMenus turns the module's sidebar off, the main menu stays, without Back or the module's shortcuts, and the module shows its own navigation on the page instead."
  },
  {
    "key": "application.route-sidebar-content-retry",
    "title": "A user recovers when a data-driven module sidebar fails to load",
    "expected": "When the module's sidebar content cannot load, the sidebar says it is unable to load this navigation and offers Retry while Back, the primary action and the footer shortcuts keep working; Retry, or leaving the module and coming back, shows the entries once loading succeeds."
  }
]
```
