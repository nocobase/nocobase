---
function: Plugins settings page
---

```json
[
  {
    "key": "plugins-page.browse",
    "title": "An administrator reviews which plugins the application uses",
    "expected": "System settings › Plugins lists enabled and not-enabled plugins with their versions and states, plugins needing attention first with the reason in plain words; a preinstalled development dependency shows as \"Not enabled · Preinstalled\" and a commercial plugin shows the edition it needs; in a newly created Default application, Verification is not listed because it is not preinstalled. Page access controls the menu. Reading the list requires the separate Plugins read permission, which also works for a scoped API key.",
    "permission": true
  },
  {
    "key": "plugins-page.filter",
    "title": "An administrator narrows the list to the plugins needing attention",
    "expected": "The chosen filter and search stay in the address after a reload; when nothing matches, the list says so and offers Clear filters, which shows every plugin again."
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
    "expected": "Refresh reloads the list; if the reload fails, the previously loaded plugins stay visible with a notice that the refresh failed."
  },
  {
    "key": "plugins-page.phone",
    "title": "An administrator reviews plugins and copies a command on a phone",
    "expected": "At 390px each plugin stacks its title, state, version and action without overflow, and the command dialog scrolls so every command and its copy button can be reached."
  },
  {
    "key": "plugins-page.legacy-redirect",
    "title": "An administrator opens an old Foundation or Capabilities bookmark",
    "expected": "Opening /settings/foundation, /settings/capabilities or a /settings/capabilities/<entry> address lands on System settings › Plugins with the plugin list shown."
  }
]
```
