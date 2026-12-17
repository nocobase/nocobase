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
    "key": "notifications.badge-live",
    "title": "A recipient notices a new notification without opening the inbox",
    "expected": "While the recipient stays on another page with the inbox closed, the top bar badge goes up as soon as the notification is sent, without reloading, and every tab they have open shows the same count."
  },
  {
    "key": "notifications.badge-other-tab",
    "title": "A recipient reads a notification in one tab while another tab is open",
    "expected": "The top bar badge in the other tab goes down at the same moment, without reloading, and the message shows as read there when its inbox is opened."
  },
  {
    "key": "notifications.badge-reconnect",
    "title": "A recipient catches up on notifications sent while their connection was down",
    "expected": "Once the network comes back, the top bar badge counts the notifications that arrived meanwhile, without reloading the page."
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
    "title": "An administrator reviews the configured channels",
    "expected": "System settings › Notifications lists every channel from config.yml with its type name, whether it reaches users and its last-24-hour results, with no way to add or edit a channel; the channel name opens its settings with each secret shown only as Set or Not set.",
    "permission": true
  },
  {
    "key": "notifications.channel-attention",
    "title": "An administrator finds the channels that need fixing",
    "expected": "A DingTalk channel without a signing secret and an SMS channel without a source of phone numbers are marked Needs attention with a one-line reason, and the SMS channel's Test button is disabled with that reason."
  },
  {
    "key": "notifications.channel-guide",
    "title": "An administrator copies a config.yml example for a channel type",
    "expected": "How to add or change a channel offers only the channel types the installed plugins provide plus the retry policy, and each tab's config.yml example and development agent prompt can be copied."
  },
  {
    "key": "notifications.fresh-setup",
    "title": "An administrator opens notification settings before configuring any channel",
    "expected": "Only the built-in in-app channel is listed, followed by a note that other channels are added in config.yml with a How to add a channel button, and the retry policy is marked Default."
  },
  {
    "key": "notifications.kinds-columns",
    "title": "An administrator compares the channel policies of notification kinds",
    "expected": "The table has one column per message family the kinds use, shows Always, On by default or Off by default in each, marks a family without a configured channel as No channel set up, and a disabled channel adds no column of its own."
  },
  {
    "key": "notifications.preview",
    "title": "An administrator previews a message template",
    "expected": "The kind drawer previews its text with sample data; edited text previews as typed, and an unknown variable is reported in the preview while the rest of the drawer stays.",
    "permission": true
  },
  {
    "key": "notifications.kind-text-edit",
    "title": "An administrator changes the text of a notification kind",
    "expected": "After the title or body is edited and saved, a Text saved message appears, the drawer reads Using custom text and the preview shows the new text with sample data.",
    "permission": true
  },
  {
    "key": "notifications.kind-text-discard",
    "title": "An administrator leaves a notification kind with unsaved text",
    "expected": "Closing the drawer or switching the language or channel prompts the administrator to discard unsaved changes. Keep editing preserves the current draft."
  },
  {
    "key": "notifications.kind-text-restore",
    "title": "An administrator restores the built-in text of a notification kind",
    "expected": "After confirming, the custom title and body are removed and the drawer reads Using the built-in text."
  },
  {
    "key": "notifications.insert-variable",
    "title": "An administrator inserts variables into a notification title and body",
    "expected": "Each field’s Insert variable menu places the selected variable at that field’s cursor or replaces its selection, even if the other field had focus. The saved channel preview shows the sample values in those positions."
  },
  {
    "key": "notifications.channel-template",
    "title": "An administrator customizes the English email for a notification kind",
    "expected": "The saved email preview shows the edited text with sample values. The in-app message and emails in other languages keep their original text.",
    "permission": true
  },
  {
    "key": "notifications.channel-restore",
    "title": "An administrator restores one channel’s default message",
    "expected": "The selected channel and language show the built-in text again. Other custom versions remain available."
  },
  {
    "key": "notifications.channel-conflict",
    "title": "An administrator avoids overwriting a newer template",
    "expected": "A stale save for the same channel and language preserves the draft and offers Reload to view the latest saved text."
  },
  {
    "key": "notifications.email-manual-link",
    "title": "A recipient reads a notification whose email template omits the record link",
    "expected": "The email contains the template text without a link, even when the notification has a destination.",
    "requires": ["mail"]
  },
  {
    "key": "notifications.test-channel",
    "title": "An administrator sends a test notification",
    "expected": "The test dialog says who receives the test and cannot be closed while sending; afterwards the channel's last-24-hour counts and the delivery log include the test.",
    "permission": true,
    "requires": ["mail"]
  },
  {
    "key": "notifications.email-route",
    "title": "An assignee opens a task from the assignment email",
    "expected": "The email's Open task link opens the assigned task under the app's public base path.",
    "requires": ["mail"]
  },
  {
    "key": "notifications.email-url",
    "title": "A recipient follows an external link from a notification email",
    "expected": "The external link appears where the template places it in the text, with no extra link at the end.",
    "requires": ["mail"]
  },
  {
    "key": "notifications.email-missing-origin",
    "title": "A recipient receives a notification when the app has no valid public origin",
    "expected": "The email arrives with its message intact and no link to the internal route.",
    "requires": ["mail"]
  },
  {
    "key": "notifications.email-origin-warning",
    "title": "An administrator finds out why emails lack links to the app",
    "expected": "The email channel recommends setting app.publicOrigin or APP_PUBLIC_ORIGIN and its Test button remains available."
  },
  {
    "key": "notifications.email-burst",
    "title": "A notification reaches many people by email at once",
    "expected": "When one notification goes to more recipients than the email channel sends at a time, every recipient receives exactly one email and the delivery log shows each delivery as accepted, or as retrying when the mail server was still busy, never as failed for lack of capacity.",
    "requires": ["mail"]
  },
  {
    "key": "notifications.group-chat-markdown",
    "title": "A team reads a formatted notification in its Feishu or DingTalk group",
    "expected": "A message sent with Markdown formatting appears in the group as formatted text, with its title as the heading and its link clickable, rather than as raw Markdown characters."
  },
  {
    "key": "notifications.retry-delivery",
    "title": "An administrator retries a failed notification delivery",
    "expected": "After a reason is entered, the delivery shows a fresh attempt and the reason in its retry audit, and the failure count above the tabs and on the Delivery log tab goes down.",
    "permission": true
  },
  {
    "key": "notifications.deliveries-pages",
    "title": "An administrator pages through the delivery log",
    "expected": "The log shows the total, the rows per page and Page x of y; moving between pages or changing a filter shows only that page's deliveries, and an in-app delivery names its recipient user."
  },
  {
    "key": "notifications.deliveries-recipient-masked",
    "title": "An administrator looks up an email delivery in the delivery log",
    "expected": "Searching the full address finds the delivery, and the log and its drawer show the recipient as ch***@example.com (a phone number as +86138****8000), never the whole address."
  },
  {
    "key": "notifications.test-channel-rate-limited",
    "title": "An administrator sends test notifications in quick succession",
    "expected": "After ten tests within a minute, the next test reports too many requests and how many seconds to wait, and no further test reaches the channel."
  },
  {
    "key": "notifications.retry-required-channel",
    "title": "A recipient gets a notification after the required inbox channel recovers",
    "expected": "The recipient's inbox contains exactly one copy after the application retries the same notification event following the outage."
  },
  {
    "key": "notifications.settings-read-vs-manage",
    "title": "Notification settings show channels to readers and test sends to managers",
    "expected": "A member with page access and Read sees channels with secrets masked, notification kinds, and delivery logs without message contents. Test sends and retries require Manage. A read-only API key can list channels without page access.",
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
