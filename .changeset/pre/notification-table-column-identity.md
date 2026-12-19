---
'@nocobase/app-plugin-notification': patch
---

Keep notification channel and delivery log table columns stable across re-renders so rows and open row menus are not unmounted when the settings page refreshes or updates loading state.
