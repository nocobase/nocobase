---
'@nocobase/app-plugin-agents': minor
---

Saving a model service can add a Chat Agent for each chat model newly checked in it. The option sits below the models, checked by default, and counts only chat models that were not offered before and have no agent yet; models that already have one are marked in the list. It is not offered for a service saved off or to people who cannot manage agents. The service is saved first; the toast lists the agents added with a link to the Agent page, or names each model whose agent could not be added and why, with a retry for those alone.
