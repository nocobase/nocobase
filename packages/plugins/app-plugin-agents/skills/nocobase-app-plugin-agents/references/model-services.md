# Model services

Set `agents.modelServices: false` in the server configuration to disable application-hosted model services and their HTTP endpoints. Existing service records, keys and usage history are retained. Runner models, chats and jobs continue to use their own runtime. The default is enabled.

Model services serve two things: Chat Agents, through which the chat panel answers, and the App's own model calls, such as a knowledge base's embeddings, reranking and short texts. Coding Agents run on runtimes and do not use them. The README's "Model services" section and `docs/chat-agents.md` in the package are the reference.

A chat model is not enough for the chat panel: it answers only through a Chat Agent, so each chat model people should chat with needs one ([Agents](agents.md#chat-agents)).

## Model services

- A service is a provider type (`MODEL_PROVIDERS` in `@nocobase/app-plugin-agents/shared/models`: OpenAI, Anthropic, Google, DeepSeek, Alibaba, Moonshot, Cohere, Ollama, and OpenAI-compatible endpoints), a name, a base URL, a write-only API key sealed with the secrets service, an on/off switch and the models it offers. OpenCode Zen and Go serve each model family through its own API under one base URL: DeepSeek, GLM, Kimi and MiMo through a DeepSeek or OpenAI-compatible service, Claude, MiniMax and Qwen through an Anthropic one, GPT and Grok through an OpenAI one; a call to an OpenCode base URL sends `x-opencode-session` automatically. Each model has a kind: `chat` (short texts), `embedding` or `rerank`.
- Services are added on the Models page (`modelsRoute`, behind `agents.services`) or through the API (`service create|discover|check` on the CLI). They are never configured in `config.yml`.
- `GET /api/agents/models` (anyone signed in) lists the models of a kind the enabled services offer; `POST /api/agents/checkModel` (who reads agents) tests one with a short call and never throws.

## Chat Agents when a service is saved

- `POST /api/agents/services` and `PATCH /api/agents/services/:serviceName` take `addChatAgents: true`. Once the service is saved, the server adds a Chat Agent, with Add agent's defaults, for each chat model the save made it offer: every chat model of a new service, and on an update only the models added compared with what the service offered when the update locked its row, so a model another save added meanwhile does not count.
- Models are added one at a time: one that fails leaves the others added and the service saved. A model whose agent exists, enabled or disabled, is left as it is (`AGENT_EXISTS`); a deleted one is added again.
- None are added for a service saved off (`serviceOff`) or a caller without `agents.agents` manage (`forbidden`). The answer's `chatAgents` lists the models `added`, `existing` and `failed`, each failure with its reason (`UNEXPECTED` for an unexpected error, which is logged); retry the failed ones alone with `POST /api/agents/chatAgents`.
- To add chat models without dropping someone else's concurrent change, send only the new IDs as `addModels` on the update; the server merges them into what the service offers.
- The service dialog offers this as a checkbox below the models, checked by default. Turning a chat model off in a service does not delete its agent: the agent shows "Unavailable now" ([Verification and troubleshooting](verification-and-troubleshooting.md#unavailable-now-on-the-agent-page)).

## The model gateway

`models.gateway` on `agentsToken` serves the App's own model calls: `catalog(kind)`, `check(ref)`, `embed({ model, values, source })`, `rerank({ model, query, documents, topN?, source })` and `generate({ model, system?, prompt, maxOutputTokens?, source })`. Each names who asks (`source`), is recorded in `agModelUsage` and priced from the service's model prices, and throws `ModelError` with a code (`config`, `auth`, `quota`, `rateLimit`, `network`, `contextOverflow`, `filtered`, `badResponse`, `aborted`, `unknown`). Use it rather than calling a provider SDK, so keys, usage and prices stay in one place.

## Legacy vector collections

Agents 2 removes the legacy vector collection service. Use the model gateway for Embedding; Knowledge owns its independent document indexing and storage. Before upgrading an existing integration, read `@nocobase/app-plugin-agents/docs/vectors-migration.md`. There is no automatic conversion of legacy collections.

Native OnlineAgent web search supports the official DeepSeek and Ollama Cloud search APIs through the existing configured model service. Enable the existing `webSearch` tool; do not add a separate search tool or business gateway contract. Retrieval returns bounded findings and safe title/URL sources, without page bodies. DeepSeek admits its official root and `/v1` endpoints and limits queries to 128 Unicode code points. Ollama search requires `https://ollama.com/api` with an optional trailing slash and uses the configured Cloud key. Read `docs/native-web-search.md` in this package for the shared timeout, cancellation and failure behavior, key protection and vendor billing.

## Registering a provider

A plugin adds a model service provider on the server with `agentsToken`'s `models.providers.register({ type, title, kinds, defaultBaseUrl?, keyRequired?, create })`, in a service provider's `boot`. `create(connection)` returns AI SDK models (`language`, `embedding`, `rerank`) and `listModels(signal)`; the provider appears in "Add service" (`GET /api/agents/modelProviders`) and its services are tested and called through it. The README's "Model services" section has an example.
