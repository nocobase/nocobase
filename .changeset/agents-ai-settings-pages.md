---
'@nocobase/app-plugin-agents': patch
---

Fix the AI settings pages (Agents, Model services, Runtimes and Skills): actions now follow the permissions the server checks, the team default Agent is set from the Agent page again, the model service editor works with providers other plugins register and keeps invalid input visible, quota ceilings are saved per tool with the new `quotaLimitsPatch` field so concurrent saves no longer overwrite each other, skill drafts survive background refreshes and ask before being left, and the services, runtimes and skills lists gain search, filters and pages.
