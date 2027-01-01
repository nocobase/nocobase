---
'@nocobase/app-plugin-api-keys': patch
'@nocobase/app-plugin-approvals': patch
'@nocobase/app-plugin-auth-ldap': patch
'@nocobase/app-plugin-authorization': patch
'@nocobase/app-plugin-authz-default-access': patch
'@nocobase/app-plugin-authz-restriction-rules': patch
'@nocobase/app-plugin-authz-sharing-rules': patch
'@nocobase/app-skills': patch
'@nocobase/app-template-default': patch
---

Show the same breadcrumb levels across System settings. Every tab of a settings module reads System settings › module, also with a role selected. A system key, a personal key, an approval and the LDAP page add their own name as the third level, and the module name leads back to the list or tab they were opened from. The LDAP page also keeps Authentication selected in the settings menu.
