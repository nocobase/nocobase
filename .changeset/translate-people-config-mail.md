---
"@nocobase/app-client": patch
"@nocobase/app-plugin-config": patch
"@nocobase/app-plugin-department": patch
"@nocobase/app-plugin-mail": patch
"@nocobase/app-plugin-organization": patch
"@nocobase/app-skills": patch
---

Translate Departments, Organization, System config, Mail and the built-in settings categories in full into all twelve languages, now including Korean and Russian, and rewrite the Japanese wording. Department errors, the department picker and the summaries of organization changes appear in the reader's language instead of only English or Chinese, and the mail date picker shows Korean and Russian month and day names. Mail settings now says correctly who can read your mail: members who can view Team mailboxes can read your synchronized mail except unsent drafts, and members who can process it can also change its read status and stars, archive it, and move or delete it through the API. The confirmation of a Team mailboxes batch action says the change reaches the mail provider right away, and deleting a department explains that its members are only removed from that department and which job title and head status they have after a transfer. French uses "service" for a department throughout. The mail configuration error points to the provider settings instead of an account, and the department picker's limit error follows the reader's language; `departmentErrorHandler` in `@nocobase/app-plugin-department/server/picker-kit` lets an ejected route do the same. The translation guide adds the term for a member of a department. On a phone, Mail settings shows that explanation in full, and the filters of Team mailboxes are as wide as their text needs, wrapping onto another line instead of cutting it off. The description of Team mailboxes, which says who can read the mail there, also shows in full on a phone.
