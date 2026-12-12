---
'@nocobase/integrations': patch
'@nocobase/app-plugin-integrations': minor
'@nocobase/app-plugin-mail': minor
'@nocobase/app-template-default': patch
---

Add `@nocobase/integrations`, the contract a plugin registers integrations through: the server and client service tokens of System settings › Integrations and their types, which `@nocobase/app-plugin-integrations` binds and re-exports under its own paths. A plugin now declares `@nocobase/integrations` as a peer instead of the Integrations plugin and registers when the token is bound, so a plugin the Integrations plugin itself depends on can register too. Every settings form, action at the foot of a card, tab and added card receives the page's own pieces as `ui` (`SecretInput`, `RequiredMark`, `CopyField`, `SetupSteps`, `WebhookSection`, `ActionLink`, `PageCard`, `linkWithin`). Mail registers its services through the contract and no longer declares the Integrations plugin; an application that uses Mail lists `@nocobase/integrations` in its dependencies, as the Default template now does.
