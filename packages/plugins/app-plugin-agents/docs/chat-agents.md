# Chat Agents and Coding Agents

The Agent page lists two kinds of agent in one table.

- A **Chat Agent** is one chat model of one model service (`agAgents` row with `source: 'service'`, `modelEntries[0] = { modelService, model, effort, webSearch }`). Its id is fixed by the service and model (`chatAgentId()`), so a service and model have at most one; the same model offered by two services is two agents. It needs no runtime: it answers questions, looks up data and takes business actions within the permissions of the person chatting, and may run scripts in its sandbox, but it has no project working directory.
- A **Coding Agent** is a coding tool and model runtimes report (`source: 'runner'`), unchanged: it reads and writes files, runs commands and runs tests in a project working directory.

The source of an agent never changes; to use another model, add another agent.

## Adding and editing

`POST /api/agents/chatAgents` (`agents.agents` manage) adds a Chat Agent for each listed chat model of an enabled service, each with an optional description, reasoning level, the roles that may chat with it and whether it starts enabled. It answers 400 `SERVICE_UNAVAILABLE`, `MODEL_UNAVAILABLE` (not one of the service's chat models), `MODEL_DUPLICATE` or `AGENT_EXISTS`. A deleted Chat Agent is added again under the same id.

`PATCH /api/agents/:agentId` edits a Chat Agent's name (empty restores `<service title> · <model label>`), description, reasoning level, web search, who may chat with it and enabled state, and a Coding Agent's permission level (`permissionMode`: `plan`, `acceptEdits` or `bypass`, stored in its tool policy). A field the agent's kind lacks answers 400 `FIELD_UNSUPPORTED`. `DELETE /api/agents/:agentId` removes a Chat Agent (soft delete; 400 `AGENT_TEAM_DEFAULT` while it is the team default); a Coding Agent is disabled instead.

A Chat Agent is unusable (`AgentView.unusable`) when disabled, when its service is missing, disabled or lacks a key its provider needs (`serviceUnavailable`), or when the service no longer offers the model as a chat model (`modelUnavailable`).

“Add agent” is one drawer for both kinds: the type comes first, then an accordion of where models come from — each model service (Chat Agent) or coding tool (Coding Agent) with models to add, then “Unavailable now” (a service without an API key or turned off, a tool that needs sign-in, is too old or failed detection, each with its fix in place), “Added” (the agents already added, each opening its settings) and a form that adds a model service or connects a runtime in place. Only one section is open at a time; a search opens every source with a match. Checking models is all it takes: each becomes an agent named “source · model”, enabled at once, with the model default reasoning effort, open to all members, web search on for a Chat Agent and the Edit code permission for a Coding Agent. What it is good at is optional: it is filled from the application’s `modelDescriptions`, else the model catalog’s suggestion, and left empty otherwise. A chat model the service did not offer yet is turned on in the service when its agent is added. Who manages model services may also add a chat model by its ID, below a service’s models or from a search that matched nothing; a service whose provider lists no models opens that input at once. A provider that offers no model list at all is connected from the drawer through one model ID that must answer with the key; nothing is saved when it does not. Only the new IDs are sent (`addModels` on `PATCH /api/agents/services/:serviceName`), merged by the server into what the service offers when it updates, so two people adding different models both keep theirs. The ID joins the service’s models only when it is checked and its agent added, so the server needs `agents.services` manage for it, as for any change to a service: it refuses a Chat Agent for a model the service does not offer. The settings sheet is one page for both kinds. The team default Agent is no longer set on the Agent page; a saved team default keeps working.

## In the chat panel

The panel's online chats (`source: 'panel'`) answer only through a Chat Agent the person may chat with. `GET /api/agents/models?kind=chat&chatAgents=true` lists the models of those agents, each labelled with the agent's name and carrying `agent: { id, description, effort, webSearch }`; the panel shows them as one flat list of names, without a thinking level to choose.

Creating a panel conversation takes the selected model's Chat Agent (400 `CHAT_AGENT_UNAVAILABLE` when it is not usable), or with none selected the agent of the system default chat model, else the first usable one (400 `NO_CHAT_AGENT` when there is none, `No enabled chat model is configured.` when there is no chat model at all). The agent sets the conversation's model, its thinking level (unless the request names one), turns web search off when the agent does not allow it, and adds the `agents.chatAgent` scope, which loads the team's default skills into the sandbox. That scope is left out of model usage sources, so usage stays `agents.online`.

Sending, queueing, resending and choosing another model in a panel conversation need its Chat Agent to be usable still; otherwise 400 `CHAT_AGENT_UNAVAILABLE`, and the conversation stays readable. Conversations an application starts itself (another source, or through the service directly) and models a registered scope chooses are not governed by Chat Agents. Dispatch and the roster never offer a Chat Agent.

## Upgrading

Migration `202612020001_ag_chat_agents` adds an enabled Chat Agent, open to all members, for each chat model of each enabled service, named `<service title> · <model label>`. Existing conversations are not rewritten: each is matched to its Chat Agent by the service and model it stored.
