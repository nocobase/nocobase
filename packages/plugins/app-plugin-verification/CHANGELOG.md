# @nocobase/app-plugin-verification

## 3.0.0-beta.4

### Patch Changes

- 1952789: Require Hono 4.13.28 or later to address a security advisory in the HTTP server.
- Updated dependencies [0b6afc3]
- Updated dependencies [95224fb]
- Updated dependencies [820f016]
- Updated dependencies [65b6632]
- Updated dependencies [1d01ef7]
- Updated dependencies [e1c7a62]
- Updated dependencies [958bd4c]
- Updated dependencies [e9fb740]
- Updated dependencies [1952789]
- Updated dependencies [fc6a48b]
- Updated dependencies [fc4c63a]
- Updated dependencies [9932395]
- Updated dependencies [cba3b38]
- Updated dependencies [bb5954b]
- Updated dependencies [ceeebd2]
- Updated dependencies [fc6a48b]
- Updated dependencies [fe92a09]
- Updated dependencies [e9fb740]
  - @nocobase/app-plugin-authentication@3.0.0-beta.6
  - @nocobase/app-client@4.0.0-beta.29
  - @nocobase/app-server@5.0.0-beta.29
  - @nocobase/app-plugin-notification@3.0.0-beta.6
  - @nocobase/app-plugin-notification-providers@3.0.0-beta.4
  - @nocobase/app-plugin-api-keys@3.0.0-beta.5

## 3.0.0-beta.3

### Patch Changes

- 41becc5: Rewrite the Japanese, Korean and Russian text of Users, sign-in and account security, LDAP, Knowledge, Scheduled tasks, File storage, Plugins, table views, Demo mode, the database explorer and audit operations, and correct wrong wording in the other languages; in Knowledge, words such as "Propose", "Slug" and "Space actions" had been translated with an unrelated meaning in seven languages. The built-in password reset and email verification messages are now written in the language of the page they were requested from, in any of the twelve languages, instead of English and Chinese together; `AuthRequestOptions` takes an optional `locale` for this, and a custom `auth.passwordReset.template` is unaffected. Knowledge explains more refusals in the interface language, and Demo mode shows its dates, counts and the reason an operation failed in that language. The Plugins page shows the name and description of every built-in plugin in the twelve languages, and the table settings drawer names its close button in the interface language instead of the application's. Knowledge and Scheduled tasks no longer show the server's English message for a refusal they do not recognise, and explain missing records and missing permissions in the interface language. The LDAP connection test now says that the service account's credentials are used and that the selected user's own password is not sent, and the notices on restricted Knowledge name the space's managers.
- Updated dependencies [0059b6b]
- Updated dependencies [c599f41]
- Updated dependencies [021b633]
- Updated dependencies [f04a12b]
- Updated dependencies [c8b02a5]
- Updated dependencies [062ab88]
- Updated dependencies [f04a12b]
- Updated dependencies [f04a12b]
- Updated dependencies [f04a12b]
- Updated dependencies [f7210cd]
- Updated dependencies [41becc5]
- Updated dependencies [41becc5]
- Updated dependencies [41becc5]
  - @nocobase/app-plugin-authentication@3.0.0-beta.4
  - @nocobase/app-server@5.0.0-beta.27
  - @nocobase/app-plugin-api-keys@3.0.0-beta.4
  - @nocobase/app-plugin-notification@3.0.0-beta.4
  - @nocobase/app-plugin-notification-providers@3.0.0-beta.3
  - @nocobase/app-client@4.0.0-beta.28
  - @nocobase/db@3.0.0-beta.3

## 3.0.0-beta.2

### Patch Changes

- ca3156c: Register a plugin's configuration section together with the plugin. A plugin declares the section in `nocobase.appConfig` and ships its file under `templates/`; `plugin register` creates that file in `server/config/` and adds the section to `server/config/index.ts`, also for a plugin registered earlier without it, and `plugin unregister` and `plugin remove` take both out again. A configuration file the application changed or uses elsewhere is never deleted: the command changes nothing and fails with `PLUGIN_STILL_REFERENCED`, naming the file. When `server/config/index.ts` cannot be edited, the plugin is registered and the command ends as `partial-success` with the code to add. `config check` suggests `plugin register` for a section it can add. Mailboxes, Knowledge base, Approvals, Verification, LDAP sign-in and Demo mode declare their sections.

  Under `--json`, the plan of `plugin register`, `plugin unregister` and `plugin remove` gains `configChanged` and `configFiles`, and the plan of `plugin register` also `configSection`, `configFile` and `skippedConfig`. A section left to register by hand is reported in `issues` with the code `PLUGIN_CONFIG_NOT_REGISTERED`, and a name or file in its way fails with `PLUGIN_CONFIG_CONFLICT`. `plugin register --disabled` fails with `PLUGIN_CONFIG_STILL_REGISTERED` while the section is still registered. A plugin that is still referenced now fails with `PLUGIN_STILL_REFERENCED` instead of `PLUGIN_COMMAND_FAILED`.

- Updated dependencies [9e91683]
- Updated dependencies [ae95a11]
- Updated dependencies [98e3163]
- Updated dependencies [9e91683]
- Updated dependencies [4ba202d]
- Updated dependencies [35873b0]
- Updated dependencies [ae95a11]
- Updated dependencies [e15894b]
- Updated dependencies [05377a1]
- Updated dependencies [904f991]
- Updated dependencies [3900b4a]
- Updated dependencies [eac8722]
- Updated dependencies [fc6a48b]
- Updated dependencies [45c135f]
- Updated dependencies [4ba202d]
- Updated dependencies [2bab457]
- Updated dependencies [ca3156c]
- Updated dependencies [23d57bf]
- Updated dependencies [3892ceb]
- Updated dependencies [ff6111f]
- Updated dependencies [c377b0f]
- Updated dependencies [16ec355]
- Updated dependencies [9e91683]
  - @nocobase/app-server@5.0.0-beta.26
  - @nocobase/app-plugin-authentication@3.0.0-beta.3
  - @nocobase/app-plugin-api-keys@3.0.0-beta.3
  - @nocobase/app-plugin-notification@3.0.0-beta.3
  - @nocobase/db@3.0.0-beta.2
  - @nocobase/app-plugin-notification-providers@3.0.0-beta.2
  - @nocobase/app-client@4.0.0-beta.27
  - @nocobase/service-provider@3.0.0-beta.1

## 3.0.0-beta.1

### Patch Changes

- cf23bfe: Start all NocoBase 3 packages below `3.0.0` on the `3.0.0-beta.x` version line (beginning at `3.0.0-beta.1`) to avoid confusion with NocoBase 2 and avoid `0.x` semver caret breaks after exiting prerelease, and republish `>=3.0.0` packages against the updated workspace dependency ranges.
- Updated dependencies [d1ce77c]
- Updated dependencies [c95f9f0]
- Updated dependencies [e5e13c9]
- Updated dependencies [dda452b]
- Updated dependencies [66f2678]
- Updated dependencies [dda452b]
- Updated dependencies [7643de5]
- Updated dependencies [af5da5b]
- Updated dependencies [5879c10]
- Updated dependencies [91c033b]
- Updated dependencies [85b372e]
- Updated dependencies [85b372e]
- Updated dependencies [94a6905]
- Updated dependencies [85b372e]
- Updated dependencies [ec289b2]
- Updated dependencies [ebf826a]
- Updated dependencies [5879c10]
- Updated dependencies [02ed71b]
- Updated dependencies [94a6905]
- Updated dependencies [42944f8]
- Updated dependencies [0530f63]
- Updated dependencies [fbd0875]
- Updated dependencies [ebf826a]
- Updated dependencies [eb81b81]
- Updated dependencies [343dc6b]
- Updated dependencies [af5da5b]
- Updated dependencies [3b3e2a0]
- Updated dependencies [6bd3106]
- Updated dependencies [cf23bfe]
  - @nocobase/app-server@5.0.0-beta.24
  - @nocobase/app-plugin-api-keys@3.0.0-beta.1
  - @nocobase/app-plugin-authentication@3.0.0-beta.1
  - @nocobase/db@3.0.0-beta.1
  - @nocobase/app-client@4.0.0-beta.25
  - @nocobase/app-plugin-notification@3.0.0-beta.1
  - @nocobase/app-plugin-notification-providers@3.0.0-beta.1
  - @nocobase/service-provider@3.0.0-beta.1

## 3.0.0-beta.0

## 0.1.0-beta.5

### Patch Changes

- 4be2807: Fix first-time installation of Verification on PostgreSQL. The released migration `202611250001_verification_create_tables` tried to create a second index with the same name as the primary key index on `user_phones.user_id`. This prevented any later migration from running, so this release corrects the original migration in place.

  Existing SQLite installations can upgrade normally with the default checksum policy. The next `nocobase db apply` reports a checksum warning and skips the already applied migration. Existing phone bindings and the extra index remain in place.

  To clear the warning, or **before restarting** if `onChecksumMismatch` is set to `error`, run `pnpm nocobase db repair --connection main --dry-run` with the updated application. Confirm that only the migration above changed, then run `pnpm nocobase db repair --connection main` and confirm the prompt. This updates the recorded checksum without rerunning the migration or changing data.

## 0.1.0-beta.4

### Patch Changes

- d39a6af: Separate settings page access from API operations, migrate saved grants, and restrict sensitive operations to signed-in people. Agent run tokens can read Knowledge documents and propose changes when authorized. They can no longer edit documents directly, manage permissions, or accept or reject proposals, even when acting for the initiator.

  Stop all replicas before applying the authorization migration and restart them together.

- cfb7f36: Stop preinstalling Verification in new applications: the Default template no longer lists `@nocobase/app-plugin-verification`, and the plugin now declares the `do-not-preinstall` policy. Applications that need one-time codes, verified phones or step-up confirmation install it on demand and synchronize Skills to read its guide; the application development Skill says so where it points to the Verification Skill.
- Updated dependencies [8bc0034]
- Updated dependencies [b8bc80f]
- Updated dependencies [585f28e]
- Updated dependencies [2dbf444]
- Updated dependencies [718e9b2]
- Updated dependencies [218da73]
- Updated dependencies [52a582f]
- Updated dependencies [6b96db6]
- Updated dependencies [8bc0034]
- Updated dependencies [1931318]
- Updated dependencies [eecdac1]
- Updated dependencies [4220c5e]
- Updated dependencies [e3c0f34]
- Updated dependencies [a2cc867]
- Updated dependencies [2f0b273]
- Updated dependencies [957e1b5]
- Updated dependencies [585f28e]
- Updated dependencies [120b31c]
- Updated dependencies [723f1ba]
- Updated dependencies [9432400]
- Updated dependencies [18a8c01]
- Updated dependencies [0d02342]
- Updated dependencies [0be93bb]
- Updated dependencies [1d0fb8d]
- Updated dependencies [aa32ebb]
- Updated dependencies [31f20e4]
- Updated dependencies [585f28e]
- Updated dependencies [684ba17]
- Updated dependencies [8325ee5]
- Updated dependencies [4af2f32]
- Updated dependencies [bfc4951]
- Updated dependencies [5e0c017]
- Updated dependencies [585f28e]
- Updated dependencies [d39a6af]
- Updated dependencies [90fffb1]
- Updated dependencies [ff23220]
- Updated dependencies [088dac0]
- Updated dependencies [e3c0f34]
- Updated dependencies [b0bb42e]
- Updated dependencies [de55a43]
- Updated dependencies [9dc1490]
  - @nocobase/app-plugin-api-keys@1.0.0-beta.36
  - @nocobase/app-server@5.0.0-beta.19
  - @nocobase/app-plugin-authentication@2.0.0-beta.32
  - @nocobase/app-client@4.0.0-beta.20
  - @nocobase/app-plugin-notification@2.0.0-beta.18
  - @nocobase/app-plugin-notification-providers@1.0.0-beta.25
  - @nocobase/db@1.0.0-beta.34

## 0.1.0-beta.3

### Patch Changes

- Updated dependencies [f919569]
- Updated dependencies [6ae54eb]
- Updated dependencies [a74b558]
- Updated dependencies [ab409f6]
- Updated dependencies [f5a9a0d]
- Updated dependencies [4462812]
- Updated dependencies [975ab9d]
- Updated dependencies [f05b7c4]
- Updated dependencies [f54df1b]
- Updated dependencies [6ce66a2]
- Updated dependencies [14b10c0]
  - @nocobase/app-server@5.0.0-beta.18
  - @nocobase/db@1.0.0-beta.33
  - @nocobase/app-plugin-authentication@2.0.0-beta.31
  - @nocobase/service-provider@0.1.0-beta.3
  - @nocobase/app-plugin-notification-providers@1.0.0-beta.24
  - @nocobase/app-client@4.0.0-beta.19
  - @nocobase/app-plugin-notification@2.0.0-beta.17

## 0.1.0-beta.2

### Patch Changes

- f4e2488: Publish source and support ejecting pages and API routes from the database explorer, demo mode, file, foundation, i18n, notification, in-app notification, web push, scheduler, table views and verification plugins. The eject command also accepts hyphenated client route names.
- Updated dependencies [0709d4e]
- Updated dependencies [f4e2488]
- Updated dependencies [c48fc3c]
  - @nocobase/app-plugin-authentication@2.0.0-beta.30
  - @nocobase/app-plugin-notification@2.0.0-beta.16
  - @nocobase/app-server@5.0.0-beta.17
  - @nocobase/app-client@4.0.0-beta.18
  - @nocobase/app-plugin-notification-providers@1.0.0-beta.23

## 0.1.0-beta.1

### Patch Changes

- 1952789: Declare whether each product plugin is enabled by default, preinstalled only, available separately, or deprecated.
- cf23bfe: Stop publishing CHANGELOG.md in the package; the changelog stays in the repository.
- Updated dependencies [888bca5]
- Updated dependencies [1952789]
- Updated dependencies [cf23bfe]
  - @nocobase/app-plugin-authentication@2.0.0-beta.27
  - @nocobase/app-plugin-notification@2.0.0-beta.12
  - @nocobase/app-plugin-notification-providers@1.0.0-beta.23

## 0.1.0-beta.0

### Minor Changes

- dd0f4bd: Add typed browser requests and React hooks for sending verification codes, reading and binding verified phones, and exchanging codes for step-up credentials.
- 87e3dac: Add a Server plugin for one-time SMS verification codes, verified phone binding, and short-lived step-up credentials for sensitive operations.

### Patch Changes

- cc0bf33: Run outstanding sample data when enabled on existing databases. Write seed history only after a successful run and omit disabled sample seeds from dry-run plans. Apply the preview environment's sample data setting on every deployment and document the guidance for adding sample seeds to business changes.
- 91a8ff2: Route SMS, SMS provider setup, verification codes, verified phone binding, step-up confirmation and their browser hooks to the right Skills from the application development Skill, and cross-link the notification, notification providers and verification Skills with the rule that one-time credentials never go through ordinary notification sends.
- 87e3dac: Apply the authentication proxy rules to anonymous verification sends, give signed-in users their own send quota, and preserve the old-phone credential when the new-phone code is incorrect.
- Updated dependencies [cc0bf33]
- Updated dependencies [4561d5f]
- Updated dependencies [87e3dac]
- Updated dependencies [52d0b0d]
- Updated dependencies [c12d990]
- Updated dependencies [1b92cdb]
- Updated dependencies [1b92cdb]
- Updated dependencies [1b92cdb]
- Updated dependencies [78bdca8]
- Updated dependencies [91a8ff2]
- Updated dependencies [87e3dac]
- Updated dependencies [9acf418]
  - @nocobase/app-server@5.0.0-beta.12
  - @nocobase/db@1.0.0-beta.31
  - @nocobase/app-plugin-notification-providers@1.0.0-beta.22
  - @nocobase/app-plugin-notification@2.0.0-beta.11
  - @nocobase/app-plugin-authentication@2.0.0-beta.26
  - @nocobase/app-client@4.0.0-beta.14

## 0.0.1
