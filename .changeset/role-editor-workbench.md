---
'@nocobase/app-plugin-authorization': minor
'@nocobase/app-plugin-api-keys': patch
'@nocobase/app-client': patch
'@nocobase/app-template-default': patch
'@nocobase/app-skills': patch
---

Rebuild the role editor around page access and action access. A role now has a Permissions draft and a Members section that applies at once; its permissions are split into Page access, Business operations and System settings, followed by extension tabs, each with counts, unsaved markers, filters, search and an optional view of permission IDs. Business operations and System settings are listed from what the server registers instead of an application selection: View is turned on with a page and turned off with what needs it, both with Undo; settings actions warn when their page is closed unless they work without it; capabilities without a settings page are listed last; data rules in effect are shown under each table; and grants that name removed actions can be cleaned up. Role administration becomes the `authorization.roles` resource opened by `pageAccess('settings.roles')`, is for people only and refuses API keys, and existing role grants are migrated. Extension tabs can declare an icon and owned surfaces, receive lapsed grants and report their counts, and reuse the editor's table. Members are listed without loading every role, removals are confirmed, role operations confirm themselves, the role list keeps its search, loading, retry and empty states on phones, and the role dialog marks required fields and shows a taken key beside it. The application selection, `navigation.relatedSettings` and the template's leftover role editor copy are deprecated or removed.
