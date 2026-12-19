---
'@nocobase/app-skills': patch
'@nocobase/app-template-default': patch
---

Make phone lists keep the `DataTable` table by default in the application development Skill: the UI reference list and queue pages and the plugin development reading-list example no longer pass `renderCard`, so on a phone the table scrolls sideways inside its own frame with search and filters on one row, header sort and row actions by tap. The UI baseline, rules, table and UI Library references and the component checker no longer present phone cards as the default; `renderCard` and the phone Sort menu stay documented as an optional capability for lists that explicitly need cards.
