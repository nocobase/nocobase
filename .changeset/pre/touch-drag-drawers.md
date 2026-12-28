---
'@nocobase/app-client': patch
'@nocobase/app-skills': patch
'@nocobase/app-template-default': patch
'@nocobase/app-plugin-agents': patch
'@nocobase/app-plugin-api-keys': patch
'@nocobase/app-plugin-approvals': patch
'@nocobase/app-plugin-authorization': patch
'@nocobase/app-plugin-department': patch
'@nocobase/app-plugin-foundation': patch
'@nocobase/app-plugin-knowledge': patch
'@nocobase/app-plugin-mail': patch
'@nocobase/app-plugin-notification': patch
'@nocobase/app-plugin-notification-example': patch
'@nocobase/app-plugin-realtime-example': patch
'@nocobase/app-plugin-repository-example': patch
'@nocobase/app-plugin-scheduler': patch
'@nocobase/app-plugin-table-views': patch
'@nocobase/app-plugin-users': patch
---

On a touch screen, side drawers and bottom panels now follow a finger toward their edge and close past half their size or on a quick flick. Unsaved input still asks to discard, a running save keeps the panel open, and a drag over a stacked picker closes only the picker. `@nocobase/app-client` exports this as `useSwipeDismiss` and `OverlayActionsContext`, and route dialogs docked to the bottom take `swipeSide='bottom'`. On a phone, choosing Discard after closing a route drawer now closes it.
