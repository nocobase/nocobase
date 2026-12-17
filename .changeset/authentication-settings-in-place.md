---
'@nocobase/app-plugin-authentication': minor
---

Edit the registration, password and session settings in place on System settings › Authentication.

- The Registration, Password & recovery and Sessions & security tabs are forms of setting cards with a save bar that appears once something changed. Saving sends only the changed settings with the configuration revision; when someone else saved first, their values are loaded and the input is kept. Leaving the page with unsaved changes asks first.
- Self-registration, sign-in after registering, email verification, password lengths, password reset and its mailer, session lifetime and refresh, session storage, the session cookie cache and rate limiting can be changed there, and apply to new requests without a restart. Email verification is refused while the application has no verification email sender.
- A setting an environment variable, the code or `config.locked` fixes, or every setting while the application keeps no configuration store or the reader lacks the new `Configure` permission of Authentication, shows its value as text with where it comes from.
- `PATCH /api/authentication/settings` saves the settings, and `GET /api/authentication/settings` reports for each setting whether it is `editable`, the mailers password reset can use, and the `configuration` revision.
- The "How to change" snippets and the explanations under each setting are gone: the setting names, controls, options and units say what they do, and only the problems at the top, input errors and where a fixed value comes from remain.
