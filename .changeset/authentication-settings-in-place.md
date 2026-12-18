---
'@nocobase/app-plugin-authentication': minor
---

Edit the registration, password and session settings in place on System settings › Authentication.

- The Registration, Password & recovery and Sessions & security tabs are forms of setting cards with a save bar that appears once something changed. Saving sends only the changed settings with the configuration revision; when someone else saved first, their values are loaded and the input is kept. Leaving the page with unsaved changes asks first.
- Self-registration, sign-in after registering, email verification, password lengths, password reset and its mailer, session lifetime and refresh, session storage, the session cookie cache and rate limiting can be changed there, and apply to new requests without a restart. Email verification is refused while the application has no verification email sender.
- A setting an environment variable, the code or `config.locked` fixes, or every setting while the application keeps no configuration store or the reader lacks the new `Configure` permission of Authentication, shows its value as text with where it comes from.
- Password reset and email verification send through the application mailers chosen at each email, so the first mailer added on System settings › Notifications, or a changed default, is used without a restart. The mailer select follows the default mailer unless another is chosen, and lists every other mailer once by name.
- Email verification no longer needs code: while it is required and the code sends no verification email itself, the verification email goes out through the same mailer as password reset, in English and Chinese like the reset email. A code callback still takes precedence. Turning verification on is refused until a mailer and `app.publicOrigin` let the email be sent, and turning password recovery on is refused until something can send the reset email.
- Without any mailer or other sender, the mailer row shows no select, only a link to adding an email channel on System settings › Notifications, and email verification and the new Invitation emails row on Registration show the same link. A sender the deployment sets, such as `auth.email` or a legacy channel, is shown as it is.
- `PATCH /api/authentication/settings` saves the settings, and `GET /api/authentication/settings` reports for each setting whether it is `editable`, the mailers password reset can use, and the `configuration` revision.
- The "How to change" snippets and the explanations under each setting are gone: the setting names, controls, options and units say what they do, and only the problems at the top, input errors and where a fixed value comes from remain.
