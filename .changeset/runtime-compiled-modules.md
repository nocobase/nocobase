---
"@nocobase/dev-config": minor
"@nocobase/app-server": minor
"@nocobase/app-client": minor
"@nocobase/app-template-default": minor
"@nocobase/app-template-examples": minor
---

Compile front-end code a plugin holds as data, such as approval node pages, on the server against the running application's build. The application build now writes `runtime-modules/` with shims of the shared modules (React, `cn`, `#components/ui/*` and what plugins contribute), the theme, type declarations and a shadcn/ui registry snapshot; `@nocobase/app-server/runtime-modules` compiles code against them with esbuild and Tailwind, caches each version, and refuses imports the application does not provide with their file and line; `@nocobase/app-client/runtime-modules` loads the compiled modules and their styles. Both templates register the compiler, and the default template now includes the `calendar` primitive.
