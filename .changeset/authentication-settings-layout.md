---
'@nocobase/app-plugin-authentication': patch
---

Make the Authentication settings page easier to scan: every group on its four tabs now has the same titled header above its column headings, the sign-in page contents move above the sign-in method list and separate what the sign-in page shows from what it leaves out, and the page description says plainly that the page is read-only and changes take effect after a redeploy or restart. Password & recovery now shows how long a password reset link stays valid and where that value comes from, and `GET /api/authentication/settings` returns it as `passwordReset.tokenExpiresIn`.
