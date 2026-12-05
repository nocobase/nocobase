# Agents

Agents are defined in config.yml's `agents.agents` section (`chat: { service, model }` for a Chat Agent, `coding: { tool, model }` for a Coding Agent) and are read-only in the UI and over HTTP; restart every instance after changing them. Services and agents an earlier version stored keep working, read-only, while `agents.legacyDatabase` is true. `docs/agents-config.md`, `docs/chat-agents.md` and `docs/runner-agents.md` in the package are the reference.

## Enabling agents

- Name a Coding Agent in `agents.agents.<key>` with `coding: { tool, model }` and `description` (what it is good at — the project manager hands it work by this; required while it is enabled), optionally `effort`, `permissionMode` (`plan`, `acceptEdits` or `bypass`), `chatRoles` and `enabled`. At start it is written to `agAgents` (`definedBy: 'config'`), each change with a new revision in its history; one the configuration no longer names is disabled.
- `PATCH /api/agents/:agentId` and `POST /api/agents/runnerAgents` answer 400 `READ_ONLY`. A problem in an entry (unknown tool or service, missing description, unsupported effort) skips it with a warning on start and on the Agent page (`GET /api/agents/configStatus`, `agent config-status`). `AGENT_MANAGED`: an App's own agent is changed through the App.
- Disabling an agent withdraws its queued runs and announces `agent.removed` (`reason` `disabled`); the App lets go of the work it gave the agent. Work for an agent that is not enabled is refused with `AGENT_NOT_ENABLED`.
- Anyone signed in reads the agents (`GET /api/agents`, `agent list-all`); `GET /api/agents/agentNames` names every agent there has been, for runs that name a removed one.

## Available models

The page defaults to enabled agents, with “Disabled” to show the disabled ones. The models runtimes report are computed live (`GET /api/agents/availableModels`); the Agent page's “Reported models” lists them by tool, marks those an agent already uses and copies any other as a `coding` snippet to paste into config.yml. While the configuration names no agent, the application’s recommended combinations are still added when reported.

## Where an agent can run

`GET /api/agents` answers, per caller, how many team and personal runners online have the agent's tool signed in with its model, whether only personal runners have it (`personalOnly`: they take their owners' work only), and `unusable`, why the caller's work cannot start now: `disabled`, `unreported` (no runner reported it for 14 days), `notConfigured`, `noRunner` or `othersPersonal`. The roster (`GET /api/agents/available`, `agent list`, `Agents.roster`) lists the enabled agents reported recently with whether each would take the caller's work now. A run that fails `modelUnavailable` marks that tool and model unavailable on its runner until the runner reports the tool's models differently.

## The App's own agents and defaults

- `agents.ensureSystem(input)` keeps an agent of the App's own, such as a project manager: fixed id, name, description, instructions, business actions and the tools and models it runs with. Call it at boot; it creates the agent the first time and writes changes after.
- `agents.setDefaults(provider)` gives every discovered agent the App's instructions and business actions; call `agents.applyDefaults()` after the provider changes so agents discovered earlier get them too. Without a provider, business actions marked `defaultOn` apply; with neither a catalog nor a gate of the App's own, they are the actions plugins register with `agentDefault`, and an agent acts only within the waking person's roles.
- The team default Agent is `agents.defaultAgent` (an `agents.agents` key). There is no system default chat model: a conversation started without a model uses the team default Agent's model, else the first enabled chat model.

## Upgrading from configured agents

The `202610240020_ag_runner_agents` migration removes every agent an earlier version kept, online agents included: their rows stay disabled with `deletedAt` so history still names them, their queued runs are cancelled, their pending run requests withdrawn, and default chat agents cleared. After upgrading, wait for runners to report (or restart them), add agents from Available models, and set the system default chat agent again.

The retirement migration preserves all referenced legacy records as disabled, including records with only a creation audit. Only unreferenced runner records are deleted. This data change is irreversible; deployment rollback leaves the cleanup in place. See `docs/retire-pending-runner-agents.md` for the read-only operator preflight and custom-reference boundary.
