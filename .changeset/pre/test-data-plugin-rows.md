---
'@nocobase/app-template-default': patch
'@nocobase/app-skills': patch
---

Import the isolated test data (`APP_TEST_DATA`) into an application with plugins that write their own records while they start, such as the ones that install agent Skills. The check for other records now covers the accounts, their permission sets and the tables the dataset fills. The application's own tests pass with Knowledge base, Mailboxes or Approvals enabled.
