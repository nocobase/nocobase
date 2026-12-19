---
'@nocobase/app-template-default': patch
'@nocobase/app-plugin-agents': patch
'@nocobase/app-skills': patch
---

Keep the header and page title bars on screen when a phone's software keyboard opens: the shell follows the dynamic viewport on Android and fits the visible area on iOS Safari, and the Agent panel no longer loses its top to the browser's scroll offset or keeps an empty strip above the keyboard.
