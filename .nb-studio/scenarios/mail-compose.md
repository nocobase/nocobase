---
function: Mail drafts and sending
---

```json
[
  {
    "key": "mail-compose.save-draft",
    "title": "A user saves a mail draft",
    "expected": "The Drafts folder reopens the message with the saved recipients, subject, and body.",
    "permission": true
  },
  {
    "key": "mail-compose.draft-conflict",
    "title": "A user resolves conflicting versions of a draft",
    "expected": "The reopened draft displays the chosen version.",
    "permission": true,
    "requires": ["mail"]
  },
  {
    "key": "mail-compose.untouched",
    "title": "A user opens a new message without changing it",
    "expected": "The composer, with or without a default signature, does not say Unsaved changes until the user edits the message, and closing it untouched leaves nothing in Drafts."
  },
  {
    "key": "mail-compose.missing-recipient",
    "title": "A user sends a message without a recipient",
    "expected": "Leaving the empty To field shows no error; Send asks for at least one recipient and puts the cursor in To, and the message disappears as soon as the user types an address."
  },
  {
    "key": "mail-compose.attach",
    "title": "A user attaches a file to a draft",
    "expected": "The draft shows the uploaded test attachment and its file name.",
    "permission": true
  },
  {
    "key": "mail-compose.send",
    "title": "A user sends a message from a permitted account",
    "expected": "With Send permission the test recipient receives one message. A member with only Use can save a draft but cannot send it.",
    "permission": true,
    "requires": ["mail"]
  },
  {
    "key": "mail-compose.send-bulk",
    "title": "A user sends messages to multiple test recipients",
    "expected": "Each test recipient receives one separate message when the sender has Send permission. Without it, bulk delivery is unavailable.",
    "permission": true,
    "requires": ["mail"]
  },
  {
    "key": "mail-compose.remove-signature",
    "title": "A user sends an edited message without the default signature",
    "expected": "The recipient sees all the text of a multiline body and the quoted content in both plain text and HTML, without the removed signature, even after reopening a draft.",
    "requires": ["mail"]
  },
  {
    "key": "mail-compose.switch-signature",
    "title": "A user changes the signature after writing a multiline message",
    "expected": "The recipient sees only the final signature, exactly once in both plain text and HTML, even after repeated selections.",
    "requires": ["mail"]
  },
  {
    "key": "mail-compose.signature-template-images",
    "title": "A user sends a message whose signature and template contain images",
    "expected": "The test recipient's mail app, such as Gmail on the web, shows the signature and template images in the message body.",
    "requires": ["mail"]
  },
  {
    "key": "mail-compose.forward-files",
    "title": "A user forwards a message with original and newly added files",
    "expected": "The recipient can download each file once with its original name and contents, even when names match. Inline images appear in the body.",
    "requires": ["mail"]
  },
  {
    "key": "mail-compose.forward-draft",
    "title": "A user reopens a saved forward",
    "expected": "The composer lists the original files, including PDFs with a Content-ID, alongside files added to the draft. Images embedded in the body stay out of the attachment list.",
    "requires": ["mail"]
  },
  {
    "key": "mail-compose.forward-scheduled",
    "title": "A user schedules a forward with attachments",
    "expected": "The recipient receives the original files with the scheduled message.",
    "requires": ["mail"]
  },
  {
    "key": "mail-compose.forward-retry",
    "title": "A user retries a failed forward",
    "expected": "The recipient receives the original attachments exactly once.",
    "requires": ["mail"]
  },
  {
    "key": "mail-compose.forward-unavailable",
    "title": "A user forwards a message whose attachment is unavailable",
    "expected": "The composer keeps the typed text and explains why the message was not sent.",
    "requires": ["mail"]
  },
  {
    "key": "mail-compose.forward-size",
    "title": "A user adds files that put a forward over 25 MB",
    "expected": "The composer keeps the draft and explains the total attachment size limit without sending the message.",
    "requires": ["mail"]
  },
  {
    "key": "mail-compose.bulk-forward-unavailable",
    "title": "A user forwards a message separately to several recipients when an original attachment cannot be downloaded",
    "expected": "The sender sees a download error and no recipient receives the forward.",
    "requires": ["mail"]
  }
]
```
