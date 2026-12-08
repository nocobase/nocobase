---
'@nocobase/authorization': patch
'@nocobase/app-plugin-authorization': patch
'@nocobase/app-plugin-agents': patch
'@nocobase/create-plugin': patch
---

Agents get business actions without application wiring. A plugin marks an action that every agent may take for a person who holds it with `agentDefault: true`, next to `humanOnly` for one no agent takes. Without a catalog or a gate of the application's own, the agents plugin offers the actions of the businesses placed under Business, gives every agent the `agentDefault` ones, and lets a run hold those the person who woke it holds. The role editor lists the businesses plugins place under Business without the application selecting them, and marks human-only actions. The Agent page's Business actions tab lists the actions only a person takes, links to Roles & permissions, and previews what a chosen person could do through the agent (`GET /api/agents/{agentId}/reach`).
