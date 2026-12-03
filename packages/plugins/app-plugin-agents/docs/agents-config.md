# Model services and agents in configuration

Model services and agents are defined in the application's configuration, not on pages. The Agent page and the
Model services page read them; changing one means changing the configuration and restarting.

| Layer         | File                                             | In Git | Holds                                         |
| ------------- | ------------------------------------------------ | ------ | --------------------------------------------- |
| Defaults      | `server/config/agents.ts` (`defineAgentsConfig`) | yes    | the services and agents the application ships |
| Example       | `config.example.yml`                             | yes    | a commented example; keys only as `apiKeyEnv` |
| Actual values | `config.yml` and the environment                 | no     | each deployment's keys, URLs and overrides    |

The layers merge by key: `config.yml` can change one field of an agent the defaults declare, such as
`agents.agents.daily.enabled: false`.

## Shape

```yaml
agents:
  defaultAgent: daily # the team default Agent; the first usable Chat Agent when omitted
  legacyDatabase: true # keep reading services and agents stored before; true by default
  modelServices:
    enabled: true # false turns model services off, as `modelServices: false` always did
    services:
      deepseek: # the service name: prices and usage are kept by it
        provider: deepseek
        apiKeyEnv: DEEPSEEK_API_KEY # or apiKey, only in a configuration kept out of Git
        title: { en-US: DeepSeek, zh-CN: DeepSeek } # the name when omitted
        baseUrl: https://api.deepseek.com # the provider's when omitted
        enabled: true
        models: # optional, see below
          - { value: text-embedding-v3, kind: embedding, dimensions: 1024 }
  agents:
    daily: # chat → a Chat Agent
      chat: { service: deepseek, model: deepseek-v4 }
      name: { en-US: Daily assistant, zh-CN: 日常助手 } # "<service> · <model>" when omitted
      description: Answers questions, looks up data, configures approval drafts
      effort: medium # none | minimal | low | medium | high | xhigh; the model's own when omitted
      webSearch: true # Chat Agents only; true by default
      chatRoles: [member] # every member when omitted
      enabled: true
    reviewer: # coding → a Coding Agent
      coding: { tool: codex, model: gpt-5.5 }
      description: Reviews code and investigates CI failures # required while enabled
      effort: medium # one the tool takes
      permissionMode: acceptEdits # plan | acceptEdits | bypass; Coding Agents only
```

`name`, `description` and `title` take a string or one text per locale. A locale missing falls back to `en-US`, then
to the first one written. `nameText` and `descriptionText` (`{ key, ns }`) name a translation in the application's
own resources instead.

### A service's models

A service offers the models its `models` list plus every model a Chat Agent's `chat.model` names (as a chat model).
Only Chat Agents need no `models` at all. List a model when it is an embedding or rerank model (Knowledge picks its
embedding model from these, with their `dimensions`), a chat model pages call directly without an agent, or a model
that needs a label. A model in both keeps the list's entry; a Chat Agent naming a model listed as another kind is a
problem.

### Ids

An agent's id comes from what it is, not from its key: `chat-<hash(service, model)>` for a Chat Agent and the
runner agent id of its tool and model for a Coding Agent. A conversation, a run or a usage row therefore finds its
agent in every environment, and one service and model is at most one Chat Agent.

## Problems

A problem never stops the application: the item is left out, the server logs a warning, and the Agent page lists
each problem with its key. Only a configuration that does not parse fails startup. Problems are:

- an agent with both `chat` and `coding`, or neither;
- a `chat.service` no service has, or a model listed as another kind;
- a field another kind has (`webSearch` on a Coding Agent, `permissionMode` on a Chat Agent);
- an effort, permission mode or provider that does not exist, or an effort the tool does not take;
- an enabled Coding Agent with no description;
- two keys for the same service and model, or tool and model;
- a `defaultAgent` no agent has.

A role in `chatRoles` that does not exist is only a warning. A service whose key is not set lists its agents as
unusable ("the provider has no API key"); a Coding Agent no runtime reports lists as "no runtime yet".

## Storage

- Chat Agents are not stored. They are made from the configuration, and from the services stored before while
  `legacyDatabase` is true (one per chat model, open to every member, enabled).
- Coding Agents are kept in `agAgents` because runs, quotas and runtimes' reports belong to them: at boot the
  configuration's are written there (`definedBy: 'config'`) and one the configuration no longer names is disabled.
  In configuration mode (any agent configured) runtimes' reports update state only and create no agent.
- Configured services are not stored either; their key is read from `apiKeyEnv` or `apiKey` and never answered.
- Prices, usage, a person's own default Agent and preferences stay in the database.

## Read-only pages and API

Creating, changing and deleting a service or an agent over HTTP answers `READ_ONLY`. The Agent page shows each
agent's settings read-only with "Copy configuration", which gives the YAML to paste, marks where each agent is
defined, lists the configuration's problems above the table (`GET /api/agents/configStatus`, `agent config-status`),
shows an example section when there is no agent at all, and lists the models runtimes report, each without an agent
copied as a `coding` snippet. The Model services page is read-only too: who manages services still tests the
connection and each model, fetches the provider's models and copies the service, with the models ticked, as a
snippet. `GET /api/agents/configExport` (`agent config-export` in the CLI, "Export as configuration" on the Agent page
for who manages agents) gives the services and agents in use as YAML, with keys as `apiKeyEnv` placeholders, to move
an older deployment to configuration.

## Older deployments

With nothing configured, the services and agents stored before keep working, marked as from the database and
read-only. Export them, paste the result into the configuration, set the keys' environment variables and restart;
then set `legacyDatabase: false` to stop reading the stored ones.

## Defaults with no system default model

There is no system default chat model any more. A conversation an application starts without naming a model uses
the team default Agent's model, else the first enabled chat model.

## Several instances

Every instance must read the same configuration; restart each after changing it.
