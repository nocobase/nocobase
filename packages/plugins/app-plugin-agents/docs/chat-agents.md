# Chat Agents and Coding Agents

The Agent page lists two kinds of agent in one read-only table. Both are defined in config.yml's `agents` section; see [Agents and model services in the configuration](agents-config.md) for its shape, how problems are reported and how an earlier version's stored ones are kept.

- A **Chat Agent** is one chat model of one model service (`agents.agents.<key>.chat: { service, model }`). It is not stored: the configuration makes it at start (`createChatAgentRegistry()`), and its id is fixed by the service and model (`chatAgentId()`), so conversations that stored a service and model find it again. It needs no runtime: it answers questions, looks up data and takes business actions within the permissions of the person chatting, and may run scripts in its sandbox, but it has no project working directory.
- A **Coding Agent** is a coding tool and model runtimes report (`agents.agents.<key>.coding: { tool, model }`). It is written to `agAgents` at start (`source: 'runner'`, `definedBy: 'config'`) so its runs, quotas and history have a row; a change in the configuration is applied with a new revision, and one the configuration no longer names is disabled and left for its runs.

The source of an agent never changes; to use another model, name another agent.

## Reading, never changing

`GET /api/agents` lists both kinds with `definedBy` (`config`, or `database` for an earlier version's) and `configKey`. `GET /api/agents/:agentId` reads one. `PATCH /api/agents/:agentId` and `POST /api/agents/runnerAgents` answer 400 `READ_ONLY`; Chat Agents can no longer be added or deleted over HTTP. `GET /api/agents/configStatus` lists the configuration's problems; `GET /api/agents/configExport` (`agents.agents` manage) writes the services and agents in use as the section to paste.

A Chat Agent is unusable (`AgentView.unusable`) when disabled, when its service is missing, disabled or lacks a key its provider needs (`serviceUnavailable`, shown as "provider has no key"), or when the service no longer offers the model as a chat model (`modelUnavailable`). A Coding Agent no runtime reports is unusable as before.

The page marks each row "Configuration" or "Database (earlier version)", opens it read-only with "Copy configuration", shows the configuration's problems above the list and an example when there is no agent at all, offers "Export as configuration" to managers of agents, and lists the models runtimes report, each without an agent copied as a `coding` snippet. The application's recommended combinations are no longer created when reported while the configuration names agents.

## In the chat panel

The panel's online chats (`source: 'panel'`) answer only through a Chat Agent the person may chat with. `GET /api/agents/models?kind=chat&chatAgents=true` lists the models of those agents, the team default (`agents.defaultAgent`) first, each labelled with the agent's name in the reader's language and carrying `agent: { id, description, effort, webSearch }`; the panel shows them as one flat list of names, without a thinking level to choose.

Creating a panel conversation takes the selected model's Chat Agent (400 `CHAT_AGENT_UNAVAILABLE` when it is not usable), or with none selected the team default Agent when it is a usable Chat Agent, else the first usable one (400 `NO_CHAT_AGENT` when there is none, `No enabled chat model is configured.` when there is no chat model at all). There is no system default chat model: a conversation an application starts without a model takes the team default Agent's model, else the first enabled chat model. The agent sets the conversation's model, its thinking level (unless the request names one), turns web search off when the agent does not allow it, and adds the `agents.chatAgent` scope, which loads the team's default skills into the sandbox. That scope is left out of model usage sources, so usage stays `agents.online`.

Sending, queueing, resending and choosing another model in a panel conversation need its Chat Agent to be usable still; otherwise 400 `CHAT_AGENT_UNAVAILABLE`, and the conversation stays readable. Conversations an application starts itself (another source, or through the service directly) and models a registered scope chooses are not governed by Chat Agents. Dispatch and the roster never offer a Chat Agent.

## Upgrading

Nothing is migrated. While `agents.legacyDatabase` is on (the default), each chat model of each enabled stored service is a Chat Agent named `<service title> · <model label>`, marked "Database (earlier version)", and stored Coding Agents keep working as they are. Existing conversations are not rewritten: each is matched to its Chat Agent by the service and model it stored. Export the configuration from the Agent page, paste it into config.yml, set each `apiKeyEnv` variable, restart, then set `agents.legacyDatabase: false` once nothing stored is needed.
