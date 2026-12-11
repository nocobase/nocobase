---
function: Notification delivery and inbox
---

```json
[
  {
    "key": "notifications.inbox",
    "title": "A recipient opens the in-app inbox",
    "expected": "A notification sent to that recipient appears in their inbox with its title and body.",
    "permission": true
  },
  {
    "key": "notifications.mark-read",
    "title": "A recipient reads one unread notification",
    "expected": "The notification no longer contributes to the unread indicator.",
    "permission": true
  },
  {
    "key": "notifications.mark-unread",
    "title": "A recipient makes a read notification unread",
    "expected": "The notification is shown as unread again.",
    "permission": true
  },
  {
    "key": "notifications.mark-all-read",
    "title": "A recipient clears the unread inbox",
    "expected": "The recipient's unread badge is cleared.",
    "permission": true
  },
  {
    "key": "notifications.delete",
    "title": "A recipient removes an inbox message",
    "expected": "The removed message is absent after inbox refresh.",
    "permission": true
  },
  {
    "key": "notifications.inbox-filter",
    "title": "A recipient narrows the inbox to unread messages of one notification category",
    "expected": "After choosing the Unread tab and a category in the single type dropdown, the list shows only that category's unread messages and the address keeps both choices when the page is reloaded."
  },
  {
    "key": "notifications.inbox-narrow-screen",
    "title": "A recipient reads a message on a phone",
    "expected": "On a phone-width screen the inbox shows the list first; opening a message shows it full width with a back button, and going back shows the list again without horizontal scrolling."
  },
  {
    "key": "notifications.popover-read-all-failed",
    "title": "A recipient marks everything read from the top bar while the server fails",
    "expected": "An error toast says not everything could be marked read, and the messages keep their unread state."
  },
  {
    "key": "notifications.popover-load-failed",
    "title": "A recipient opens the top bar inbox while messages cannot load",
    "expected": "The popover says the inbox could not be loaded with a Retry button instead of saying there are no messages, and Retry lists the messages once the server answers again."
  },
  {
    "key": "notifications.preferences",
    "title": "A recipient changes a notification channel preference",
    "expected": "The personal notifications page shows the saved preference.",
    "permission": true
  },
  {
    "key": "notifications.preferences-save-failed",
    "title": "A recipient's preference change cannot be saved",
    "expected": "The switch returns to its previous position and an error toast says the choice could not be saved; the other switches stay usable throughout."
  },
  {
    "key": "notifications.preferences-empty",
    "title": "A recipient opens personal notification settings when no notification offers a choice",
    "expected": "The Notification preferences card explains that notifications whose channels they can choose will appear there, and the page shows no empty table."
  },
  {
    "key": "notifications.preferences-narrow-screen",
    "title": "A recipient changes a notification preference on a phone",
    "expected": "On a phone-width screen each notification shows as a card with one labeled switch per channel, without horizontal scrolling, and the change is kept after reloading."
  },
  {
    "key": "notifications.settings",
    "title": "An administrator reviews notifications settings",
    "expected": "The notification settings page displays the configured channels and message kinds.",
    "permission": true
  },
  {
    "key": "notifications.preview",
    "title": "An administrator previews a message template",
    "expected": "The preview renders the template with the supplied sample values.",
    "permission": true
  },
  {
    "key": "notifications.test-channel",
    "title": "An administrator sends a test notification",
    "expected": "The configured test destination receives the previewed notification.",
    "permission": true,
    "requires": ["mail"]
  },
  {
    "key": "notifications.retry-delivery",
    "title": "An administrator retries a failed notification delivery",
    "expected": "The delivery history shows a fresh attempt for the same message.",
    "permission": true
  },
  {
    "key": "notifications.retry-required-channel",
    "title": "A recipient gets a notification after the required inbox channel recovers",
    "expected": "The recipient's inbox contains exactly one copy after the application retries the same notification event following the outage."
  },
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
