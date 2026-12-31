---
'@nocobase/app-plugin-api-keys': patch
'@nocobase/app-plugin-foundation': patch
'@nocobase/app-plugin-mail': patch
'@nocobase/app-plugin-scheduler': patch
---

Make the filter bars of the settings lists alike: Review member keys, the Schedules and Runs tabs of Schedules and the Plugins list put the search first, then their filters as gray segments (Schedules and Plugins keep their counts), side by side from the left and wrapping on a narrow screen, and show a Reset button while any filter or search differs from its default. The Runs tab chooses its schedule in a searchable field and its time range in a standard select instead of the browser's native lists. The Mail accounts tab hides its status row while there is no status to choose.
