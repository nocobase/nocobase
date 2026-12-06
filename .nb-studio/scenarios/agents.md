---
function: Agent configuration and runs
---

```json
[
  {
    "key": "agents.list",
    "title": "An administrator opens the Agents list",
    "expected": "Chat Agents and Coding Agents appear in one read-only table, each with its kind badge, where it is defined (configuration, or database for an earlier version's), model, what it is good at, its source and state, and the type and state filters and the search narrow the list. No control adds, edits or deletes an agent.",
    "permission": true
  },
  {
    "key": "agents.create",
    "title": "An administrator adds a Coding Agent through config.yml",
    "expected": "Under Reported models, Copy configuration on a model without an agent gives an agents.agents entry with its tool and model; after pasting it with a description into config.yml and restarting, the agent appears in Agents marked Configuration with its coding tool and model, enabled.",
    "permission": true
  },
  {
    "key": "agents.edit",
    "title": "An administrator changes an agent in config.yml",
    "expected": "After changing an agent's name, description, reasoning effort, who may chat with it, web search or permission level in config.yml and restarting, its read-only settings page shows the new values, the change appears in its history, and Copy configuration gives the entry as configured.",
    "permission": true
  },
  {
    "key": "agents.add-chat-agent",
    "title": "An administrator adds Chat Agents in config.yml",
    "expected": "After adding a model service with apiKeyEnv and two agents.agents entries naming its chat models, setting the key's environment variable and restarting, both appear in Agents as enabled Chat Agents marked Configuration, and the chat panel offers them by name with the team default first.",
    "permission": true
  },
  {
    "key": "agents.delete-chat-agent",
    "title": "An administrator removes a Chat Agent from config.yml",
    "expected": "After removing its entry and restarting, the agent disappears from Agents and from the chat panel's agent list, and its earlier conversations still open but cannot continue.",
    "permission": true
  },
  {
    "key": "agents.config-problems",
    "title": "An administrator sees what is wrong in the agents configuration",
    "expected": "With an agent naming an unknown model service and a service whose key variable is not set in config.yml, the application still starts, the Agent page lists both problems with their configuration paths above the table, the broken agent is left out, and the service shows as having no key.",
    "permission": true
  },
  {
    "key": "agents.legacy-export",
    "title": "An administrator moves an earlier version's agents into config.yml",
    "expected": "After upgrading, model services and agents saved by the earlier version still work and show as Database (earlier version), read-only. Export as configuration gives an agents section with each service's apiKeyEnv and every agent; after pasting it into config.yml, setting the keys and restarting, the same agents show as Configuration and existing conversations continue with them.",
    "permission": true
  },
  {
    "key": "agents.no-config",
    "title": "An administrator opens Agents with nothing configured",
    "expected": "With no agents section and nothing stored before, the Agent page shows an empty state with an example agents section to copy, and the chat panel offers no Chat Agent.",
    "permission": true
  },
  {
    "key": "agents.cancel-run",
    "title": "An authorized operator cancels an agent run",
    "expected": "The run's history shows the canceled outcome.",
    "permission": true,
    "requires": ["runner"]
  },
  {
    "key": "agents.retry-run",
    "title": "An authorized operator retries a failed agent run",
    "expected": "The task shows a new run attempt for the same requested work.",
    "permission": true,
    "requires": ["runner"]
  },
  {
    "key": "agents.reset-workspace",
    "title": "An operator resets a disposable agent workspace",
    "expected": "The next run starts from a fresh workspace for the selected subject.",
    "permission": true,
    "requires": ["runner"]
  },
  {
    "key": "agents.usage",
    "title": "An administrator checks agent usage",
    "expected": "The usage page shows the available per-agent totals for the selected period.",
    "permission": true
  },
  {
    "key": "agents.prices",
    "title": "An administrator updates model usage prices",
    "expected": "The pricing view shows the saved rate for the model.",
    "permission": true
  },
  {
    "key": "agents.settings-read-vs-manage",
    "title": "AI settings pages open read-only for viewers and editable for managers",
    "expected": "An identity holding only the View action of Agent, Model services, Runtimes, Skills or Usage sees that page under System settings with its content but without create, edit, delete or set-default controls, and such a change sent directly is refused with 403. The matching Manage action adds those controls on Runtimes, Skills and Usage, Export as configuration on Agent, and connection tests and Copy configuration on Model services; agents and model services stay read-only for everyone. A member without any of these grants sees none of the AI settings entries but can still open Chat and Personal settings › Agent.",
    "permission": true
  },
  {
    "key": "agents.chat-allow-list",
    "title": "Only the roles an agent allows may chat with it",
    "expected": "When an agent's chat is limited to certain roles, a member outside them is not offered the agent and a chat or switch to it sent directly is refused, even if the member manages agents; a member holding one of the listed roles can chat with it, and the root administrator can chat with every agent. An agent without a limit is open to every signed-in person.",
    "permission": true
  },
  {
    "key": "agents.conversations-private",
    "title": "A member's conversations stay private to them",
    "expected": "A member's conversation list shows only their own conversations. Another member opening that conversation's URL, or reading it through the API, gets not found and sees none of its messages. Only the owner can share a snapshot of it, and only with a person the application allows.",
    "permission": true
  },
  {
    "key": "agents.owner-edits-own-agent",
    "title": "An editor of their own agents changes only the skills and variables they own",
    "expected": "An identity holding Agents · Edit for related records can change the skills and variables of agents it owns and save skills it created, but another owner's agent and skills are read-only and a change sent directly is refused. An agent's own settings are read-only for everyone because config.yml defines them, and it cannot create and delete skills without Skills · Manage.",
    "permission": true
  },
  {
    "key": "agents.runs-visibility",
    "title": "A member sees and cancels the runs they started, and only managers act on others'",
    "expected": "A member sees, cancels and retries the runs they started or own; another member's run is not found for them. An identity holding Agent · View also sees other people's runs that are not private, but cancelling or retrying them is refused with 403 unless it also holds Agent · Manage. Runs on a private subject stay visible only to the people involved, whatever the grant.",
    "permission": true
  },
  {
    "key": "agents.runner-ownership",
    "title": "A member manages their own runners and only runner managers act on everyone's",
    "expected": "A member can add a personal runner and change or remove the runners they added, but adding a runner shared with the whole team is refused without Runtimes · Manage. Another member's runner shows no machine details (host name, tool paths) to them and cannot be changed. An identity holding Runtimes · Manage can revoke or delete any runner, and the owner is told.",
    "permission": true
  },
  {
    "key": "agents.model-service-keys",
    "title": "Model service keys are never shown, and only managers set them",
    "expected": "Keys come from config.yml's apiKeyEnv variables and are never shown: an identity holding Model services · View sees each service and whether a key is set, but cannot test services; one holding Model services · Manage can test them and copy a service as configuration, which names the key's variable and never its value. Choosing a service and model for an agent shows only names.",
    "permission": true
  },
  {
    "key": "agents.usage-scope",
    "title": "A member sees the usage of their own runs and only Usage viewers see everyone's",
    "expected": "Without Usage · View, a member sees usage only for runs they started or own and no Prices tab. An identity holding Usage · View sees every run's usage and the prices, but cannot change prices without Usage · Manage.",
    "permission": true
  }
]
```
