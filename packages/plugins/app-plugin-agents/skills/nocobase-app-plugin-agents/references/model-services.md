# Model services

Set `agents.modelServices: false` in the server configuration to disable application-hosted model services and their HTTP endpoints. Existing service records, keys and usage history are retained. Runner models, chats and jobs continue to use their own runtime. The default is enabled.

Agents run on runners and do not use model services. The plugin keeps model services for the App's own model calls, such as a knowledge base's embeddings, reranking and short texts. The README's "Model services" section is the reference.

## Model services

- A service is a provider type (`MODEL_PROVIDERS` in `@nocobase/app-plugin-agents/shared/models`: OpenAI, Anthropic, Google, DeepSeek, Alibaba, Moonshot, Cohere, Ollama, and OpenAI-compatible endpoints), a name, a base URL, a write-only API key sealed with the secrets service, an on/off switch and the models it offers. OpenCode Zen and Go serve each model family through its own API under one base URL: DeepSeek, GLM, Kimi and MiMo through a DeepSeek or OpenAI-compatible service, Claude, MiniMax and Qwen through an Anthropic one, GPT and Grok through an OpenAI one; a call to an OpenCode base URL sends `x-opencode-session` automatically. Each model has a kind: `chat` (short texts), `embedding` or `rerank`.
- Services are defined in config.yml's `agents.modelServices.services.<name>` (`provider`, `apiKeyEnv` or `apiKey`, `title`, `baseUrl`, `enabled`, `models`), merged by name over `server/config/agents.ts`; restart every instance after changing them. A service offers the models its `models` lists (embedding models with `dimensions`) and the chat models Chat Agents name. The Models page and the API only read them (`service list|discover|check`; creating, changing or deleting answers `READ_ONLY`); the page copies a service, with the models ticked, as a snippet. Services an earlier version stored keep working, read-only, while `agents.legacyDatabase` is true; the Agent page's “Export as configuration” (`agent config-export`) writes them in the configuration's shape. See `docs/agents-config.md`.
- `GET /api/agents/models` (anyone signed in) lists the models of a kind the enabled services offer; `POST /api/agents/checkModel` (who reads agents) tests one with a short call and never throws.

## The model gateway

`models.gateway` on `agentsToken` serves the App's own model calls: `catalog(kind)`, `check(ref)`, `embed({ model, values, source })`, `rerank({ model, query, documents, topN?, source })` and `generate({ model, system?, prompt, maxOutputTokens?, source })`. Each names who asks (`source`), is recorded in `agModelUsage` and priced from the service's model prices, and throws `ModelError` with a code (`config`, `auth`, `quota`, `rateLimit`, `network`, `contextOverflow`, `filtered`, `badResponse`, `aborted`, `unknown`). Use it rather than calling a provider SDK, so keys, usage and prices stay in one place.

## Legacy vector collections

Agents 2 removes the legacy vector collection service. Use the model gateway for Embedding; Knowledge owns its independent document indexing and storage. Before upgrading an existing integration, read `@nocobase/app-plugin-agents/docs/vectors-migration.md`. There is no automatic conversion of legacy collections.

Native OnlineAgent web search supports DeepSeek's official Search API through the existing configured model service. Enable the existing `webSearch` tool; do not add a separate search tool or business gateway contract. Retrieval returns bounded findings and safe title/URL sources, without page bodies. The official root and `/v1` endpoints are admitted, and queries above 128 Unicode code points fail individually under the existing result contract. Read `docs/native-web-search.md` in this package for the shared timeout, cancellation and failure behavior, key protection and vendor billing.

## Registering a provider

A plugin adds a model service provider on the server with `agentsToken`'s `models.providers.register({ type, title, kinds, defaultBaseUrl?, keyRequired?, create })`, in a service provider's `boot`. `create(connection)` returns AI SDK models (`language`, `embedding`, `rerank`) and `listModels(signal)`; its type can then be named as a service's `provider` in config.yml (`GET /api/agents/modelProviders` lists the types), and its services are tested and called through it. The README's "Model services" section has an example.
