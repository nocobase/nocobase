---
'@nocobase/authorization': minor
'@nocobase/app-skills': patch
'@nocobase/app-plugin-approvals': minor
'@nocobase/app-plugin-authorization': patch
---

Approval permissions are set in one place: the role editor lists them under System settings → Approvals only, and the review before saving counts each added permission and each high-risk one once. Turning on an approval flow permission, such as Manage approval flows, also opens the approval management page for the role.

A settings resource can ask for the same with `usedOn: [{ page, autoOpen: true }]`; without it the role editor still only offers to open the page.

Approval management (`/settings/approvals`) now has its own page grant, `page:settings.approvals/access`. The migration `202612230001_approval_settings_page_access` gives it to every role that could open the page before; API keys and agents are unchanged. The `approvalFlows.*` resources moved to the `settings` surface, so an agent that follows its person's business permissions no longer takes them: give such an agent the approval permissions it needs by name. A person who holds the page grant alone sees which permission is missing. An agent given `approvalFlows.documents/manage` and `approvalFlows.documents/view` can look people up through `GET /api/approvalFlows/people`. `@nocobase/app-plugin-approvals/server/route-kit` exports `communityRouteMetadata`, `OPERATION_ACTIONS` and `OPERATION_ALTERNATIVES` for extensions that change only some operations.
