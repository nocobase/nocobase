# @nocobase/i18n

The internationalization runtime shared by NocoBase applications and plugins.

This package provides only the mechanism: namespaces, resource loading, locale resolution, and the bindings for React and Node. It registers no routes and knows nothing about users or sessions. Language switching — the picker, the endpoints behind it, the stored preference — belongs to [`@nocobase/app-plugin-i18n`](../../plugins/app-plugin-i18n/README.md). Translation works without that plugin; only changing language requires it.

## Entry points

| Entry                    | Contents                                                                     |
| ------------------------ | ---------------------------------------------------------------------------- |
| `@nocobase/i18n`         | Isomorphic core: the i18next instance, namespace registry, locale resolution |
| `@nocobase/i18n/client`  | React bindings: `I18nProvider`, `NamespaceScope`, `useTranslation`           |
| `@nocobase/i18n/server`  | Node bindings: request middleware, request translator, `AppI18nError`        |
| `@nocobase/i18n/testing` | Component tests: `createTestI18nRuntime`, `TestI18nProvider`                 |

The core depends on `i18next`; `/client` depends on `react-i18next` with `react` as a peer; `/server` takes `hono` as a peer. The entries are separate so a browser build never reaches `/server` and Node never reaches `/client`.

Most packages never import this directly. `defineClientPlugin` and `defineServerPlugin` accept the `locales/index.ts` module as `locales` and do the registration, so a plugin declares resources without naming this package. Import `/client` when a component needs to translate.

## Namespaces

A namespace is a package name. Nothing is declared and nothing collides, because npm already guarantees the names are unique.

| Source               | Namespace                        |
| -------------------- | -------------------------------- |
| The application      | its `package.json` name          |
| An official plugin   | `@nocobase/app-plugin-scheduler` |
| A third-party plugin | `@acme/app-plugin-crm`           |

### The fallback chain

A key falls back along two axes, and they are independent. Across namespaces:

```
the current namespace  →  the application's  →  @nocobase/i18n
```

So a plugin writing `t('save')` reuses the application's wording without naming a namespace. Naming a namespace explicitly still falls back behind it. The last link, `@nocobase/i18n` (`BASE_NAMESPACE`), is reserved: this package ships no resources under it, so a key the application does not define either renders its `defaultValue` or its key.

A plugin cannot write the application's namespace as a literal — it is the user's own package name, chosen long after the plugin was published. `APP_NS` stands in for it and resolves when the translation runs:

```ts
import { APP_NS } from '@nocobase/i18n';

t('save', { ns: APP_NS });
```

The chain is passed to `getFixedT` as an ordered namespace list rather than through i18next's `fallbackNS`, which is read from instance options only — one instance serves every namespace here, and each needs its own chain. This is invisible to callers.

And across languages:

```
the language in use  →  the application's defaultLocale  →  en-US
```

The second step matters once an application offers a language its plugins have not translated. An application defaulting to `zh-CN` that adds `es-ES` leaves a plugin with neither, and falling back to the application's default alone would show a Spanish speaker Chinese; English is the one language that plugin almost certainly ships. Both fallback languages are loaded alongside the one in use, since a fallback only produces a translation when its resources are present to be read.

A browser application passes `fallbackLoading: 'onDemand'`, which `createAppI18nRuntime` does, so that a visitor downloads only the language in use. A namespace with no file for that language still loads its fallback before the first render. When a translated namespace merely lacks a key, that lookup returns its `defaultValue` or its key, the fallback languages are fetched, and components using `useTranslation` from `@nocobase/i18n/client` render again with the fallback text. The hook of `react-i18next` itself can miss a fallback that arrives before the component has subscribed. Text computed outside a component keeps what the first lookup returned, so pass a `defaultValue` there.

### Overriding a plugin's wording

An application reroutes a plugin's copy without touching its source, through an `overrides` block in its own locale file:

```ts
// client/locales/zh-CN.ts
export default {
  welcome: '欢迎',
  overrides: {
    '@nocobase/app-plugin-scheduler': {
      nav: { schedules: '计划任务' },
    },
  },
};
```

Overrides are applied after every namespace has registered, so the application always wins regardless of load order.

### The default namespace

`app-client` wraps each contribution in a `NamespaceScope` using the `packageName` it already records, so a plugin page translates with no arguments:

```tsx
import { useTranslation } from '@nocobase/i18n/client';

const { t } = useTranslation();
t('trigger.title'); // this package's own key
t('save'); // falls back to the application's key
t('label', { ns: APP_NS }); // named explicitly
```

**A component a plugin exports for the application to render sits in the application's scope, not its own.** The scope follows the render tree, not code ownership. Such a component names its namespace explicitly, or wraps itself with `withNamespace(NS, Component)`. The test: will this render outside its own plugin's routes? Then name the namespace.

## Resources

### Files

A locale file is a TypeScript module. `en-US` is the source of truth: it states the wording, and `LocaleResource` derives the shape from it so nothing is written twice. Other locales are annotated with that type, which reports both a key that does not exist and one that was left out:

```
client/locales/
├── index.ts      the locale-to-loader map
├── en-US.ts      exports the interface, and the resource typed by it
└── zh-CN.ts      const zhCN: XxxResource = { ... }
```

```ts
// en-US.ts
import type { LocaleResource } from '@nocobase/i18n';

const enUS = {
  language: { label: 'Language' },
};

export type AppResource = LocaleResource<typeof enUS>;
export default enUS;
```

```ts
// zh-CN.ts
import type { AppResource } from './en-US.js';

const zhCN: AppResource = {
  language: { label: '语言' },
};

export default zhCN;
```

Leaves widen to `string`, so a translation is not tied to the English wording. Plugin and library resources use the complete `LocaleResource` type for all twelve supported languages: `en-US`, `zh-CN`, `zh-TW`, `ja-JP`, `es-ES`, `pt-BR`, `fr-FR`, `de-DE`, `vi-VN`, `id-ID`, `ko-KR`, and `ru-RU`. `PartialLocaleResource` remains available for an application that deliberately supplies an incomplete resource; fallback does not count as a completed plugin translation.

Keys nest and are addressed with dots:

```ts
const enUS: SchedulerResource = {
  target: { title: 'Target', states: { ready: 'Ready' } },
};

t('target.states.ready'); // 'Ready'
```

`pnpm i18n:check` checks complete resources, including imported catalogues, interpolation, markup, cardinal plural categories, lazy loaders, and English copied into another language. It reads locale directories and objects keyed by locale inside other source files, and both must include `en-US`. Plugins and libraries must ship all twelve languages; example plugins ship ten, without Korean and Russian, and application templates keep their own language lists. Text kept in English on purpose is listed with its reason in `scripts/i18n-kept-english.mjs`. `pnpm check` runs it as `pnpm i18n:check --strict`, which fails on any problem. An application built from a template runs `pnpm nocobase locales check` to compare the languages its `client/locales/` and `server/locales/` declare.

A plural group declared with `_one` and `_other` may add the other CLDR categories to its complete resource type. For example, French, Spanish, and Brazilian Portuguese need `_many` for quantities such as one million. Translate that form too: without it, i18next can select the English fallback even when `_other` is present. The structural check requires the categories that `Intl.PluralRules` selects for each locale. A French or Brazilian Portuguese `_one` without the count, such as “searched once”, also needs an explicit `_zero`: their `one` category includes zero. A Russian `_one` always shows the count, because it is used for 21 and 31 too.

### Loading

Client and server declare resources identically — a locale mapped to a dynamic import:

```ts
// client/locales/index.ts and server/locales/index.ts have the same shape
import type { LocaleLoaders } from '@nocobase/i18n';

const locales: LocaleLoaders = {
  'en-US': () => import('./en-US.js'),
  'zh-CN': () => import('./zh-CN.js'),
};

export default locales;
```

Hand that module to `defineClientPlugin` and `defineServerPlugin` the same way on both sides — `import locales from './locales/index.js'` and then `locales` in the definition. The per-locale loaders are what keep resources lazy, so there is nothing to gain by deferring the map as well. A function importing it, `locales: () => import('./locales/index.js')`, is still accepted on both sides.

The browser loads only the language it is showing and fetches another on switch, keeping what it has already loaded. The server loads the default language at startup and lazy-loads another the first time it serves one.

Loading is per **language**, not per namespace: the navigation renders labels owned by every plugin, so their namespaces have to be present from the first frame regardless.

The key indexing the map must be a runtime value. `locales['en-US']()` written as a literal lets a bundler tree-shake the other languages away, leaving their chunks out of the build entirely.

### Which languages an application offers

**The application's own locale files are the list.** Whichever locales its `client/locales/index.ts` and `server/locales/index.ts` declare loaders for are the languages it offers, on each side respectively. There is no configured list to keep in step with them: adding a language means adding its file.

A plugin's locale file supplies translations, not languages. A plugin shipping `ja-JP` to an application that does not offer Japanese contributes nothing selectable — which is what keeps an installed plugin from putting an unexpected language in the picker. Conversely, an application offering a language does not mean every plugin has translated it; an untranslated namespace falls back.

Configuration names only the language the application starts in:

```yaml
# config.yml
i18n:
  defaultLocale: zh-CN
```

It defaults to `en-US`, and `APP_DEFAULT_LOCALE` overrides it. The default is always on offer, so a default the application does not translate still resolves — it simply falls back on every key. The browser reads this same value: there is one default locale for the application, not one per side.

On the server the list settles when the application's locale module registers during boot, which is after the i18n service is constructed. `getLocales()` is correct from that point on; a provider reading it during `register()` sees only the default.

## Server

### Request locale

`i18nHttpMiddleware` resolves the language and puts a translator on the context. Mount it after the session middleware, whose stored choice outranks `Accept-Language`:

```ts
app.addHttpMiddleware(i18nHttpMiddleware);
```

Resolution order: the session's stored locale → `Accept-Language` → `i18n.defaultLocale`. Each candidate is matched against the languages the application offers, so a browser asking for one it does not falls through rather than being honoured. The middleware awaits the locale's resources, so a handler can translate synchronously:

```ts
import { getRequestTranslator } from '@nocobase/i18n/server';

const t = getRequestTranslator(c, NS);
t('errors.notFound');
```

Omit the namespace to use the translator's application namespace. Passing one binds it as the default for that translator; an explicit `ns` on an individual call still overrides the binding. The accessor throws a wiring error if the i18n HTTP middleware has not run before the route.

### Outside a request

Background jobs, cron, and webhooks have no request to read, and must load the locale themselves:

```ts
await i18n.ensureLocaleLoaded(user.appLang);
const t = i18n.getFixedT(NS, user.appLang);
t('job.failed', { name: schedule.title });
```

Skipping `ensureLocaleLoaded` does not throw. Translations quietly fall back to the key or the default language, which is easy to miss.

**Pass the locale explicitly for anything leaving the process.** The language of outbound content follows its recipient, not whoever triggered the work — a mail to A may well be triggered by B.

### Errors

`AppI18nError` carries what it needs to be translated rather than a message translated when it was thrown:

```ts
throw new AppI18nError('SCHEDULE_TARGET_INVALID', {
  ns: NS,
  key: 'errors.targetInvalid',
  params: { field: 'name' },
});
```

Translation happens at serialization, where the request's locale is known, so one error object serves callers in different languages. `serializeI18nError(runtime, error, locale)` produces the translated `message` together with `code`, `ns`, `key`, and `params`.

A NocoBase application renders every `/api` failure as its standard error body, `{ error: { code, status, reason, domain, message, requestId } }`. An `AppI18nError` that reaches it unhandled is rendered by its status alone, without its namespace, key, parameters, or translated text. A router that throws one therefore translates it in its own `onError` into an `ApiError` from `@nocobase/app-server/router`, and hands everything else to `apiErrorHandler` unchanged:

```ts
import {
  ApiError,
  apiErrorHandler,
  apiErrorStatusFromHttp,
} from '@nocobase/app-server/router';
import {
  type AppI18nError,
  getRequestLocale,
  isAppI18nError,
  serializeI18nError,
} from '@nocobase/i18n/server';
import type { Context } from 'hono';

function toSchedulerApiError(error: AppI18nError, context: Context): ApiError {
  const locale = getRequestLocale(context) ?? 'en-US';
  const serialized = serializeI18nError(i18n, error, locale);
  return new ApiError({
    status: apiErrorStatusFromHttp(error.status),
    reason: serialized.code,
    domain: 'scheduler',
    message: error.message,
    localizedMessage: { locale, message: serialized.message },
    metadata: {
      ns: serialized.ns,
      key: serialized.key,
      ...(serialized.params ? { params: serialized.params } : {}),
    },
    cause: error,
  });
}

router.onError((error, context) =>
  apiErrorHandler(
    isAppI18nError(error) ? toSchedulerApiError(error, context) : error,
    context,
  ),
);
```

The response then carries the error's code as `reason`, the translated text as `localizedMessage`, and the translation inputs in `metadata`:

```jsonc
{
  "error": {
    "code": 400,
    "status": "INVALID_ARGUMENT",
    "reason": "SCHEDULE_TARGET_INVALID",
    "domain": "scheduler",
    "message": "SCHEDULE_TARGET_INVALID: @nocobase/app-plugin-scheduler:errors.targetInvalid",
    "localizedMessage": {
      "locale": "zh-CN",
      "message": "执行目标配置无效：缺少 name 字段",
    },
    "metadata": {
      "ns": "@nocobase/app-plugin-scheduler",
      "key": "errors.targetInvalid",
      "params": { "field": "name" },
    },
    "requestId": "7f1c9a3e-…",
  },
}
```

Clients branch on `reason`, never on either message. `localizedMessage` is enough for an API-only consumer; a frontend can ignore it and re-render from `metadata.ns`, `metadata.key`, and `metadata.params` in whatever language its interface is currently showing.

## Testing components

`@nocobase/i18n/testing` builds a real runtime from in-memory resources and mounts it the way an application does. Use it instead of mocking `useTranslation`: a mock returns whatever the test told it to, so a misspelt key, a key read from the wrong namespace, or broken interpolation or plurals all pass.

```tsx
import {
  TestI18nProvider,
  createTestI18nRuntime,
} from '@nocobase/i18n/testing';
import { render, screen } from '@testing-library/react';

import enUS from '../client/locales/en-US.js';
import OrdersPage from '../client/pages/orders.js';

it('shows the page title', async () => {
  const runtime = await createTestI18nRuntime({
    namespaces: { '@acme/app-plugin-orders': enUS },
  });

  render(
    <TestI18nProvider runtime={runtime} namespace='@acme/app-plugin-orders'>
      <OrdersPage />
    </TestI18nProvider>,
  );

  expect(screen.getByRole('heading', { name: 'Orders' })).toBeInTheDocument();
});
```

- **Pass the package's own locale files**, not a copy of their wording, so the test follows the copy when it changes. A namespace takes either a resource, registered for the test's locale, or the `locales/index.ts` loader map, which lets the test call `runtime.changeLanguage('zh-CN')` inside `act`.
- **`application`** registers the application namespace, `{ namespace, resources }`, for a component that reads application wording or `APP_NS`. **`locale`** and **`defaultLocale`** default to `en-US`.
- **Strict by default.** A key that the whole fallback chain lacks throws `MissingTranslationError` from the render, even when the call passed a `defaultValue` that would otherwise have hidden it. Pass `strict: false` only when the component renders strings that are not keys any namespace owns, such as a route title passed through `t(title, { defaultValue: title })`.
- **`namespace` on the provider is the scope the application host gives the component**: set it for a page rendered under its own package's routes. Leave it out for a component a plugin exports for the application to render. There the component must name its namespace itself, and a strict runtime reports it when it does not.
- `createTestI18nRuntime` resolves once the locale is loaded, so the first render is already translated and needs no `findBy*`.

`TestI18nProvider` renders this package's own `I18nProvider` and `NamespaceScope`. The helper therefore has to come from the same copy of `@nocobase/i18n` as the component under test, which a test importing it from its own dependency does.

## Key completion

Keys are suggested, not enforced. A plugin writing an application key is legitimate — the fallback chain exists for it — so the type stays open through `KnownKeys | (string & {})`: known keys complete, unknown ones do not error. `FlattenKeys<T>` turns a nested resource into its dotted paths.

Cross-namespace completion is not possible from a plugin, which cannot know the application's resource type at compile time.
