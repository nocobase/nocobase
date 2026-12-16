---
"@nocobase/app-plugin-agents": minor
---

Count Chat Agent conversations in the usage report alongside Coding Agent runs. Each Chat turn is recorded as a finished run with its tokens, so the usage page, its agent, person, model and agent type filters, and a conversation's own usage now include Chat Agents. Usage viewers count everyone's conversations without seeing their titles, and the usage and cost of a deleted conversation or model service stay in the report. Chat usage recorded before this release is listed apart on the usage page, and Other model use now shows only the application's own model calls, with a daily trend and totals.

The usage page adds key figures, an agent type filter, Reset filters, Chat and Coding badges, and CSV or JSON export, and groups models by the model service or coding tool that served them. On the Prices tab, every model of every model service can be priced, embedding and rerank models and disabled or deleted services included, with cache read and write prices, a currency and a note in a dialog that checks each amount. Deleting a model service keeps its prices. A price change made from an outdated table is refused with `REVISION_CONFLICT` when `PUT /api/agents/prices` carries the `revision` from `GET /api/agents/prices`, so two people saving at once never lose each other's prices.
