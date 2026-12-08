---
'@nocobase/app-skills': patch
'@nocobase/app-template-default': patch
---

Frontend work in the app development Skill now starts from a short UI baseline: the components every page must use, seven rules to check and the commands to run before delivering, with the Skill's frontend section, its reference table and the components and styling rules of a new application's `AGENTS.md` pointing to it first. A new UI reference example shows every standard page pattern on one project model, one page each: a list, a detail page, a detail drawer, a create and edit dialog, a settings page and a standalone page. Its index maps each template component to when to use it and where it appears, and the baseline points to that index. The executable list and edit example adds the status in a new migration, so an application that already applied the example gains the column, and shows the status as a `StatusBadge` in the list, on phone cards and on the detail page, filters by it with Clear filters, edits it in its dialog, and puts search, filters and sort on one toolbar row on phones. The status badge examples in the frontend references use `StatusBadge` with a tone instead of a solid `Badge`.
