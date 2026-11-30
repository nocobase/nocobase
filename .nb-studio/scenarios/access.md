---
function: Access control
---

# Access control

```json
[
  {
    "key": "access.anonymous-redirect",
    "title": "An anonymous visitor opening a protected page is sent to sign in and comes back afterwards",
    "expected": "Opening a signed-in page such as /settings/users without a session shows the sign-in page with the original path kept as the redirect; protected API calls answer 401 and return no data. After signing in as an identity allowed to open the page, the visitor lands on the page they first asked for. The sign-in, registration, forgot-password and reset-password pages, and an invitation link, open without a session.",
    "permission": true
  },
  {
    "key": "access.member-navigation",
    "title": "An ordinary member sees only the pages their roles allow",
    "expected": "A new member who holds only the built-in member role sees the pages that need only a sign-in, such as the home page, Chat, the inbox and Personal settings, but no System settings entries: Users, Permission management, Data rules, Authentication, API keys, Plugins, Database Explorer, File storage, Notifications, Mail settings, Schedules and the AI settings pages are absent, and /settings shows its empty state. The root administrator sees every one of these entries.",
    "permission": true
  },
  {
    "key": "access.denied-direct-url",
    "title": "A member opening a page they may not see by its URL is refused",
    "expected": "Typing the URL of a settings page the member's roles do not grant (for example /settings/users or /settings/plugins) shows \"Access denied\" and \"You do not have permission to access <page>.\" without any of the page's data, and the API behind it answers 403 PERMISSION_DENIED. The same URL opens normally for an identity that holds the page's grant.",
    "permission": true
  }
]
```
