---
function: Notifications
---

# Notifications

```json
[
  {
    "key": "notifications.settings-read-vs-manage",
    "title": "Notification settings show channels to readers and test sends to managers",
    "expected": "An identity holding Notifications · View sees channels with their secrets masked, notification kinds and the delivery log without message contents, but no test-send or retry controls. Notifications · Manage adds test sends and retries. A member without either does not see Notifications in System settings, and its API answers 403.",
    "permission": true
  },
  {
    "key": "notifications.inbox-own-only",
    "title": "Each person sees only their own messages and notification preferences",
    "expected": "The inbox in the top bar shows only messages sent to the signed-in person; marking one read changes nothing for other recipients. Personal settings › Notifications shows and saves only the signed-in person's own preferences, and another member's choices are neither shown nor changed.",
    "permission": true
  }
]
```
