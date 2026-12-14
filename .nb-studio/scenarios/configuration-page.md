---
function: Application configuration settings page
---

```json
[
  {
    "key": "configuration-page.review",
    "title": "An administrator finds a setting and sees where its value comes from",
    "expected": "System settings › Application configuration lists the setting in its group with its value, its source (config.yml, an environment variable, an online change or the default) and, under Source and CLI, the value without the store and the equivalent CLI command; a stored value an environment variable overrides shows beside the value in use and the variable's name; secrets show only as dots."
  },
  {
    "key": "configuration-page.automatic-sign-in",
    "title": "An administrator turns off automatic sign-in after registration",
    "expected": "The switch starts on when automatic sign-in is enabled. Saving shows the change from On to Off under Waiting for restart and offers Reset to default. The public configuration still omits autoSignIn.",
    "permission": true
  },
  {
    "key": "configuration-page.change-live",
    "title": "An administrator changes the log level on the page",
    "expected": "After Check and save the dialog says the change takes effect immediately; once saved the store revision goes up, the setting shows Changed online with its default, and the application logs at the new level."
  },
  {
    "key": "configuration-page.reset",
    "title": "An administrator resets a changed setting to its default",
    "expected": "After Reset to default and saving, the setting shows its config.yml or built-in value again and no longer offers Reset to default."
  },
  {
    "key": "configuration-page.conflict",
    "title": "An administrator saves after someone else changed the configuration",
    "expected": "The save is refused with the newer revision and a Refresh button, and the unsaved changes stay on the page."
  },
  {
    "key": "configuration-page.stale-draft",
    "title": "An administrator's unsaved change no longer fits the setting after a refresh",
    "expected": "The row says why the change can no longer be saved and offers only Undo invalid change, never the typed value; Check and save and Save stay disabled until it is undone, and the remaining changes can then be saved."
  },
  {
    "key": "configuration-page.restart",
    "title": "An administrator restarts instances for settings that wait for a restart",
    "expected": "The banner, the Waiting for restart filter and the restart dialog list the same settings, waiting on this or another online instance, with this instance's running value beside the value after the restart; the restart dialog says when every instance restarts, asks for automatic, rolling or all instances, and without a restart orchestrator explains how to restart by hand."
  },
  {
    "key": "configuration-page.permissions",
    "permission": true,
    "title": "An operator reviews application configuration",
    "expected": "Page access and Read show the values with a view-only notice. Without page access the menu and direct page are unavailable. An API key with Read can retrieve configuration but cannot change it without Manage."
  },
  {
    "key": "configuration-page.no-store",
    "title": "An administrator opens the page while the configuration store is off",
    "expected": "The page shows store: none, explains how to turn the store on, offers no editor, and Instance sync explains that instance status needs a store."
  },
  {
    "key": "configuration-page.instance-sync",
    "title": "An operator checks whether every instance runs the latest configuration",
    "expected": "Instance sync lists each instance with its sync state, store revision, pending restarts and load errors, and warns when instances are not notified at once or run with different deployment settings."
  }
]
```
