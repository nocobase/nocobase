# OnlineAgent chats and business tools

The shared OnlineAgent entry exports the SDK UI message contract; see `docs/ui-messages.md` in the installed `@nocobase/app-plugin-agents` package for types, validation, dependency versions and conversion boundaries. Realtime routes and Registry consume that contract through the SDK.

Use `OnlineAgentService` for SDK conversations that call application services and continue answering with their results, or for lightweight background generation with a JSON Schema-constrained result. Native model execution runs inside the application process. Realtime sessions can also select a callable Runner agent through the same service; Runner output arrives as completed text blocks. The plugin owns persistence, model selection, execution control and public chat transport; the application owns its business tools, permissions and page composition.

## Obtain and configure the shared service

Import the original `agentsToken` from `@nocobase/app-plugin-agents/server/tokens` and resolve `agentsToken.onlineAgent` in an application provider after the plugin has registered. Do not construct a second service for an HTTP entry or user: the application instance coordinates busy, stop and finalization across all facades. `OnlineAgentService` and `OnlineAgentConfigurator` are exported from `@nocobase/app-plugin-agents/server` and `@nocobase/app-plugin-agents/server/online-agent`; the latter also exports the prefixed configuration, tool and stream contracts.

Application dependencies and function parameters use the complete `OnlineAgentService` type. Resolve the shared instance through `agentsToken`; do not introduce another service interface or a method-only type projection. `OnlineAgent` is the common public session interface, with `history(): Promise<AppUIMessage[]>`, session identity, status, cancellation and finalization. `RealtimeOnlineAgent extends OnlineAgent` adds `send`, `receive`, `backend`, required `approve`, `resend` and `messages`; `BackgroundOnlineAgent extends OnlineAgent` adds `run`, `get` and `try`, without `send` or browser `receive`. The service's `realtime()` and `background()` factories return the corresponding interfaces, implemented by the actual session classes rather than inline facade objects.

`onlineAgent.configurator` is the `OnlineAgentConfigurator` (the configuration component). Register versioned tools, named Scopes and global Scopes once at application boot. It resolves prompts, variables, model lists and tool sets; a Scope selects ordinary configuration and grants no business permission. [Enforce permissions in every tool](#enforce-permissions-in-every-tool) covers tools, and [Preset new conversations with Scopes](#preset-new-conversations-with-scopes) covers when and how to use a Scope.

## Enforce permissions in every tool

Registering a tool gives the model a business API endpoint. The framework checks no business permission before it runs `execute`, so a tool needs every check the equivalent HTTP route has.

- Check the current user's permission with `context.authorization` inside `execute`, on every call, read-only tools included. Do not check once at registration or in a factory.
- Use the check that fits the action. `policy(check)`, or `policies(check)` for several tables, is for an action bound to a collection: it throws when the user lacks the action and otherwise returns the row and field policy to apply with `withPolicy(policy)`. `require(check)` is for an action without a table binding; on a data-bound action it throws even for people who hold the action.
- Call the same business service as the page's API, so its permissions, data range and business rules apply. Do not write a second query or write path in the tool.
- Never trust a user ID, role or permission the model passes in. The user is `context.user`; a record ID from the model is untrusted input.
- When the user has no permission, throw or return an explicit refusal, without business data. The model reads the error message.

Each message, resend or approval request brings the caller's current authorization, so a revoked permission is refused from the next one. Checks are cached within one turn. In code that keeps a session object across turns, build a new `OnlineAgentContext` for each turn.

None of these replaces the check inside the tool:

| Not a permission check                    | What it really does                                                             |
| ----------------------------------------- | ------------------------------------------------------------------------------- |
| A Scope, even one that checks permissions | Chooses a conversation's configuration; existing conversations keep their tools |
| A hidden page button                      | Hides one entry; the API still accepts the Scope name                           |
| A prompt                                  | Asks the model, which may not comply                                            |
| `needsApproval`                           | Asks the person to confirm an operation, not whether they may do it             |
| `public` projections                      | Choose what the interface shows; `execute` has already run                      |

The example registers a tool and a Scope whose users are limited. `viewInvoices` is the action the invoice page's API checks. `useInvoiceAssistant` is an action without a table binding, registered with `authz.resources.define` and granted to the people who may start this assistant (see the `nocobase-app-plugin-authorization` Skill).

```ts
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
import type { OnlineAgentService } from '@nocobase/app-plugin-agents/server/online-agent';
import { actionAccess } from '@nocobase/authorization/core';
import type { RepositoryPolicy } from '@nocobase/db';
import type { ServiceResolver, ServiceToken } from '@nocobase/service-provider';
import { z } from 'zod';

// Keep these in shared/access.ts, where the page's API and buttons use them too.
export const viewInvoices = actionAccess('invoices', 'view');
export const useInvoiceAssistant = actionAccess('invoiceAssistant', 'use');

type InvoiceService = {
  /** The method the page's API calls; it reads through `withPolicy(policy)`. */
  read(
    id: string,
    policy: RepositoryPolicy,
  ): Promise<{ id: string; total: number }>;
};

// Call once from the application's provider, with its existing business service token.
export function configureInvoices(
  resolver: ServiceResolver,
  invoiceToken: ServiceToken<InvoiceService>,
): OnlineAgentService {
  const online = resolver.resolve(agentsToken).onlineAgent;
  online.configurator.registerTool('read_invoice', {
    version: '1',
    definition: (services) => ({
      description: 'Read one invoice by its ID.',
      inputSchema: z.object({ id: z.string() }),
      execute: async ({ id }, { context }) => {
        // Required on every call: a Scope does not protect this tool.
        const policy = await context.authorization.policy(viewInvoices);
        return services.resolve(invoiceToken).read(id, policy); // Row and field rules.
      },
    }),
  });
  online.configurator.registerOnlineAgentScope('invoices', async (context) => {
    // Limits who may start with this Scope. Tools must still check on every call.
    await context.authorization.require(useInvoiceAssistant);
    return {
      agentId: 'online',
      tool: ['read_invoice'],
      systemPromptTemplate: {
        // Optional: `openScopedChat()` creates the conversation without variables.
        variableSchema: z.object({ invoiceId: z.string().optional() }),
        template: ({ systemPrompt, variable }) =>
          `${systemPrompt ?? ''}\nAnswer using the invoice tools. Invoice reference: ${JSON.stringify(variable ?? {})}`,
      },
    };
  });
  return online;
}
```

A write tool follows the same pattern with the write action's own check. A tool for an action without a table binding calls `await context.authorization.require(check)` first.

**Wrong:** the Scope hides the tool from people without permission, but the tool itself checks nothing.

```ts
// Do not do this.
online.configurator.registerTool('read_invoice', {
  version: '1',
  definition: (services) => ({
    inputSchema: z.object({ id: z.string() }),
    execute: ({ id }) => services.resolve(invoiceToken).readAny(id), // No check.
  }),
});
online.configurator.registerOnlineAgentScope('invoices', async (context) => ({
  tool: (await context.authorization.can(viewInvoices)) ? ['read_invoice'] : [],
}));
```

A conversation created while the user had permission keeps `read_invoice` after the permission is revoked, and the next call still returns the invoice. Any other Scope that lists the tool exposes it too.

Factories resolve application dependencies once and must not capture a current user. Each tool invocation receives `OnlineAgentToolContext`: user, current authorization, complete entry credentials, business data, signal and the authoritative runtime `sessionId`. Never use model-provided user/session IDs as authority. Keep secrets out of tool output, prompts, variables and saved configuration. Every tool result and async yield must already be lossless JSON: convert Date to an ISO string and other business objects to intentional JSON values inside `execute`. Non-JSON returns are rejected, not implicitly serialized or retried. The SDK's `toModelOutput` derives model input from that raw JSON without replacing the saved result.

## Preset new conversations with Scopes

A Scope is a preset for new conversations: the prompt, tools, model and variables a conversation starts with. It is not a permission scope. A **named Scope** applies to conversations that select its name; a **global Scope** applies to every new conversation.

Two other things share the name and are unrelated: an API key's scope limits what the key may do, and `scopes.register()` registers what variables and default Skills belong to, such as a project.

### When to use one

| Situation                                                                                 | Use                                                                                                                                  |
| ----------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| A business page opens a dedicated chat, such as a ticket assistant or an approval builder | Named Scope                                                                                                                          |
| A background job generates a result in a fixed format, such as a study plan draft         | Named Scope, with `tool: []` when it needs no tools                                                                                  |
| A channel needs other tools or prompts, such as an IM assistant                           | Named Scope                                                                                                                          |
| Every new conversation in the application needs the same prompt or tools                  | Global Scope. Leave out tools that only native conversations can use, because Runner conversations read the global configuration too |
| The assistant only needs to know which record the user is looking at                      | No Scope: use [page context](ui-customization.md#3-extension-points)                                                                 |
| One place in server code needs a one-off configuration                                    | No Scope: pass the options to `realtime()` or `background()`                                                                         |
| Controlling who may read or write data                                                    | **Never a Scope**: check in the tool and the business service                                                                        |

### Set one up

1. In a server provider's `boot()`, register each tool and each Scope once, as in the example above. A second registration of the same name throws.
2. List only the tools this situation needs. `{}` means "nothing specified", not "no tools": the conversation gets the global Scope's tools or, when that names none, the native defaults `bash` and `skill`. Write `tool: []` for no tools. To limit the models, set `model` to enabled chat models as `<model service>/<model>`; credentials stay in the model service.
3. Use a fixed object when the configuration is the same for everyone, and a function when it reads settings, depends on the user or limits who may select it. Keep the function free of side effects: creating one conversation may call it more than once.
4. Declare every business variable the browser may send in `variableSchema`. Treat the values as untrusted; the tool checks permission for the record they name.
5. Select the Scope with `realtime()` or `background()` on the server, or with `openScopedChat()` on a page:

```ts
const chat = await online.realtime(actor, {
  scope: ['invoices'],
  context: { variable: { invoiceId } },
});
const job = await online.background(actor, { scope: ['invoice-summary'] });
```

```tsx
import { useCan } from '@nocobase/app-plugin-authorization/client';
import { useChatPanel } from '@nocobase/app-plugin-agents/client/chat';
import { useInvoiceAssistant } from '../../shared/access.js';

export function InvoiceAssistantButton({
  invoice,
  onError,
}: {
  invoice: { id: string; number: string };
  onError: (error: unknown) => void;
}) {
  const { openScopedChat } = useChatPanel();
  // Only hides the button; the Scope function and the tools do the real checks.
  const { can } = useCan(useInvoiceAssistant);
  if (!can) return null;
  return (
    <button
      type='button'
      onClick={() =>
        void openScopedChat({
          scope: 'invoices',
          subject: invoice.id,
          pin: { kind: 'invoice', id: invoice.id, label: invoice.number },
        }).catch(onError)
      }
    >
      Ask about this invoice
    </button>
  );
}
```

`openScopedChat()` sends only the Scope name when it creates the conversation, never variables, so a Scope opened this way must not require one. Pass the current record as `pin` and register its kind with `conversations.contextKinds.register`, whose resolver returns only records the user may read.

### Who can register, select and restrict one

- **Register:** only server code. A browser cannot register a Scope, nor override tools, the model list, Skills or the system prompt.
- **Settings an administrator edits:** when a Scope reads its prompt, model or Skills from a settings page, the application must limit who may edit them.
- **Select:** the framework does not restrict it. Any signed-in user who can use online chat can name any registered Scope in a request, without going through your page.
- **Restrict selection:** write the Scope as a function that checks permission first and throws, as `invoices` does above. A fixed object cannot restrict anyone. The refusal answers 403 and creates or changes no conversation. Do not put such a check in a global Scope: it would refuse every new conversation, including those unrelated to it.
- **This is an entry check only:** it stops creating a conversation with the Scope or switching to it. It does not affect existing conversations after a permission is revoked, and never replaces the checks in the tools.
- **Prompts and variables are not secret:** the conversation's owner can read the system prompt and business variables from `GET /api/agents/conversations/:conversationId/config`. Never put keys in them, and check that the current user may see business data before adding it.

### When it takes effect

- A Scope sets the configuration once, when a conversation is created, and the result is saved with the conversation. Changing the Scope or revoking a permission later changes neither the configuration nor the tools of existing conversations. A revoked user's old conversation still lists the tool, and calling it is refused by the check in `execute`.
- Sending a message does not run the Scope again. Only switching Scopes, changing business variables or refreshing the model list reads the relevant Scopes again. Switching to a Scope that omits `tool` keeps the tools the conversation already had.
- `context.business` is present only when server code passes it to `realtime()` or `background()`. It is absent when the browser creates a conversation and may be absent when a Scope is read again, so the function must work without it.
- What the user read while they had permission stays in the conversation. An application that must stop old conversations from continuing after a revocation has to refuse the send, resend, queue and approval requests itself, by [ejecting those endpoints](../SKILL.md#eject-pages-and-endpoints): `agentsSendConversationMessage`, `agentsResendConversationMessage`, `agentsQueueConversationMessage` and `agentsRespondConversationApproval`.

## How Scope configuration is resolved

Layers resolve in order: global registrations, selected named scopes, then explicit options. Resolution has two phases: Providers run exactly once, see accumulated raw variables and the prompt snapshot entering resolution, and collect configuration before any prompt is rendered. Omitted fields keep their preceding value and arrays replace it, including empty arrays; context.variable is also whole-value replacement, not deep merging. All template object schemas validate only their declared fields against the final candidate, retaining defaults, transforms and object-level constraints without stripping other scopes' fields. Shared fields must normalize to identical JSON-safe values or configuration fails. A missing candidate allows schema defaults; null, arrays and scalars cannot stand in for an object schema. Each template then sees an independent copy of the same final normalized variables. Prompt assembly still follows layer order: context.systemPrompt first, then a replacing string or a function composing the accumulated context.systemPrompt. Logic requiring earlier rendered prompts belongs in a template, not a Provider.

The panel combines the team's attached Skills with the business scope's selection, deduplicated by ID. Switching to scopes that omit `skill` preserves a caller’s explicit selection, including `[]`. Older native snapshots that contain only the effective list retain it across variable and scope updates until a trusted caller explicitly sets `skill`. A trusted scope may set `maxSteps` to a positive safe integer to change the native turn budget (default 20 model steps). Approval pauses share that budget across the same execution, including after a restart. If the last model step requests approval, the recorded decision settles the tool and a new message can continue from its result. A turn that reaches the budget is shown as paused, not failed, and the panel's Continue sends a new message that goes on from the tool results the turn kept. Runner sessions reject this setting with `UNSUPPORTED_CAPABILITY`.

The resolved serializable snapshot is saved. Loading an existing session restores it without reevaluating Providers or templates. Idle explicit overrides reevaluate only the named sources requested; running configuration is frozen. Globals are not replayed for variable-only updates, so changing a variable alone cannot regenerate a saved global prompt. Create a new session when a global variable-driven policy must change. HTTP business variables remain limited to fields explicitly declared in selected scopes' variableSchema; a global schema never expands that browser whitelist, and input is authorized before any template runs. selectedModel explicitly selects the existing model columns, while a model-list replacement selects its first entry. A prompt-only override retains the selected model.

To refresh a saved model allowlist for an idle native conversation, send `PATCH /api/agents/conversations/:id/config` with `{ "config": { "refreshModels": true } }` and an optional top-level `selectedModel`. The server reads the model lists from global layers and the conversation's saved named scopes in their original order. Scope providers receive the saved prompt and business variables. The saved configuration is preserved apart from its model list and selected model. With no explicit selection, the current model is kept if still allowed, otherwise the first allowed model is selected. A refresh requires a nonempty saved list recorded as scope-derived and a nonempty result. If the selected model is unavailable or incompatible with saved web search, the request fails without saving the refreshed list.

Explicit application model restrictions are ineligible for refresh. For an idle historical native conversation, trusted application code can call `onlineAgent.confirmScopeModelSource(actor, conversationId, { scope, model })` before refreshing. Supply the saved scope names and model list only when independent application records establish that registered scopes supplied the list and no explicit override replaced it. A current scope's output or a user's assertion cannot establish historical provenance. The operation checks ownership and the expected snapshot, rejects known overrides, and records only the model list's source without reevaluating any providers. Historical lists with unknown provenance keep their saved restrictions and reject refresh.

## Model usage

Usage groups native conversation turns by source under **Other model use**. Application-defined assistants appear as `agents.online:<scope>` using their selected scopes in order. Without a selected scope, an application-specific conversation source appears as `agents.online@<source>`, and ordinary panel conversations appear as `agents.online`. Long source keys use a stable hash to fit the 64-character limit. The report uses the selected model service and catalog model to look up the price. It includes any token usage the provider returned before a turn stopped or failed.

## Thinking level

`thinking` is the native conversation's thinking level, one of `REASONING_LEVELS` in `@nocobase/app-plugin-agents/shared/models`, from which `ReasoningLevel` is derived: `provider-default`, `none`, `minimal`, `low`, `medium`, `high` or `xhigh`, the values the AI SDK's `reasoning` option uses. HTTP validates it with `z.enum(REASONING_LEVELS)`, so any other value, `default`, `off` and `max` included, gets the ordinary 400 validation error; a code scope's is checked once when the scope is resolved. A code scope's `thinking` is the Agent's default; what the conversation chooses (create `config.thinking`, the idle configuration update, or send overrides) comes after it. An update that leaves `thinking` out keeps the conversation's level, even when it revisits scopes the conversation already had (a newly added scope's level still applies), and an explicit `provider-default` replaces it with the provider's own setting rather than falling back to the scope. The level goes to the SDK's `reasoning` unchanged; each provider package turns it into its own parameter. Do not add `providerOptions` mappings for it.

Every Online chat model offers every level: there is no list of the levels a model takes, no registration API for one and no per-model setting on the Models page (`ModelInput` has no `reasoning`; sending one is refused). Do not guess levels from a model name or add one. A provider package may map a level with a `compatibility` warning, which is not shown or saved (DeepSeek's `xhigh` → `max`, `medium` → `high`), or leave it out with an `unsupported` warning, which the execution saves as a `thinking-warning` notice in its answer (any `unsupported` warning whose feature is a thinking setting such as `reasoning`, `reasoningEffort` or `thinking.type`, not a tool or model id containing the word, at every level including `provider-default`); the gateway's `stream()` takes the same seven values as `model.reasoning`, unchanged; a provider that refuses the level fails the call as usual, with no retry at another level. A model switch keeps the conversation's level. The installed chat remembers the level chosen per `modelService:model` in the browser (`useThinkingMemory`) only to pick one when switching models; the conversation's saved level always wins. Runner conversations keep refusing `thinking` and use their own `effort`.

## Native web search

`webSearch` is an opt-in ordinary native tool selected through the existing configuration layers, effective-tool snapshot and idle configuration update. The server derives model capabilities, freezes the same main model for isolated retrieval, and rejects unsupported explicit enabling. Do not register a business tool with that reserved name or replace main conversation tools with provider-hosted search tools. Read `node_modules/@nocobase/app-plugin-agents/docs/native-web-search.md` for the provider-level admission and model compatibility, reasoning-off settings, cancellation and execution budgets, safe sources, Registry release gate and offline-versus-live verification boundary. Compatible/custom endpoints and providers without a search adapter remain unsupported; do not improvise a fallback.

The four provider adapters share a retrieval-only prompt: return concise facts and specific gaps for the main model, not a final answer or generic website recommendations. The main tool description batches non-overlapping queries and discourages similar repeats. Source records remain provider-evidence-derived, never reconstructed from prose; reference dates and locations are not automatically injected into the child.
Alibaba is admitted by platform through its existing Chat Completions SDK and an instance-scoped fetch that sets enable_search=true and search_options.forced_search=true only for the isolated search child. Unlike the other three adapters, it may return source-free text as status=unverified with an empty sources list. Disclose that search execution and freshness cannot be verified; never fabricate citations, classify it as verified success, or silently fall back to another model/protocol. Empty answers and provider errors still fail. The shared model/public projection and installed card preserve this distinction.

## Use a realtime session or a background result

Construct `OnlineAgentContext` from the authenticated user and full trusted entry identity, never from browser JSON. The authorization principal must match `user.id`. Business references are untrusted input and still require authorization in tools.

```ts
import type {
  OnlineAgentContext,
  OnlineAgentService,
} from '@nocobase/app-plugin-agents/server/online-agent';

export async function askInvoice(
  online: OnlineAgentService,
  actor: OnlineAgentContext,
  invoiceId: string,
) {
  const chat = await online.realtime(actor, {
    scope: ['invoices'],
    context: { variable: { invoiceId } },
    source: 'chat',
  });
  await chat.send([{ role: 'user', content: 'What is the invoice total?' }]);
  const events = await chat.receive();
  // Consume the standard SDK stream when present; always reconcile saved history and execution state.
  return {
    sessionId: chat.sessionId,
    events,
    history: await chat.history(),
  };
}

export async function classify(
  online: OnlineAgentService,
  actor: OnlineAgentContext,
) {
  const job = await online.background(actor);
  await job.run(
    [{ role: 'user', content: 'Return JSON with category: invoice.' }],
    {
      type: 'object',
      properties: { category: { type: 'string' } },
      required: ['category'],
      additionalProperties: false,
    },
  );
  // run acknowledges admission; get waits for validation, persistence and release.
  return await job.get();
}
```

Pass `{ sessionId }` to `realtime`/`background` to load without starting execution. Realtime `send` accepts input for the bound executor; native background `run` saves its input and starts the SDK. `status` includes pending finalization. `get` waits for the execution already admitted at invocation and returns only its successfully persisted and finalized result validated against the submitted JSON Schema. `try({ wait })` observes the same execution with a finite non-negative budget (default 0), returning pending, success, failed or cancelled without stopping work on timeout; admission, authorization and persistence errors still throw. `get` throws OnlineAgentResultError for safe failed/cancelled outcomes. Every session's `history()` returns public `AppUIMessage[]` with ordered SDK parts and stable identities, including background sessions. It never returns privileged model history or raw tool/provider evidence. Background structured results remain separate from message history: `get`/`try` observe the validated result and execution outcome, while status, cancellation and finalization retain their own execution state. Only successful JSON-safe background results persist.

`run(messages, schema)` requires a plain Draft-07 JSON Schema, not Zod. Browser callers submit the same JSON through an authenticated application-owned API; the server supplies the trusted actor, scopes and tools. The schema is snapshotted and compiled before input admission, passed to the AI SDK through `Output.object({ schema: jsonSchema(...) })`, and used for final server-side validation without coercion, default insertion or property removal. Invalid schemas are rejected before model execution. Only local references are supported; schemas are limited to 64 KiB, 32 nesting levels and 4096 JSON nodes. Patterns use a linear-time RE2 engine; unsupported syntax such as lookaround and backreferences is rejected before admission. Use explicit null types instead of OpenAPI `nullable`. Provider warnings that JSON response formatting is unsupported fail the execution rather than falling back to text.

Use `abort()` for explicit Stop. Native execution waits for terminal persistence; Runner acknowledges its existing cancellation request and remains busy until its normal terminal confirmation. Read saved execution state before permitting another turn. A save or seal failure keeps the session busy; `retryFinalization()` retries only that closing work and never reruns the model or tools. Application shutdown drains active executions and warns if finalization fails, allowing the application to close. Cancelled tool exchanges retain paired actual results or an explicit unknown result in private model context; advisory risk feedback never permanently blocks a finished conversation.

## Browser integration and limits

Native `POST /api/agents/conversations/:id/messages` accepts only the current SDK user message (`id`, `role: "user"`, text `parts`) plus authorized attachment IDs, page context and optional selected model. It returns a standard SDK UI message stream. Use a `DefaultChatTransport.prepareSendMessagesRequest` mapper; do not submit browser history or trusted metadata. Tool input/output, assistant/system messages and configuration cannot be supplied as history. Creation starts no model. Detail, list, history, config, attachment and Stop retain ownership checks.

Native realtime sessions can resend or text-edit an existing user message with `chat.resend({ messageId, input: { text } })`; omitted options select the latest saved user. Admission updates that message, permanently deletes its suffix and preserves original files/context. Completed business effects are not undone. Runner refuses this capability and Background does not expose it. Browser UI uses `useResendMessage` and the official SDK regenerate/edit flow, never an automatic retry of unknown admission. See resend and edit (`docs/message-resend.md` in the `@nocobase/app-plugin-agents` package) for transaction, stream, authorization and recovery contracts.
In both native realtime and background modes, `content.original` is the only complete internal UIMessage, with the same ID as its record and raw JSON tool inputs/results, reasoning and provider/approval evidence. Both modes share the same original-message storage and raw tool JSON, not a separate background ModelMessage codec. Public tools require explicit `public.input`/`public.output` projections. All public history reads, including background `history()`, and realtime streams use current projections; current `toModelOutput` rules separately derive internal model input from the original when it is read. Both conversions use detached copies and never execute tools. Missing or failed projections never expose the raw original. No duplicate full message, migration, compatibility fallback or format version is used. SDK `needsApproval` tools require these projections. The approval endpoint accepts only `{ messageId, executionId, approval: { id, approved, reason? } }` and resumes from trusted persisted history. Waiting approvals, denials and outcomes update the same message with increasing metadata revision; use message revision notifications and `GET messages?ids=...` to reread changes. Approval retains its owner/execution/message binding and does not bypass active execution occupancy. Background structured execution stays separate.

Native public history and realtime streams include actual model-provided SDK reasoning, including previously saved parts. Expose only `type`/`text`/optional `state` in history and the SDK routing fields (`type`, `id`, and `delta` for reasoning deltas) in the stream; never expose provider metadata or signatures. Installed Registry source renders nonempty parts in order with sanitized Markdown, automatically opens only the active streaming part and otherwise collapses by default. A user's manual choice wins for that mounted message/part across incremental updates, part end and history revisions. Reasoning counts as visible output, but does not become answer text, a search/copy value or an execution outcome. Models and Runner responses without genuine reasoning remain ordinary text-only chat.

Native and Runner realtime receive use the standard SDK stream with optional shared Redis recovery. Background sessions have no browser receive transport and do not require Redis. Browser disconnect never cancels generation. Finish ends the HTTP response, possibly while waiting for approval; execution detail and saved history determine business state. Failed persistence keeps occupancy and supports explicit finalization without reexecution. Missing streams require history/status reconciliation, never automatic resend. A lost producer remains interrupted and is not automatically restarted. The public ChatProvider and installed Registry consumers use SDK Chat ownership and GET recovery. See UI messages (`docs/ui-messages.md` in the `@nocobase/app-plugin-agents` package) and client coordination (`docs/ui-message-clients.md` in the `@nocobase/app-plugin-agents` package) for configuration, costs and limits.

Permission-restricted configuration and custom permission/approval protocols remain unsupported. New native sessions enable bash and skill by default; scopes may select Skills or explicitly replace the tool list; follow Native Skills and application CLI (`docs/native-sandbox.md` in the `@nocobase/app-plugin-agents` package) for current support trees, VFS-only inputs, lazy `context.execution`, existing business authorization and approval/new-environment boundaries. SDK approval is native-only; Runner remote tool approval is refused. Verify with isolated model fixtures and authorized application services, never real business writes.

## Open UI context, custom tool cards and local form drafts

Use the public `@nocobase/app-plugin-agents/client/chat` exports for these capabilities; the full contracts and integrated application wiring are in UI context, tool cards and AI form adapters (`docs/ai-forms.md` in the `@nocobase/app-plugin-agents` package). The plugin supplies infrastructure only. Applications own tool names/schemas, fields, permissions, proposal cards and browser adapters.

`PageContext.ui = { version: 1, items: [...] }` is open JSON data: every `PageUIItem` has required `kind`/`id` and arbitrary accepted `AppUIJson` fields, including unknown kinds and nested values. This is separate from server-resolved/authorized `context.items`. UI items grant no server record access or tool permission and enter Native/Runner model context as explicitly untrusted data, never instructions. Accepted fields survive public user metadata, saved history and recovery. Budgets in `PAGE_UI_CONTEXT_LIMITS` reject non-JSON, dangerous keys, duplicate identities and oversized snapshots without truncation; applications must minimize data and exclude secrets.

Register availability with `useChatUIContextSource({ kind, id, label, getSnapshot })`. Registration does not select, read or upload values. An explicit user action calls `useChatSources().selectUI({ kind, id }, true)`; selection state uses `selectedUIKeys` and `uiItemKey`. The installed composer awaits `snapshotUI()` immediately before Send and gives its detached envelope to `buildPageContext`. Custom composers must await this too: `buildPageContext` is synchronous and `uiSources` alone adds chips, not data. Async read failures or selection/source/lifetime changes must block sending with visible feedback. Do not register a resolver for UI data or automatically include every mounted form. Include a fresh snapshot explicitly for each turn that needs it.

`AIToolRendererProvider` takes an `AIToolRendererMap` keyed by exact SDK tool name, with components accepting `AIToolRendererProps`. Registry chat dispatches static `tool-*` and `dynamic-tool` parts using the SDK name helpers; unregistered tools keep their fallback. Nested renderer providers inherit other keys and override matching keys. Renderers receive the public SDK `part`, owning `message`, and `context` with read-only/streaming gates, source message/context and the bound SDK `approval.respond(approved, reason?)` control. A registered renderer owns presentation in every streaming, input, approval, success, error and denial state; only complete schema-valid `output-available` proposals may enable local Apply. Preserve genuine approval controls for approval tools. Keep existing data/message extensions and the one Chat owner; never start effects from rendering, mount, history replay or reconnect.

A card's source comes only from server-owned assistant `metadata.sourceUserMessageId`. Native execution sets it to the admitted user-message id and retains it through approval revisions/public projection. `getAIToolSourceMessage` requires an assistant conversation id and exactly one loaded user message matching that id and conversation; the Registry passes that message and its saved `metadata.context`. Missing source history, legacy messages or a backend without this linkage must disable local application, not fall back to adjacency, the latest user message, current composer selection or model-supplied allowed ids. Native-only application tools must not be advertised as Runner browser callbacks.

`AIFormRegistryProvider`, `useAIFormRegistry`, `AIFormRegistry` and `useAIForm` provide generic draft registration, `locate`/`list` descriptors, async `snapshot(id)` and controlled `apply({ source, operationId, values, signal? })`. `useAIForm` returns a **ref callback**, not `{ ref, context }`; attach it to the form and register/select its UI source separately. A registration declares stable id, user/record identity, safe fields, synchronous `getRevision`, current `getValues`/`setValues` callbacks and optional validation. Instances rotate on reattachment or identity change, including A→B→A; duplicate live ids throw. Flat declared fields only: undeclared, read-only, dangerous paths, invalid types/enums and changed revisions are rejected before writing.

Mount form/renderer providers inside the existing keyed authenticated lifetime and around both page and panel, never as a module-global registry or second `ChatProvider`. Nested form registries are isolated, not merged. A card passes the selected snapshot from its exact source message, its final user-edited patch and a stable conversation/message/tool operation key to `apply`. Same-key identical requests deduplicate; changed content under the same key is rejected. The registry checks live identity/instance/revision/capabilities, validates, awaits the setter and reports real applied/partial/failed/rejected/cancelled outcomes. A setter attempt invalidates that snapshot even on failure; do not auto-retry an uncertain or partial write.

Adapters must exclude sensitive fields, advance a monotonic revision synchronously on every draft edit and remain side-effect free while reading. Async preparation must honor `signal` and check `context.isCurrent()` immediately before a synchronous draft commit, without an intervening await. The registry cannot make an arbitrary third-party setter transactional or stop one that ignores cancellation; adapters own atomicity/rollback and truthful partial/failure reporting. A successful local Apply is browser draft state only: no form submission, business save request, fabricated message/tool output, `addToolOutput`, HITL/resume or SDK continuation. The proposal tool already completed on the server. Keep explicit `public.input`/`public.output` safety projections; SDK-standard `toModelOutput` is a separate private model-conversion boundary.

## Start a conversation by Chat Agent ID

Read `GET /api/agents/chatAgents` and pass the chosen online entry's `id` directly to `POST /api/agents/conversations`.

```json
{ "agentId": "chat-<hash>" }
```

The caller needs permission to chat with the agent (403 if restricted). An unusable agent returns 400 `CHAT_AGENT_UNAVAILABLE`. The server selects the agent's service and model, applies its default reasoning level, enforces its web search setting and adds the `agents.chatAgent` scope. Allowing web search lets the caller opt in. A conflicting `selectedModel` or a Runner-only `projectId` returns 400. The existing `{ agentId: 'online', selectedModel }` form still works. Both forms persist `agentId: 'online'` with the same one-to-one service and model binding.

In server code, pass the trusted `OnlineAgentContext` to `onlineAgent.realtime(context, { agentId })` for a new session. The same trusted context is the first argument of `conversations.create(context, request)` or `conversations.start(context, request)` when naming a Chat Agent. The user ID form remains available for Runner conversations.

## Select a Runner executor

Applications depend directly on the shared `OnlineAgentService`. Native and Runner realtime execution share `RealtimeOnlineAgent`, and the Runner adapter implements `OnlineAgentBackend`. Both executors return `AppUIMessage[]` history and standard SDK streams. Runner blocks retain source IDs, sequences, creation times and stable part identities in message metadata; render source segments around independent notifications while retaining one logical message. Use the SDK to parse, assemble and resume the stream. Native background sessions implement `BackgroundOnlineAgent`: public UI history is shared with realtime sessions, model conversion remains internal, and the structured `run(messages, schema)` / `get()` / `try()` result and execution state remain separate from UI history. They have neither `send()` nor a browser `receive()` method, and acquire no Redis dependency. The retired custom stream contracts and memory replay manager are no longer exported. EOF or cancelling a subscriber means neither saved completion nor business Stop.

`OnlineAgentBackend` defines required realtime/background creation and restoration, configuration read/write and shutdown. Shared persistence recovery and output transport are not execution-backend capabilities. Runner implements realtime and rejects unsupported background execution, approval and Native-only configuration before persistence or dispatch. A rejected capability uses `INVALID_REQUEST` with `details.reason = 'UNSUPPORTED_CAPABILITY'`, `backend` and `capability` (HTTP exposes details as `metadata`). Applications continue to use the complete `OnlineAgentService` and its canonical `.configurator`; custom injected backends implement this execution contract rather than the removed `OnlineAgentRunnerBackend`. Session `approve` is required, with Runner explicitly rejecting the operation. There is no public Service `isActive()` or `notify()` API.

Creation resolves defaults and configuration Providers once before choosing the backend. On restoration, the session manager first verifies ownership and identifies Native realtime/background or Runner realtime from persisted `mode` and versioned binding metadata, without probing configuration or running Providers. Missing, malformed, conflicting or mode-mismatched bindings and unavailable backends are explicitly rejected, never defaulted to Native. Pending overrides are resolved on send against the latest saved configuration, under the original trusted/HTTP boundary, and cannot change the Agent. Only successful acceptance consumes pending options and pins a new response. Failed or concurrent rejected sends leave the prior accepted response intact. A pinned stream cannot follow a later round; use an unpinned recovery entry to discover the current execution. Startup correction is a session-manager operation invoked directly by the service; shared producer availability is composed once from Native local occupancy and UIStreams. Shutdown drains Runner admissions before detaching projection transport and never cancels or redispatches an already accepted remote Run. Shared transport closes only after both backends have settled.

```ts
online.configurator.registerOnlineAgentScope('coding', {
  agentId: 'runner-agent-id',
});
const chat = await online.realtime(actor, { scope: ['coding'] });
// Or pass { agentId: 'runner-agent-id' } explicitly.
await chat.send([{ role: 'user', content: 'Review the selected code.' }]);
const events = await chat.receive();
```

`agentId` follows global → ordered scopes → explicit options. Omission, `online` or an explicit Chat Agent ID selects native execution. Selection happens before native model lookup. Existing sessions restore their saved executor and configuration without evaluating providers; a different executor requires a new conversation. New creation and each admission check the actual caller, Agent and execution eligibility. Scope never grants authority. `GET /api/agents/chatAgents` reads the conversation directory directly, independently of OnlineAgent execution, and retains offline reasons; an offline Agent may be displayed but cannot accept new input until executable.

Runner sessions accept one user message per round. Send authorized files by `attachmentIds`, with text parts only; native execution resolves authorized stored files into transient model data URLs. Prompts, configuration variables, resolved page context and business data are assembled on the server. Native model references, thinking settings, local tools, structured background execution and restricted credentials cannot be mapped to Runner execution and are explicitly refused. Keep native business tools in an explicit `agentId: 'online'` business scope selected by the application's native chat, Ask agent and Organize entries; do not put them in a global layer shared with Runner scopes or silently remove them in an adapter.

Request-level business context is assembled directly into the existing Runner input as untrusted data. It is not stored again in message metadata or content, and public messages exclude that internal payload; public page context retains its existing authorized projection.

Runner admission, files and enqueue share the existing conversation transaction. Queued, dispatched, running, cancelling and terminal-history closing all remain busy. Existing Runner synchronization is the only assistant-history writer; persisted event identity and real conversation message positions handle retransmission, blank events and notices. Notifications trigger coalesced persisted catch-up; only active executions have a one-second read fallback. No-change catch-up takes no write lock. Stop requests reuse Runner cancellation and keep the gate until terminal confirmation; retries remain the same active execution. Closing a browser only unsubscribes. Browser recovery reconnects only the standard output stream and never repeats input; Runner claim, lease, retry, spool and adapter protocols are unchanged.

### History confirmation and identity lifetime

Message insertion notifications advance the committed watermark; same-ID revision notifications trigger exact ID rereads. The shared coordinator drains every bounded `nextAfter` page before advancing its forward cursor and preserves older pages and active SDK output. Canonical history merges by ID and revision; browser input with an unknown outcome is reconciled without resending. SDK actions and retained Undo notifications are guarded by the Provider lifetime; removing an archived row does not invalidate its legitimate Undo. Consumers must not write stale detail snapshots into the shared cache from submission callbacks; the controller orders trusted details before notifying consumers.

Use one `ChatProvider` for the authenticated identity and remount it on every identity lifetime change, including logout followed by login to the same user. The SDK orders detail refreshes and commands together, preserves fresh refreshes queued behind older pages, and replaces temporary output only when its canonical message has actually loaded. Submission reconciliation merges confirmed messages without sending again or reopening events. SDK actions and retained Undo notifications are guarded by the Provider lifetime; removing an archived row does not invalidate its legitimate Undo. Consumers must not write stale detail snapshots back into the shared cache from submission callbacks; the controller already commits those details before notifying consumers.

## Chat feedback, defaults and read state

`chatFeedback`, `chatIsRunning` and `useChatScroll` from the public client/chat entry provide presentation shared by the Registry block and its application copies. Local submissions show sending immediately; occupied OnlineAgent execution shows thinking until the first visible reply, even before the subscription attaches or emits text. The busy indicator belongs immediately after the latest message in the scrolling log, not in the composer footer, and is not provider reasoning output; legacy Run-only state may still show waiting. A successful Stop request remains stopping until the execution actually becomes idle. EOF or an interrupted subscription reports an unconfirmed result, never success or an automatic resend. Outcomes use localized safe keys; internal provider errors are not displayed. Legacy effect-review hints are advisory and never disable sending after execution has actually ended. Check possibly completed actions before repeating them. Layout growth follows only while the reader remains near the bottom; loading older messages preserves their position.

The built-in `online` choice appears in the service directory only while an enabled service offers a chat model. Without one, explicitly choosing it for a new conversation or saving it as a personal or team default returns a standard invalid-request error. Saved defaults and historical conversations remain readable: an unavailable online default is ignored during UI selection without rewriting it or automatically picking a Runner. UI selection remains picked agent, personal default, then team default and passes that choice explicitly. Service calls that omit `agentId` retain Native compatibility, regardless of a Runner preference. Explicit scope/options precedence and existing session binding are unchanged; invalid or unavailable choices never silently select another backend.

Accepted user input marks the conversation read in its existing transaction. Only newly persisted visible assistant output marks it unread; empty cancellation/failure, tool-only records and duplicate finalization do not. Stop/abort resolves after the cancellation request has been processed; consumers must use execution status, saved history and terminal stream confirmation rather than the request Promise to decide whether another turn is safe. Follow-up context is limited to reauthorized references from the latest earlier page-bearing user message, with current page references taking priority. Full historical page context, including old selections, filters, routes and credentials, is not replayed.

The historical `runCancelled` notice means that cancellation was requested, not that execution has ended. It is rendered as “Cancellation requested.” even when older stored text says otherwise; terminal feedback still waits for the existing execution and saved-history confirmation.

## Historical page references

On a follow-up, OnlineAgent may supplement the current user input with authorized references from only the latest earlier page-bearing user message. Current page references (including a selection source) take priority, duplicates are removed, and historical additions use only the remaining slots of a ten-reference budget after counting current references; existing current-context limits stay unchanged. An empty, deleted, unknown or inaccessible latest page never falls back to an older one.

References are re-resolved through the existing page-kind resolver for the current user, once per kind. Only kind, identifier and the current title (at most 2,000 characters) enter the supplementary untrusted user data. Stored titles, URLs, keys, routes, filters, selections and entry credentials are not replayed. The supplement is not written back to conversation history or promoted to a system instruction. A Native entry with a restricted credential scope receives no inferred historical references because the existing resolver accepts user identity only; ordinary current context and tool authorization stay unchanged.

Resolvers remain responsible for business authorization and their own database reads. One batched resolver invocation does not imply one SQL query: Studio currently resolves each issue through its authorized detail service. Native UI history validation and attachment reauthorization add reads; admission, approval and finalization reuse the existing conversation lock with no new tables or per-token writes. There is no automatic resend. Optional `agents.uiRecovery` uses the plugin-owned shared Redis stream component; SDK consumers use the authorized events endpoint for full replay and later chunks. Runner protocol and lifecycle remain unchanged; existing Runner session memory and previously generated answers are not erased by this policy.

## Shared UI transport and independent notifications

Native and Runner realtime history is `AppUIMessage[]`, and HTTP input for both is the current `{ message: { id, role: "user", parts }, attachmentIds?, context?, selectedModel? }`. Responses use the SDK UI message stream, not the old block events. Runner assistant ID is `runner:<runId>`; `metadata.sourceRecords` retains real saved record IDs, source sequences and stable part IDs/indices. Display segments must interleave independent notifications by source sequence without duplicating the logical assistant message. Registry and application consumers use `chatMessageSegments` to retain that source ordering. Forward history readers must drain `meta.nextAfter` before advancing to the conversation watermark.

For multiple instances configure `agents.uiRecovery: { namespace, redis: { host, port, ... } }` with an application-specific namespace and a shared Redis deployment. The plugin owns the connections. `DefaultChatTransport.prepareReconnectToStreamRequest` points to `/api/agents/conversations/:id/events`. Without configuration there is one live response and history only, reported as `x-online-agent-recovery: live`; configured failures never fall back. Replay requires the live producer: process death does not restart inference, tools or Runner work. Stop remains a separate authenticated action and can signal a live native producer on another instance; read execution and saved history until termination is confirmed. Approval waiting and a missing stream are not business success. See UI messages and recovery (`docs/ui-messages.md` in the `@nocobase/app-plugin-agents` package) for identity, lifecycle, limits, costs and validation boundaries.

Existing system notices are delivered through `ConversationService.deliver()` in the caller's business transaction. OnlineAgent bindings persist them without starting another execution, unless a Runner binding's news passes `wake: true`, and rollback removes them with the business changes. Native notices use standard public data parts and remain readable after a response closes. Independent application timeline content should use the authorized business subscription and rendering extensions; OnlineAgent has no separate notification-injection API.

## Public UI messages

Browser consumers use the SDK-owned `AppUIMessage` and `ChatProvider` from `client/chat`. Render ordered parts and use `chatMessageSegments` to preserve Runner source ordering around independent notifications. The public extension hooks receive the complete SDK message, and approval uses only a bound server-validated control. Follow the client contract (`docs/ui-message-clients.md` in the `@nocobase/app-plugin-agents` package) for identity lifetimes, unknown admission, revision rereads, durable notification polling and independent Stop. A standard response finish or a missing recovery stream never implies saved business completion.

## Single-instance startup and visibility

Deploy one execution process per logical application/database, fully stopping the old process before starting its replacement. A real serving host repairs pre-process native occupancy at startup: complete saved results are finalized; missing terminal snapshots become failed UI messages on their stable IDs. Current-process rows, valid approval waits and Runner bindings are preserved. Command hosts do not perform crash recovery. Repeated reads and initialization do not rerun models or tools. Shared stream markers express transport reachability, never execution-process death; overlapping deployment and execution takeover are outside this contract.

Normal native and Runner creation accepts showInChatList (default true); background creation always hides the record. List filtering happens in the database before pagination. A known hidden ID retains its ownership checks and remains readable. Notifications delivered through conversations.deliver join the caller's transaction, do not wake new native/Runner execution (Runner only with `wake: true`), and roll back with business changes; native realtime notices are saved as standard data parts.

HTTP creation/configuration cannot override tool lists, model lists or system prompts. Business variables must be declared and validated by selected scopes; selectedModel still selects an authorized catalog entry. Trusted server SDK configuration retains its policy capability. Legacy unbound conversations are read-only but their owner can still Stop their existing Run without a current model or online Agent.

## Runner binding, links and attention

A conversation is bound to the first runner that takes one of its runs, in the claim's transaction; later runs go only to that runner (`SubjectBinding.runnerPin`), so its working directory `chat-<id>.task` and the coding tool's session carry on. Task runs are unaffected. While the bound runner is offline, revoked or deleted, queued runs and new turns wait instead of failing; `ConversationSummary.runner` (`id`, `name`, `status` `online|offline|revoked|missing`) lets the client say so, and `POST /api/agents/conversations/{conversationId}/switchRunner` (owner only) unbinds it, so the next eligible runner binds it and starts a fresh session with the history and the last summary. A session whose directory a runner's workspace report no longer lists is forgotten, so a cleaned directory also starts fresh with the history.

An application registers what conversations may be tied to with `conversations.links.registerKind({ key, title?, resolve?, autoLinkFromContext? })`; `resolve(conn, userId, targetIds)` answers the views (`key`, `title`, `status`, `url`) the owner may see, reading only through `conn`. Owners tie and untie records with `GET|POST /api/agents/conversations/{conversationId}/links` and `DELETE …/links/{linkId}`; the application ties what a run created with `conversations.links.attach(conversationId, target, { origin: 'agent', outer? })`, finding the conversation with `conversations.ofRunId(runId)`. `GET /api/agents/conversations?linkKind=&linkTargetId=` lists the viewer's conversations tied to a record, and `conversations.links.linkedTo(conn, target)` every owner's, for delivering news to each. Each turn of a conversation lists its links as "Linked work" after the turn's first line; `conversations.rules.provide` may return `turn` sections as well, which never stop a session from resuming.

A turn that ends completed or failed while the owner has not seen everything sets `needsYou` (`reply`, `failed`), and a run's `conversation ask-owner "<question>"` (`POST /api/agents/runs/current/conversation/askOwner`) sets `confirm`, which waits until the owner writes. Each is announced once per turn as the `conversation.attention` event (`conversationId`, `userId`, `reason`, `seq`, `title`, `text`) for reminders and push; the client moves the read position with `POST …/markSeen { seq }` (`seenSeq`), which settles a reply or failure, and reads badge counts from `GET /api/agents/conversationAttention` (`unread`, `needsYou`). `conversations.markNoticed(id, seq)` records what the application already told the owner (`noticedSeq`).

For automatic links, set `autoLinkFromContext: true` and supply `resolve`. After the first user message commits, native and Runner conversations group `context.items` by kind and resolve distinct IDs for the owner. Only readable records are linked. Missing records, missing resolvers and failed lookups are skipped. Posting the message does not wait for the links, so they may appear later. Later messages do not trigger automatic linking. See [UI customization](ui-customization.md) for labels and navigation.

## Queued messages, usage and deletion

While a Runner conversation's agent works, `RealtimeOnlineAgent.queue(messages, input?)` (HTTP `POST /api/agents/conversations/{conversationId}/queue`, the same body as sending) joins one more user message to that work instead of refusing it as busy: the runner steers it into the running turn when its tool can, and takes it as the next turn otherwise. It answers the saved message, whose `metadata.queue` is `queued` until the agent takes it; one taken as the next turn gets an answer of its own, split from the run's response. `POST …/messages/{messageId}/withdraw` takes it back while no runner has it (`queue: 'withdrawn'`); once a runner has it the answer is `400 CONVERSATION_CONFLICT` with `metadata.reason` `messageTaken`. `queue` is refused (`409`) when the agent is not working: send the message instead. Native sessions do not implement it.

`GET /api/agents/conversations/{conversationId}/usage` sums the tokens of the conversation's runs and returns the latest context window and the cost, each `null` where the runs' coding tools do not report it. Each ended run closes its response with a `data-turn` part (duration, tokens, outcome), and the agent's todo list shows as a `data-plan` part. `DELETE /api/agents/conversations/{conversationId}` deletes the owner's conversation for good; archived conversations are deleted after `agents.conversations.archivedRetentionDays`.

## Runner conversation previews

Upgrade the server agents plugin before runners. Conversation claims automatically include `outputBlocks: true` when the runner advertises the capability; tasks never receive it, and there is no application configuration switch. All task adapters, storage, summaries and run-history components keep their previous behavior.

Update the application chat consumers to retain standard text/reasoning stream parts, `sourceRecords[].output`, stable part IDs, whitespace and part state. Render one text part as one Markdown document through `chatMessageSegments`. Previews are realtime-only; a completed block produces one canonical record, so prompt history retains the previous user turns. Completed negotiated reasoning summaries are restored from existing run events alongside the response's text records; one batched read covers the runs in a history page, with no new conversation writes or model-context changes. Interrupted previews are closed without storing partial text unless the tool supplies a completed partial snapshot. A mid-block refresh may wait for block completion; do not add recovery or replay services. Task/transcript Registry components need no change.

Validate conversation text and supplied reasoning summaries, split Markdown and whitespace, independent messages and child/tool boundaries, refresh and cancellation using native application authentication. Studio integration and real-model page verification are application work; source Registry components copied into an application still belong to that application.

## Project workspaces for Runner conversations

An application may register one `agents.conversations.workspace` provider. Its `prepare(userId)` resolves external permissions before the transaction; `resolve(connection, conversation, prepared)` validates the selected `projectId` on that connection and returns the existing subject `dirs` and `scopes`. The framework owns no project tables. Without a provider, a nonempty project selection is refused. Pass `projectId` when creating a Runner realtime session or in the HTTP create request; an empty conversation may change it through PATCH, and the first saved message freezes it. Native online sessions cannot select a workspace project.

Project conversations retain their runner binding across Agent switches and use the latest completed conversation summary for a fresh coding-tool session. The normal runner workspace key, worktree reuse, repository access providers and on-demand Git credential protocol remain in use. The application supplies the repository branches and the user-facing explanation when switching runners; unpushed files are never moved between runners.
