---
'@nocobase/app-plugin-approvals': patch
---

Fill `{{applicant.nickname}}` in an approval's title with the applicant's name; it was left empty, so titles such as `{{applicant.nickname}}: {{reason}}` started with a colon. Titles of approvals already submitted keep the text they were stored with.
