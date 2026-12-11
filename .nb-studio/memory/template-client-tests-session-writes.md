---
name: Template client tests cannot write the cookie session
description: In the Default template's jsdom client tests, the in-process server fails to persist the cookie session, so PUT /api/i18n/locale errors; cover a real language switch elsewhere.
type: feedback
modified: 2026-12-11
---

`renderAuthenticatedClient` in `packages/templates/app-template-default/tests/helpers/authenticated-client.tsx` routes requests to the real in-process server, but under the jsdom environment the session library's cookie encryption throws `plaintext must be an instance of Uint8Array` (a cross-realm `Uint8Array`). Any route that writes the cookie session, such as `PUT /api/i18n/locale`, answers with an error there, while user preferences and other database writes work.

**Why:** Since a language switch waits for the server before changing the interface, a template test that switches the language through that helper always fails, which looks like a product regression.

**How to apply:** Test the switch itself with the stubbed `fetch` of `packages/templates/app-template-default/tests/client/language-switcher.test.tsx` or in the i18n and users plugins' tests, keep helper-based template tests to what does not touch the session, and check the full flow in a browser.
