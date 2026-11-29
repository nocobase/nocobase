---
'@nocobase/agent-protocol': patch
'@nocobase/agent-runner': patch
'@nocobase/app-plugin-agents': minor
---

Runners report which coding tools are installed (an optional `installedTools` on register and heartbeat, without a new feature value or protocol version), so adding a runtime connects first and then offers the tools it found. Runtimes can be paused: a paused runner takes no new runs or jobs while the work it holds runs to the end, older runners included. Agents can now answer through a model service with their own name, instructions, model, capabilities and skills; the online agent becomes the built-in assistant, which can be renamed and given another model but not deleted. New optional API fields and parameters: `GET /api/agents?include=online`, `POST /api/agents`, `DELETE /api/agents/:agentId`, `paused` and `installedTools` on runners, `meta.queuedRuns` on the runner list, `lastCheckedAt` and `lastCheckError` on model services, `usage` on the skill list, `failedRuns` on usage rows, `preview` on the conversation list, `kind` and `modelService` on chat agents, and `detail` on `runFailed` conversation notices. A registration token may now name no tools. Without the new parameters every existing response keeps its fields and values.
