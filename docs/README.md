# NocoBase Documentation

## `--lang`

```bash
yarn docs dev --lang=en
yarn docs build --lang=en
yarn docs preview --lang=en
yarn docs build --lang=all
```

## `--check-dead-links`

```bash
yarn docs build --lang=en --check-dead-links
```

## `DOCS_SITE_ORIGIN`

The site's public origin defaults to `https://nocode.docs.nocobase.com`. It is used for canonical links, hreflang alternates, `sitemap.xml`, `robots.txt`, JSON-LD and the documentation assistant. Set `DOCS_SITE_ORIGIN` at build time to serve the site from another origin:

```bash
DOCS_SITE_ORIGIN=https://example.com yarn docs build --lang=en
```

Absolute links to `https://docs.nocobase.com/...` in the markdown content are rewritten to this origin at build time (`plugins/pluginSiteOriginLinks.ts`), so the content itself does not need to change.

## Documentation AI assistant

The v2 assistant sends questions and follow-ups to `POST /v2/answers/stream` on the Rust service. The server selects the v2 documentation corpus. The UI renders Markdown replies and links to sources on the v2 documentation site.

For local Chinese development, set `DOCS_AI_V2_DOCS_DIR` to this repository’s `docs/docs/en` directory and `DOCS_AI_V3_DOCS_DIR` to the v3 documentation directory (`website-v3/doc/content`) in the backend’s `.env`. Start `docs-ai-service` using its [versioned directory setup](https://github.com/nocobase/docs-ai-service#nocobase-2-and-3-ask-ai), then run the following in this documentation directory:

```sh
yarn dev --lang cn --port 3000
```

Open `http://localhost:3000/cn/`. The local frontend calls `http://127.0.0.1:3100` by default. Set `DOCS_AI_API_URL` when starting or building Rspress to use a different backend base URL.

## eject `rspress components`

Customize the theme by ejecting the components. After ejecting, you can find the components in `./src/components` and modify them as you like.

```bash
yarn eject <ComponentName>
```

## demo preview

use `@docs/*` to import the demo components, which will be replaced with the actual path during build.

```tsx
import { HelloModel } from '@docs/cn/flow-engine/_demos/HelloModel';
```

Then use the demo component in the markdown file:

````markdown
```tsx file="./_demos/flow-model-renderer.tsx" preview

```
````
