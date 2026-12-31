---
function: Plugins settings page
---

```json
[
  {
    "key": "plugins-page.browse",
    "title": "An administrator reviews which plugins the application uses",
    "expected": "System settings › Plugins shows one list without group headings, enabled plugins before not-enabled ones, with their versions and states; within each, plugins needing attention come first with the reason in plain words; a preinstalled development dependency shows as \"Not enabled · Preinstalled\" and a commercial plugin shows the edition it needs; in a newly created Default application, Verification and Organization are not listed because neither is preinstalled. Page access controls the menu. Reading the list requires the separate Plugins read permission, which also works for a scoped API key.",
    "permission": true
  },
  {
    "key": "plugins-page.filter",
    "title": "An administrator narrows the list to the plugins needing attention",
    "expected": "The search comes first, then All, Enabled and Not enabled as gray segments with their counts. The chosen filter and search stay in the address after a reload; while either is active a Reset button ends the bar and returns to All with an empty search; when nothing matches, the list says so and offers Clear filters, which shows every plugin again."
  },
  {
    "key": "plugins-page.source",
    "title": "An administrator finds the plugins the project maintains itself",
    "expected": "A plugin whose source is in the application shows a neutral Custom badge even when its package name starts with @nocobase/, and one from another scope shows Third-party; official plugins have no badge. The Source filter narrows the list to one source together with the state filter and the search, stays in the address after a reload, and Reset returns to All sources; on a phone it is in the filter sheet. A deployment shows the same badges as the source project. When every plugin is official, or the deployment was built before the build recorded sources, there is no Source filter and no badge says the source is unknown."
  },
  {
    "key": "plugins-page.enable-command",
    "title": "An administrator copies the command that enables a plugin",
    "expected": "How to enable shows one register command that names the plugins it requires first and leaves its optional plugins out, listing them separately; Copy puts exactly that one line on the clipboard and shows Copied."
  },
  {
    "key": "plugins-page.update-command",
    "title": "An administrator copies the command that updates an enabled plugin",
    "expected": "Commands shows Repair (when it needs attention), Update and a separate Disable area, each command in its own block; copying the update command puts only that line on the clipboard, never the unregister command."
  },
  {
    "key": "plugins-page.disable-blocked",
    "title": "An administrator tries to disable a plugin other plugins or the application's code still need",
    "expected": "The Disable area gives no command and explains why: the enabled plugins that require it, in the order to disable them, or, in a source checkout, the application files that would still import it, exactly when plugin unregister would refuse; a deployment shows the disable command."
  },
  {
    "key": "plugins-page.refresh",
    "title": "An administrator refreshes the list after changing the application",
    "expected": "Refresh, the last icon button in the page header with a \"Refresh\" tooltip on hover and keyboard focus, reloads the list; its icon spins and further presses do nothing until the reload ends. If the reload fails, the previously loaded plugins stay visible with a notice that the refresh failed, and Refresh can be pressed again."
  },
  {
    "key": "plugins-page.deprecated-entry",
    "title": "An administrator checks a plugin whose command entry is deprecated",
    "expected": "In a newly created Default application, and in an older application whose CLI plugins file still lists Scheduled jobs, Scheduled jobs shows as enabled with no \"partly enabled\" notice; the register command it shows for repair or re-enabling does not add Scheduled jobs back to the CLI plugins file."
  },
  {
    "key": "plugins-page.phone",
    "title": "An administrator reviews plugins and copies a command on a phone",
    "expected": "At 390px each plugin stacks its title, state, version and action without overflow, and the command dialog scrolls so every command and its copy button can be reached."
  },
  {
    "key": "plugins-page.load-failed",
    "title": "An administrator opens Plugins while the list cannot be loaded",
    "expected": "The page says the plugins could not be loaded and offers Retry, without filters showing zero. After Retry succeeds the plugins appear."
  }
]
```
