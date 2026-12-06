---
'@nocobase/app-plugin-agents': patch
'@nocobase/app-template-examples': patch
---

Chat Agent conversations show the Chat Agent's name instead of "Online agent": on the conversation's agent tag, as the author of its replies and in its details, following a rename, and marked unavailable once the agent is disabled or deleted. A conversation without a Chat Agent, such as one started before Chat Agents existed, shows its model service and model. The chat agent list and the "My default chat agent" setting list the real Chat Agents and Coding Agents only; with no team default set, the first Chat Agent is the default, and a default saved as the former online agent reads the same way. When both kinds are configured, a new conversation and the conversation list offer a Chat Agent / Coding Agent switch. A shared conversation shows its recipients the same agent name, avatar and availability as its owner.
