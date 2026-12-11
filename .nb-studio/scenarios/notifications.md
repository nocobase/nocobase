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
    "key": "notifications.inbox-narrow-panel",
    "title": "A recipient reads a message with the Agent panel open",
    "expected": "With the Agent panel open beside the inbox, the page shows one column: opening a message shows it full width with Back to the list, and going back shows the list again without horizontal scrolling."
  },
  {
    "key": "notifications.popover-mark-read",
    "title": "A recipient marks one message read from the top bar",
    "expected": "In the top bar inbox popover, each message shows a one-line summary; marking an unread message read removes its unread dot and lowers the badge without leaving the current page."
  },
  {
    "key": "notifications.popover-load-failed",
    "title": "A recipient opens the top bar inbox while messages cannot load",
    "expected": "The popover says the inbox could not be loaded with a Retry button instead of saying there are no messages, and Retry lists the messages once the server answers again."
  },
  {
    "key": "notifications.inbox-preferences-link",
    "title": "A recipient goes from the inbox to their notification preferences",
    "expected": "The Notification preferences button on the inbox page and the link in the top bar popover open Personal settings › Notifications; an application without that page shows neither."
  },
  {
    "key": "notifications.preferences",
    "title": "A recipient changes a notification channel preference",
    "expected": "The personal notifications page shows the saved preference.",
    "permission": true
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
