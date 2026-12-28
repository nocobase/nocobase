---
function: Sign-in and account recovery
---

```json
[
  {
    "key": "access.sign-in",
    "title": "A registered user signs in with a password",
    "expected": "The user lands on the home page with their account shown in the menu.",
    "permission": true
  },
  {
    "key": "access.reject-credentials",
    "title": "A user tries to sign in with an incorrect password",
    "expected": "The sign-in form explains that the credentials are invalid and the session stays signed out.",
    "permission": true
  },
  {
    "key": "access.required-fields",
    "title": "A visitor submits an account form without filling it in",
    "expected": "On the sign-in, sign-up and password reset pages, every empty required field, including the password, shows its message directly below the input, on desktop and on a 390px phone, and the message goes away once the field is filled in."
  },
  {
    "key": "access.sign-out",
    "title": "A signed-in user signs out",
    "expected": "The sign-in page opens and the previous session can no longer open a protected page, also when the server is briefly unavailable right after the sign-out.",
    "permission": true
  },
  {
    "key": "access.sign-in-server-unavailable",
    "title": "A user signs in while the server is briefly unavailable",
    "expected": "The sign-in form says something went wrong and the user stays on the sign-in page; once the server answers again, signing in lands on the home page.",
    "permission": false
  },
  {
    "key": "access.register",
    "title": "A visitor registers when self-registration is open",
    "expected": "The new account can sign in and reach the home page.",
    "permission": true
  },
  {
    "key": "access.registration-closed",
    "title": "A visitor opens registration when self-registration is closed",
    "expected": "The visitor cannot create an account through the registration page.",
    "permission": true
  },
  {
    "key": "access.recover-password",
    "title": "A user requests a password reset email",
    "expected": "The user's inbox receives a reset link for that account.",
    "permission": true,
    "requires": ["mail"]
  },
  {
    "key": "access.reset-password",
    "title": "A user changes a password through the reset link",
    "expected": "Only the new password signs in after the reset.",
    "permission": true,
    "requires": ["mail"]
  },
  {
    "key": "access.cli-device-login",
    "title": "A user authorizes a command-line session from the device page",
    "expected": "The waiting command line can run as the approving user's identity.",
    "permission": true
  },
  {
    "key": "access.anonymous-redirect",
    "title": "An anonymous visitor opening a protected page is sent to sign in and comes back afterwards",
    "expected": "Opening a signed-in page such as /settings/users without a session shows the sign-in page with the original path kept as the redirect; protected API calls answer 401 and return no data. After signing in as an identity allowed to open the page, the visitor lands on the page they first asked for. The sign-in, registration, forgot-password and reset-password pages, and an invitation link, open without a session.",
    "permission": true
  },
  {
    "key": "access.member-navigation",
    "title": "An ordinary member sees only the pages their roles allow",
    "expected": "A new member who holds only the built-in member role sees the pages that need only a sign-in, such as the home page, Chat, the inbox and Personal settings, but no System settings entries: Users, Permission management, Data rules, Authentication, API keys, Plugins, Database Explorer, File storage, Notifications, Schedules and the AI settings pages are absent, and /settings shows its empty state. The root administrator sees every one of these entries.",
    "permission": true
  },
  {
    "key": "access.denied-direct-url",
    "title": "A member opening a page they may not see by its URL is refused",
    "expected": "Typing the URL of a settings page the member's roles do not grant (for example /settings/users or /settings/plugins) shows \"Access denied\" and \"You do not have permission to access <page>.\", naming the page by its display name in the user's language rather than its internal route name (a page without a display name is called \"this page\"), without any of the page's data, and the API behind it answers 403 PERMISSION_DENIED. The same URL opens normally for an identity that holds the page's grant.",
    "permission": true
  },
  {
    "key": "access.alternative-page-grants",
    "title": "A member opens a page shared by several roles",
    "expected": "The page opens with any one of its accepted grants. Without any of them, the menu entry disappears and a direct link shows Access denied.",
    "permission": true
  },
  {
    "key": "access.child-action",
    "title": "A member opens a protected action from a page",
    "expected": "The action form opens only when the member can open the parent page and perform the action. Otherwise a direct link shows Access denied.",
    "permission": true
  }
]
```
