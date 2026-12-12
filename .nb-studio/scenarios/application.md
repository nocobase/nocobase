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
    "key": "application.back-over-draft",
    "title": "用户用浏览器后退关闭临时面板并保留未保存的表单",
    "expected": "在支持后退关闭的临时面板中连续后退，每次只关闭最上面的一层，原页面和表单内容保持不变，所有层关闭后再后退才出现离开确认。"
  },
  {
    "key": "application.forward-with-panel",
    "title": "用户在打开临时面板时前进到下一页",
    "expected": "没有未保存修改时，浏览器前进会显示历史中的下一页，支持后退关闭的临时面板不会拦截前进。"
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
    "expected": "Typing part of a setting's or a category's name leaves only the matching entries, with their categories held open even when a heading is clicked; a search with no match says no settings match, and clearing it restores the categories the user had folded."
  },
  {
    "key": "application.settings-groups",
    "title": "An administrator folds the settings menu's categories to see them all",
    "expected": "Every category starts expanded with its entry count, and clicking a category's heading folds or unfolds it; folded categories stay folded while the user opens other settings pages, and opening a page from a folded category expands it."
  },
  {
    "key": "application.white-label",
    "title": "An operator brands the application with its own logo, title and icon",
    "expected": "After app.title, app.logo and app.favicon are configured, the expanded sidebar, the collapsed sidebar, the sign-in page and the browser tab show the configured title, logo, square mark and icon from the first paint, a link to the application shared elsewhere previews the square mark, the NocoBase background geometry and the sign-in page's NocoBase panel are gone, and a logo that fails to load gives way to the title."
  },
  {
    "key": "application.sidebar-footer",
    "title": "An operator chooses the sidebar footer",
    "expected": "layout.sidebarFooter shows the full NocoBase footer, a one-line footer, the operator's own title and subtitle without a NocoBase link, or no footer; on settings pages the full footer becomes one line."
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
  }
]
```
