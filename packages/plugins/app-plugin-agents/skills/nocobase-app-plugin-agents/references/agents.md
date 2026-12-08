# Agents

The Agent page lists two kinds in one table. A **Chat Agent** is one chat model of one model service: it answers in the chat panel, needs no runtime, and has no project working directory. A **Coding Agent** is a coding tool and model that runtimes report. An agent's kind never changes; to use another model, add another agent. `docs/chat-agents.md` and `docs/runner-agents.md` in the package and the README's "What it does" (Agents) and "Model services" are the reference.

## Chat Agents

- The chat panel's online chats answer only through a Chat Agent the person may chat with. A model service with chat models but no Chat Agent gives the panel nothing to chat with: creating a conversation answers 400 `NO_CHAT_AGENT`. An App that sets up its services through the API or a script (seeds, tests, provisioning) must add the Chat Agents too, with `POST /api/agents/chatAgents` (`agent create-chat --input <file>`, `agents.agents` manage): `{ modelService, agents: [{ model, description?, effort?, chatRoles?, enabled? }] }`, one entry per chat model of an enabled service. It answers 400 `SERVICE_UNAVAILABLE`, `MODEL_UNAVAILABLE`, `MODEL_DUPLICATE` or `AGENT_EXISTS`. Saving a service with `addChatAgents: true` adds them as well; see [Model services](model-services.md#chat-agents-when-a-service-is-saved).
- Its id is fixed by the service and model, so a service and model have at most one Chat Agent; the same model in two services is two agents.
- Edit it with `PATCH /api/agents/:agentId`: name (empty restores `<service title> · <model label>`), description, reasoning level, web search, `chatRoles` and enabled state; its model cannot change. A field its kind lacks answers `FIELD_UNSUPPORTED`. A disabled Chat Agent stays listed and is enabled again from its row menu, or by checking it again in Add agent.
- Delete it with `DELETE /api/agents/:agentId` (`agent remove`); refused with `AGENT_TEAM_DEFAULT` while it is the team default. Its conversations stay readable, but sending, queueing, resending and switching model in them answer 400 `CHAT_AGENT_UNAVAILABLE`. Adding the same model again restores the agent under the same id. Coding Agents are never deleted, only disabled.
- Add agent is one drawer for both kinds: checking a model adds an enabled agent named `source · model` with default settings. Who manages model services may also add a chat model by its ID there. The flow and its permissions are in `docs/chat-agents.md` ("Adding and editing").

## Enabling Coding Agents

- Someone who manages agents (`agents.agents` manage) adds one with `POST /api/agents/runnerAgents` (`agent create`), optionally with what it is good at and its default reasoning effort. The Add agent drawer fills the description from the application's `modelDescriptions`, else the catalog's suggestion, and leaves it empty when neither knows the model.
- Every change names the agent's revision (`expectedRevision`); `REVISION_CONFLICT` means someone changed it since, so read it again. What it is good at (`--good-at`) is optional. `EFFORT_UNSUPPORTED`: the tool does not take that effort. `AGENT_MANAGED`: an App's own agent is changed through the App.
- Disabling an agent withdraws its queued runs and announces `agent.removed` (`reason` `disabled`); the App lets go of the work it gave the agent. Work for an agent that is not enabled is refused with `AGENT_NOT_ENABLED`.
- Anyone signed in reads the agents (`GET /api/agents`, `agent list-all`); `GET /api/agents/agentNames` names every agent there has been, for runs that name a removed one.

## Available models

The agent list opens on Enabled. To re-enable an agent, open Disabled and choose Enable from its row menu. Available models are computed live, grouped by tool and searchable. “Added” means an enabled or disabled runner agent exists. Adding enables directly; adding the same combination again returns `AGENT_EXISTS`. The old discovery ignore/restore and cleanup routes and commands have been removed.

## Where an agent can run

For a Chat Agent, `GET /api/agents` answers `unusable` as `disabled`, `serviceUnavailable` (with `serviceProblem`: `gone`, `off` or `noKey`) or `modelUnavailable`; see [Verification and troubleshooting](verification-and-troubleshooting.md#unavailable-now-on-the-agent-page). For a Coding Agent, it answers, per caller, how many team and personal runners online have the agent's tool signed in with its model, whether only personal runners have it (`personalOnly`: they take their owners' work only), and `unusable`, why the caller's work cannot start now: `disabled`, `unreported` (no runner reported it for 14 days), `notConfigured`, `noRunner` or `othersPersonal`. The roster (`GET /api/agents/available`, `agent list`, `Agents.roster`) lists the enabled agents reported recently with whether each would take the caller's work now. A run that fails `modelUnavailable` marks that tool and model unavailable on its runner until the runner reports the tool's models differently.

## The App's own agents and defaults

- `agents.ensureSystem(input)` keeps an agent of the App's own, such as a project manager: fixed id, name, description, instructions, business actions and the tools and models it runs with. Call it at boot; it creates the agent the first time and writes changes after.
- `agents.setDefaults(provider)` gives every discovered agent the App's instructions and business actions; call `agents.applyDefaults()` after the provider changes so agents discovered earlier get them too. Without a provider, business actions marked `defaultOn` apply; with neither a catalog nor a gate of the App's own, they are the actions plugins register with `agentDefault`, and an agent acts only within the waking person's roles.
- The system default chat agent is the App's to set (`PATCH /api/agents/chatSettings`); upgrading clears it along with every agent an earlier version kept.

## Upgrading

Migration `202612020001_ag_chat_agents` adds an enabled Chat Agent, open to all members, for each chat model of each enabled model service, named `<service title> · <model label>`. Existing conversations are not rewritten; each is matched to its Chat Agent by the service and model it stored. Chat models of services that were off during the upgrade get no agent; add them afterwards.

## Upgrading from configured agents

The `202610240020_ag_runner_agents` migration removes every agent an earlier version kept, online agents included: their rows stay disabled with `deletedAt` so history still names them, their queued runs are cancelled, their pending run requests withdrawn, and default chat agents cleared. After upgrading, wait for runners to report (or restart them), add agents from Available models, and set the system default chat agent again.

The retirement migration preserves all referenced legacy records as disabled, including records with only a creation audit. Only unreferenced runner records are deleted. This data change is irreversible; deployment rollback leaves the cleanup in place. See `docs/retire-pending-runner-agents.md` for the read-only operator preflight and custom-reference boundary.
