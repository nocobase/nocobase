---
'@nocobase/app-plugin-agents': minor
---

The Agents list explains why an agent is unavailable now: its "Unavailable now" tag opens a tooltip on hover, keyboard focus or tap that names the reason and where to fix it (its model not checked as a chat model, the model service turned off, without an API key or deleted, or no runtime online), and the Source column gives the same reason in short. The agent list API adds `serviceProblem` to tell a Chat Agent's unavailable service apart.
