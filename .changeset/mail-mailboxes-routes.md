---
'@nocobase/app-plugin-mail': patch
'@nocobase/app-template-default': patch
---

Move the Mail workspace's pages to `/mailboxes`, `/mailboxes/team` and `/mailboxes/accounts`, matching the Mailboxes title. The former `/mail`, `/mail/team` and `/mail/accounts` stay as hidden routes (`legacyMail`, `legacyMailTeam`, `legacyMailAccounts`) that replace themselves with the new page, keeping the query and hash, so bookmarks and OAuth return addresses configured as `/mail/accounts` keep working, and `/me/mail` now goes straight to `/mailboxes/accounts`. `mail.oauthReturnUrl` defaults to `/mailboxes/accounts`, and `@nocobase/app-plugin-mail/client` exports `MAIL_PAGE_PATH`, `MAIL_TEAM_PAGE_PATH` and `MAIL_ACCOUNTS_PAGE_PATH`. Route names, the `/api/mail` and `/api/me/mail` APIs, the OAuth callback `/mail/oauth/callback`, Provider webhooks under `/mail/webhooks` and `/settings/mail` are unchanged; with `workspaceRoutes: false` the former addresses are left out along with the workspace, so an application can still claim them.
