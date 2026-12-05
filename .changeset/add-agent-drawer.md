---
'@nocobase/app-plugin-agents': minor
'@nocobase/app-template-examples': patch
---

Add agent is one drawer for Chat Agents and Coding Agents: check models from the listed model services or coding tools and each becomes an enabled agent with default settings. Every source is listed in its own section: models whose agent is enabled stay there, checked and locked; a model whose agent was disabled can be checked to enable that agent again with its settings kept, instead of adding another; and a source that cannot be used now shows its fix above its models, and a model service or a runtime can be added from the drawer. People who manage model services can also add a chat model the provider does not list by its model ID, below a service's models or from a search that found nothing; it joins the service only when its agent is added. A provider without a model list can be connected from the drawer through a model ID that answers with the key, and updating a model service accepts `addModels`, which adds models without dropping ones added meanwhile. What an agent is good at is now optional when adding, editing and enabling it, and it is shown and edited only in the agent's settings, no longer as a column of the Agents list.

The Agents list has a row menu for editing and enabling or disabling each agent. Chat Agents can also be deleted there, which makes their models selectable again. People with view permission can open read-only settings from the list.

The descriptions of Chat Agents and Coding Agents now say what each kind does and what it needs, and the Usage page names the agent types Chat and Coding, as the Agents list does.
