---
'@nocobase/app-client': minor
'@nocobase/app-plugin-users': minor
'@nocobase/app-plugin-agents': patch
'@nocobase/app-template-default': minor
'@nocobase/app-skills': patch
---

Show a list with no records, no matching records or a failed first load as one centered message on the page instead of an empty table with a zero count. Clear filters and Retry sit under the message, and a failed load no longer offers actions that need the list. System settings › Users and › Runtimes use it.

`@nocobase/app-client` exports `ListEmpty`, `ListNoResults` and `ListError`, with `page` and `inline` densities and default text in every built-in language. `DataTable` and `ListFeedback` render them and take `placeholder` for a page's own icon, title, description and density.

An application generated from the template now scans the installed `@nocobase/app-client` for Tailwind classes, which it silently skipped before. An existing application merges the new `tailwind.config.mjs` to get these messages styled; see the upgrade Skill's list feedback checklist.
