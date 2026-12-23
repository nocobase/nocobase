---
'@nocobase/app-plugin-mail': patch
'@nocobase/app-template-default': patch
'@nocobase/app-skills': patch
---

Preinstall Mail without enabling it by default in new applications: `@nocobase/app-plugin-mail` now declares the `preinstall-only` policy and carries its configuration field metadata directly in `mailConfig`, while `@nocobase/app-template-default` moves it to `devDependencies` and leaves it unregistered until enabled on demand with `pnpm nocobase plugin register mail`. Shared outbound mailers (`mailers`) for password reset, user invitations and email notification channels remain unaffected.
