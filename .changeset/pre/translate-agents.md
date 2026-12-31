---
'@nocobase/app-plugin-agents': patch
'@nocobase/app-plugin-authorization': patch
'@nocobase/app-plugin-users': patch
'@nocobase/app-skills': patch
---

Translate Agents, runtimes, model services, skills, usage, MCP access and the chat in full into all twelve languages, and rewrite the Japanese, Korean and Russian wording, which was partly literal or wrong. Known refusals, such as an agent that already exists or a model that is no longer available, are explained in the interface language instead of the server's English. The translation guide adds the terms for a coding tool, reasoning effort and quota. Filters, search hints and the usage selectors are as wide as their text needs, and the hint in Add agent says that the model service will be saved, not that it already was. When a model service cannot be reached or a model does not answer, the reason, such as a refused key, a timeout or a reply that could not be read, is given in the interface language too, and a refusal that has no translation yet shows a general message instead of English. Importing a skill tells an archive that unpacks to more than the size limit, or is itself over the upload limit, from one that cannot be read, and a damaged archive is refused instead of answering an internal error. The switch of a model service says enabled and disabled as the rest of the page does, and a column of per-tool limits has room for “no limit” in every language. The French hint of an empty required field in user and role forms now reads like the other hints.
