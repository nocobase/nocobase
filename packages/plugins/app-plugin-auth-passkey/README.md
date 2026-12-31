# @nocobase/app-plugin-auth-passkey

Sign in to a NocoBase application with a passkey: a fingerprint, face, screen lock or security key instead of a password. It is Better Auth's `@better-auth/passkey` as the authenticator type `passkey`, with its table, its settings, its button on the sign-in page and a section on Account and security where people add, rename and delete their passkeys.

[中文](README.zh-CN.md)

The application template preinstalls the plugin without registering it. Until it is registered, the application has no passkey table, endpoint or button.

## Turn it on

1. Register the plugin, in the application's directory:

   ```bash
   pnpm nocobase plugin register auth-passkey
   ```

2. Restart the application. The migration that creates the `passkey` table runs at startup in development; where the deployment runs migrations separately, run `pnpm nocobase db apply`.
3. Open System settings › Authentication, choose `+`, then Passkey, and add it. Nothing has to be filled in. The sign-in page now shows "Sign in with a passkey".
4. Everyone adds their own passkeys on Account and security (`/me/security`). Nobody can add one for another person.

## Settings

There is one passkey authenticator. System settings › Authentication has its switch and `rpName`, which apply without a restart. The domain and the sign-in address follow from `app.publicOrigin`, or from the address of the request while that is not set. Only the deployment can set them otherwise, with `rpID` and `origin`; neither the page nor the settings API changes them.

| Setting  | Meaning                                                                                                                                         | When empty                        |
| -------- | ----------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------- |
| `rpName` | The name the browser shows while a passkey is added                                                                                             | The application's name            |
| `rpID`   | The domain passkeys belong to, such as `example.com`, without a scheme or port. It is the sign-in address's own domain or a parent domain of it | The domain of the sign-in address |
| `origin` | The address people sign in at, such as `https://app.example.com`                                                                                | `app.publicOrigin`                |

**Settle the domain before people add passkeys.** A passkey works only for the domain it was made for: after `rpID`, or the address it follows from, changes to another domain, every passkey added before stops working, and people have to add new ones. Set `rpID` to the parent domain when the application may move between subdomains.

All three can be deployed, under `auth.authenticators` in `config.yml` or `server/config/auth.ts`:

```yaml
auth:
  authenticators:
    passkey:
      type: passkey
      enabled: true
      rpName: Contoso
      rpID: contoso.com
      origin: https://app.contoso.com
```

## What to know

- A passkey never counts as the last way to sign in. It is added only while signed in, so turning off the last other method is refused, and so is unlinking an account that is the person's only other way in.
- Adding a passkey needs a recent sign-in. After a while the page asks the person to sign in again.
- Signing in with a passkey does not ask for the code of two-factor authentication: the passkey is already something the person has, unlocked by something they are or know.
- An API key cannot list, add, change or use passkeys.
- Turning the authenticator off removes the button and the section and keeps the passkeys. They work again once it is turned on.
- An application that enabled `passkey()` in its own `server/config/auth.ts` before keeps its table: the migration leaves an existing `passkey` table and its rows alone, and so does a rollback.

## Troubleshooting

| What you see                                                                  | What to do                                                                                                                                                                     |
| ----------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Choosing Passkey still shows the command                                      | Restart the application, and check that `server/plugins.ts` and `client/plugins.ts` both list `authPasskey`                                                                    |
| "Passkeys do not work at this address"                                        | Browsers offer passkeys only over HTTPS, or HTTP on `localhost`, and never on an IP address. Open the application at the domain in `rpID`, or at a subdomain of it             |
| Adding or using a passkey fails with a verification error                     | `origin`, or `app.publicOrigin` when it is empty, has to be the address in the browser, scheme and port included. Behind a proxy, set `app.publicOrigin` to the public address |
| `config check` or the log says that `rpID` does not cover the sign-in address | Set `rpID` to the domain of the sign-in address or a parent domain of it                                                                                                       |
| "This browser cannot use passkeys here"                                       | Use a current version of Chrome, Edge, Safari or Firefox. A browser inside another application often has no passkeys                                                           |
| Passkeys added before are not offered                                         | The `rpID` or the domain has changed, or the passkey is on another device. Add a new one after signing in another way                                                          |
| Requests fail with a missing `passkey` table                                  | Run `pnpm nocobase db apply`                                                                                                                                                   |

## Remove it

Delete the Passkey authenticator on System settings › Authentication first, then run `pnpm nocobase plugin unregister auth-passkey` and restart. An authenticator left behind is ignored, with a warning in the log and in `pnpm nocobase config check`, and is back once the plugin is registered again; the other ways to sign in keep working. The `passkey` table and its rows stay, and work again when the plugin is registered again.
