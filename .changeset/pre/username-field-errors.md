---
'@nocobase/app-plugin-authentication': patch
'@nocobase/app-plugin-users': patch
---

Answer `400 INVALID_ARGUMENT` with reason `INVALID_USERNAME` and a field violation on `username` when creating a user, editing a user or accepting an invitation with a username that breaks the username rules, instead of a 500. The New user, Edit user and invitation forms now state the username rules under the field, check them before sending, show the server's refusal under Username, and explain a save whose result is unknown with a Retry action that sends the original input again. Only a retry refused for a reason that proves the first save was never made (an invalid or taken username, email or password) frees the form for a corrected save; any other refusal keeps the original operation key and points to the Users list. A reopened form asks to check the list before saving anew. The invitation page locks the details while an acceptance's result is unknown, retries only that request, and sends the invitee to sign in when the retry finds the account already created.
