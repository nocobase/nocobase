---
'@nocobase/app-template-default': patch
'@nocobase/app-plugin-agents': patch
'@nocobase/app-skills': patch
---

Size dialog footer actions the same when they are grouped in a layout element

The shared footer rule matched only direct children, so buttons grouped in a `div` beside a hint kept the ordinary button height. Actions of the default and large sizes inside such a group now get the footer height too, while small and icon buttons keep theirs, and a long hint wraps before the action labels do. The model price dialog and the steps for adding a runner now use the standard footer. An existing application owns its copy of `client/styles.css` and receives the rule when it upgrades its template.
