---
name: nocobase-app-plugin-auth-passkey
description: >-
  Turn on passkey (WebAuthn, Touch ID, Face ID, Windows Hello, security key) sign-in in a NocoBase 3 application with
  the preinstalled @nocobase/app-plugin-auth-passkey: register the plugin, confirm its migration, set the domain
  passkeys belong to, and find out why a browser refuses them (通行密钥登录). Not for two-factor codes, which the
  authentication Skill covers.
metadata:
  short-description: Passkey sign-in
  domain-owner: '@nocobase/app-plugin-auth-passkey'
---

# Passkey sign-in

The plugin brings everything: the authenticator type, the `passkey` table, the settings, the sign-in button and the section on Account and security. Write no `passkey()` call, migration or page in the application. Its README (`node_modules/@nocobase/app-plugin-auth-passkey/README.md`) describes every setting and error.

## Turn it on

1. Run `pnpm nocobase plugin register auth-passkey`. It registers the plugin in `server/plugins.ts` and `client/plugins.ts`; do not edit them by hand.
2. Restart the application, or run `pnpm nocobase db apply` where migrations run separately. Confirm that the migration `202612290002_create_passkey` has run.
3. Settle the domain before anybody adds a passkey: **changing it later makes every existing passkey unusable.** It follows from `app.publicOrigin`, or from the address of the request without it. Set `rpID` to the parent domain only when the application may move between subdomains.
4. Add the authenticator on System settings › Authentication with `+` › Passkey; nothing has to be filled in. The page and the settings API only take `rpName`. `rpID` and `origin` are for the deployment alone, in `config.yml`; validate with `pnpm nocobase config check`:

   ```yaml
   auth:
     authenticators:
       passkey:
         type: passkey
         enabled: true
         rpName: Contoso # the application's name when left out
         rpID: contoso.com # the domain of the sign-in address when left out
         origin: https://app.contoso.com # app.publicOrigin when left out
   ```

5. Verify in a browser: add a passkey on `/me/security`, sign out, and sign in with "Sign in with a passkey". The sign-in page shows the button only when it uses `useAuthenticatorSignInButtons()`, and an account and security page of the project's own shows the section only with `<AuthenticatorSecurityPanels />`; see the authentication Skill.

## When it does not work

- **HTTPS**: browsers offer passkeys only over HTTPS, or HTTP on `localhost`, and never on an IP address.
- **`app.publicOrigin`**: it, or `origin` when set, has to equal the address in the browser, scheme and port included. A proxy that changes the address is the usual cause of a verification error.
- **`rpID`**: a bare domain without a scheme or port, equal to the domain of the sign-in address or a parent of it.
- **Browser**: a current Chrome, Edge, Safari or Firefox. A browser inside another application often has none.
- **Recent sign-in**: adding a passkey asks a person who signed in a while ago to sign in again.

A passkey is never the last way to sign in, so keep another method on. An API key cannot reach the passkey endpoints.

## Remove it

Delete the authenticator first, then run `pnpm nocobase plugin unregister auth-passkey`. The `passkey` table stays.
