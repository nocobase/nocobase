---
'@nocobase/app-plugin-authentication': minor
---

Two-factor authentication is built in. It is off by default; an administrator turns it on with one switch in System settings › Authentication, without a restart and without code.

- Each person who wants it sets it up on Personal settings › Account and security with an authenticator app, saves backup codes, and can replace the codes or turn it off there. The QR code is drawn in the browser.
- Signing in with a password then asks for the six-digit code or a backup code, and can trust the device. People who have not set it up, and social, OIDC and LDAP sign-in, are not asked.
- The new `two-factor` authenticator has the settings `issuer` and `trustDeviceDays` (0 to 365, 0 asks at every sign-in). `GET /api/authentication/capabilities` reports `trustDeviceDays`.
- A migration adds `user.twoFactorEnabled` and the `twoFactor` table. An application that created them from the former guide keeps its own, with the people enrolled; the migration only adds the columns its table lacks, and rolling back removes nothing of it.
- A sign-in page needs `useAuthenticatorSignInMethods()` to show the second step, and takes its heading from the new `useTwoFactorChallenge()`.
- Its description on the settings page links to Account and security, where people set it up.
- The two-factor guide page, its `authenticationTwoFactorGuide` ejectable unit and its texts are gone. `AUTHENTICATION_TWO_FACTOR_GUIDE_ROUTE_ID` is deprecated and names no route any more. `qrcode.react` is a new peer dependency.
