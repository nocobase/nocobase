---
function: Notification message templates
---

```json
[
  {
    "key": "notifications.api-key-language",
    "title": "An administrator reviews API key reminders in the selected language",
    "expected": "Both reminder templates display translated names, rules, triggers, recipients, language policies, and variable descriptions in the selected interface language."
  },
  {
    "key": "notifications.direct-mode",
    "title": "An administrator identifies a direct-only template",
    "expected": "The template list marks the template Direct only and shows no count for the last 7 days. Its details say that it is sent synchronously only and never recorded in the delivery log, show no policy people can change, and editing the text cannot change the delivery mode.",
    "permission": true
  },
  {
    "key": "notifications.kinds-columns",
    "title": "An administrator compares the channel policies of notification kinds",
    "expected": "The table has one column per message family the kinds use, shows Always, On by default or Off by default in each, marks a family without a configured channel with a warning icon beside its one-line column name whose tooltip, on hover and keyboard focus, says that no channel is set up and points to the Channels tab, and a disabled channel adds no column of its own."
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
    "expected": "After confirming, a Built-in text restored message appears, the custom title and body are removed and the drawer reads Using the built-in text. If somebody else saved the text meanwhile, nothing is removed and the drawer says so."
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
    "expected": "A stale save for the same channel and language keeps the draft and reports the conflict in both a toast and an inline notice. The notice stays while the administrator types and Save stays off until they choose Discard my edits and load the latest, which shows the newer text."
  },
  {
    "key": "notifications.email-manual-link",
    "title": "A recipient opens the record linked from a notification email",
    "expected": "A safe destination is available in the plain text and HTML email. Template text containing angle brackets appears as text.",
    "requires": ["mail"]
  }
]
```
