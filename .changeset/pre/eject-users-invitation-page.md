---
'@nocobase/app-plugin-users': minor
'@nocobase/app-skills': patch
---

Make the invitation page (`invite`) ejectable: its state and form are exported from `@nocobase/app-plugin-users/client` as `useInvitationPage`, `InvitationAcceptForm`, `InvitationLanguageSelect`, `InvitationLoginLink` and `InvitationProblem`. The plugin development Skill now says how a route that is public on purpose fits the ejectable route rules.
