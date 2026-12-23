---
'@nocobase/app-plugin-approvals': minor
'@nocobase/app-plugin-authorization': patch
---

Approval permissions are set in one place: the role editor lists them under System settings → Approvals only, and the review before saving counts each added permission and each high-risk one once. Permission check counts a settings permission several pages list once.

A settings page that lists several resources and declares a default, such as Approvals with flows and items, no longer turns the default on when the role can already view one of them, and neither the role editor nor Permission check reports it as opening empty while any of them can be viewed.

Approval management (`/settings/approvals`) now has its own page grant, `page:settings.approvals/access`. The migration `202612230001_approval_settings_page_access` gives it to every role that could open the page before, and moves grants stored under the former `approvalFlows` resource type to the current one, so the role editor shows them and can turn them off; API keys and agents receive no page. Both sides of the package export `SETTINGS_APPROVALS_PAGE_ID` and `SETTINGS_APPROVALS_PAGE` for an application's seed. The `approvalFlows.*` resources moved to the `settings` surface, so an agent that follows its person's business permissions no longer takes them: give such an agent the approval permissions it needs by name. A person who holds the page grant alone sees which permission is missing. An agent given `approvalFlows.documents/manage` and `approvalFlows.documents/view` can look people up through `GET /api/approvalFlows/people`. `@nocobase/app-plugin-approvals/server/route-kit` exports `communityRouteMetadata`, `OPERATION_ACTIONS` and `OPERATION_ALTERNATIVES` for extensions that change only some operations.
