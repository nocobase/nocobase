---
'@nocobase/app-plugin-authentication': patch
'@nocobase/app-plugin-users': patch
---

Answer `400 INVALID_ARGUMENT` with reason `INVALID_USERNAME` and a field violation on `username` when creating a user, editing a user or accepting an invitation with a username that breaks the username rules, instead of a 500. The New user, Edit user and invitation forms now state the username rules under the field, check them before sending, show the server's refusal under Username, and explain a save whose result is unknown with a Retry action that sends the original input again.
