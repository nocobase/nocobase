# @nocobase/app-plugin-i18n

Language switching for a NocoBase application.

The mechanism — namespaces, resource loading, translation — lives in [`@nocobase/i18n`](../../libs/i18n/README.md) and works whether or not this plugin is installed. What this adds is the part a user operates: the endpoints that record which language to answer in, and the hook a picker is built on. An application without it still translates; it simply cannot change language at runtime.

## Registration

`pnpm nocobase plugin register i18n` writes both entries. They amount to:

```ts
// client/plugins.ts
import i18n from '@nocobase/app-plugin-i18n/client';

defineClientPlugins([i18n()]);
```

```ts
// server/plugins.ts
import i18n from '@nocobase/app-plugin-i18n/server';

defineServerPlugins([i18n]);
```

The available languages come from the application rather than from the plugin, and they are not configured: an application offers whichever languages its own `client/locales/index.ts` and `server/locales/index.ts` declare loaders for. Adding a language means adding its file.

A plugin's locale file supplies translations for those languages; it never adds one. A plugin shipping `ja-JP` to an application that does not offer Japanese contributes nothing a visitor can select — which is what keeps an installed plugin from putting an unexpected language in the picker.

Configuration names only which of them the application starts in:

```yaml
# config.yml
i18n:
  defaultLocale: zh-CN
```

It defaults to `en-US`, and `APP_DEFAULT_LOCALE` overrides it. A default the application does not translate is ignored rather than offered.

## Building a picker

The plugin exports the behaviour, not the control. How a picker looks belongs to the application, which owns its component library and its design:

```tsx
import { useAppLocale } from '@nocobase/app-plugin-i18n/client';

const { locale, locales, setLocale, switching } = useAppLocale();
```

Both `useAppLocale()` and `useSyncServerLocale()` must run inside `AppClientRoot`. They use `useApiClient()` to send requests through the current application's shared API client, including its configured `api.baseURL` and request hooks. Tests rendering these hooks must provide application context too.

| Field       | Meaning                                                                               |
| ----------- | ------------------------------------------------------------------------------------- |
| `locale`    | The language currently in use                                                         |
| `locales`   | Every available language, each with a `label` in its own language and a `direction`   |
| `setLocale` | Switches language and returns `{ locale, requestedLocale, fallback }` from the server |
| `switching` | True while any control of the application is switching, for disabling every control   |

The twelve languages NocoBase ships have fixed labels, whichever of them an application offers: English, 简体中文, 繁體中文, 日本語, 한국어, Deutsch, Français, Español, Português, Русский, Bahasa Indonesia and Tiếng Việt. Any other language is named by `Intl.DisplayNames`, and keeps its region only when two enabled languages share a language and the region is what tells them apart. To name a language in the interface language instead, such as "Simplified Chinese" on an English page, use `getLocaleDisplayName(locale, displayLocale)` from `@nocobase/i18n`.

`app-template-default` builds its picker in `client/layouts/components/language-switcher.tsx`; copy it as a starting point.

## What a switch does

`setLocale(next)` runs the whole chain:

1. Loads every registered namespace's resources for the new language, in parallel
2. Tells the server which language was selected (and, with the Users plugin, saves it as the signed-in person's preference)
3. Changes the interface language, which i18next broadcasts; the application runtime updates `<html lang>` and `<html dir>`
4. Writes `localStorage`, so a refresh cannot lose the choice, and returns the server's result

Step 1 waits for every namespace together, so the interface switch is atomic: no frame renders half-translated. **Plugins need no code to follow a switch** — one i18next instance serves every namespace, and `useTranslation` subscribes to it.

The interface switches to the selected language when the server does not support it. The server stores `en-US` and returns `fallback: true`; the template shows an informational toast using its client locale messages. An unsupported locale is a normal result, not an HTTP error. A failure in steps 1 or 2 rejects `setLocale` and populates `error` with the interface, the stored choice and the server still in the previous language, so a custom control reports the failure in that language. Other tabs of the application follow a switch: through `localStorage`, or through the person's preferences with the Users plugin.

## Keeping the server in step

The browser is the source of truth for what it renders; the server keeps its own copy so it can answer in the right language. They drift apart routinely — a different browser, an expired session, a switch made in another tab.

`useSyncServerLocale()` sends the browser's language once at startup to reconcile them. It does not block rendering.

## Endpoints

```
GET /api/i18n/locales   → { data: { defaultLocale, locales: [{ locale, label, direction }] } }
PUT /api/i18n/locale    { locale } → { data: { locale, requestedLocale, fallback } }
```

Both sit under the application's base path, so an application served from `/main` answers at `/main/api/i18n/locale`. The session's language is a singleton setting, so it is replaced with `PUT`. It stores the requested language when supported and otherwise stores English (`en-US`), even if the configured default is another language; that fallback is a successful answer with `fallback: true`, not an error. A missing, empty or non-string `locale`, or any other body field, is answered `400` with reason `INVALID_INPUT` and a field violation in the standard error body.

`GET /api/i18n/locales` is listed in the application's API document at `/api/swagger/docs` under the `I18n` tag (`i18nListLocales`). `PUT /api/i18n/locale` is hidden from it: it stores a preference on the browser's cookie session for the application shell, and a caller with an API key has no session for it to change. What the server offers follows from the application's `server/locales/`; keeping it aligned with `client/locales/` is recommended, but a client-only language is allowed and does not prevent switching.

**A known limit:** the language is stored on the session, so tabs sharing an account overwrite each other. Tab A switching to Chinese means tab B's requests also come back in Chinese while its interface is still English. Error responses carry a stable `reason` alongside the translated `localizedMessage`, so a frontend can render errors in its own interface language from the reason regardless of what the session says.

## User language persistence

The optional `AppLocalePreferenceContext` contract from `@nocobase/app-client` lets an identity plugin own durable language selection without adding a users dependency to i18n. The users Client plugin supplies this integration automatically: explicit choices persist as `i18n.locale` in `userPreferences`, and login restores a validated server preference before browser cache. Missing preferences use the application default without importing legacy browser values. See the users plugin README for identity isolation, guest behavior and `resolveUserLocale` for background tasks.

Without that integration, the language hooks keep browser storage and the server session synchronized. Startup synchronization and explicit changes share an ordered queue, preventing an older startup notification or slower earlier selection from becoming the final session language. HTTP request negotiation remains session `locale`, then `Accept-Language`, then the application default; neither startup synchronization nor request headers create a durable account preference.

## Ejecting pages and API routes

Run `pnpm nocobase plugin eject i18n --list` to see the units this plugin publishes. Copy a unit into your application with `pnpm nocobase plugin eject i18n i18nListLocales`. The application loads its copy in place of the original.

This plugin contributes no route pages.

The language list is public for the sign-in page. The browser session-locale endpoint can be ejected as `i18nSetSessionLocale` and stays hidden from the public API document.
