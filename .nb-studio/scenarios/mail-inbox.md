---
function: Mailbox and message management
---

```json
[
  {
    "key": "mail-inbox.open",
    "title": "A user opens a message from their mailbox",
    "expected": "The opened message shows the subject and body of the selected message.",
    "permission": true
  },
  {
    "key": "mail-inbox.team",
    "title": "A team member opens an authorized shared mailbox",
    "expected": "The team member can read the intended shared message under the assigned access.",
    "permission": true
  },
  {
    "key": "mail-inbox.search",
    "title": "A user searches mail by subject",
    "expected": "The mailbox shows messages that match the supplied subject search.",
    "permission": true
  },
  {
    "key": "mail-inbox.update",
    "title": "A user changes a message's read or flagged state",
    "expected": "The selected message shows the updated state after refresh.",
    "permission": true
  },
  {
    "key": "mail-inbox.label",
    "title": "A user applies a label to a message",
    "expected": "The message appears in the chosen label's filtered list.",
    "permission": true
  },
  {
    "key": "mail-inbox.note",
    "title": "A user leaves a message's private note without saving it",
    "expected": "Cancel, the close button, Escape, clicking outside and browser Back ask before unsaved text is discarded, and Keep editing keeps the dialog and its text.",
    "permission": true
  },
  {
    "key": "mail-inbox.note-save",
    "title": "A user saves a message's private note after a failed attempt",
    "expected": "The failed save keeps the dialog open with the text and the reason above it; saving again closes the dialog, reports Note saved and shows the note on the message after refresh.",
    "permission": true
  },
  {
    "key": "mail-inbox.move",
    "title": "A user moves a message to another folder",
    "expected": "The message appears under the destination folder on the connected account.",
    "permission": true,
    "requires": ["mail"]
  },
  {
    "key": "mail-inbox.delete",
    "title": "A user deletes a disposable message",
    "expected": "The message leaves the original folder according to the mailbox's delete behavior.",
    "permission": true,
    "requires": ["mail"]
  },
  {
    "key": "mail-inbox.retry-content",
    "title": "A user retries loading a stored message body",
    "expected": "The requested message shows its body and its attachments once retrieval succeeds.",
    "permission": true,
    "requires": ["mail"]
  },
  {
    "key": "mail-inbox.forward-unloaded",
    "title": "A user forwards a message whose body has not been downloaded",
    "expected": "The forward draft opens with the original message's full body.",
    "permission": true,
    "requires": ["mail"]
  },
  {
    "key": "mail-inbox.hostile-html",
    "title": "A user opens, replies to and forwards a message whose HTML hides forms, scripts or vector graphics",
    "expected": "The message, the reply and the forward show only the readable text and images; the mailbox keeps working and nothing in the message runs or loads pages of the application.",
    "requires": ["mail"]
  },
  {
    "key": "mail-inbox.bulk-update",
    "title": "A mail manager updates the selected Team mailboxes messages together",
    "expected": "Only the selected messages show the requested change, marking read and archiving only after the manager confirms, and the page reports how many succeeded and failed.",
    "permission": true
  },
  {
    "key": "mail.team-view-vs-process",
    "title": "Team mailboxes lets supervisors read members' mail and only processors change it",
    "expected": "With the Team mailboxes page and View, a supervisor can read synchronized messages without marking them as read. Process also enables batch changes. The page alone reveals no messages.",
    "permission": true,
    "requires": ["mail"]
  },
  {
    "key": "mail-inbox.batch",
    "title": "A user applies one action to several conversations at once",
    "expected": "The checked conversations are marked read or unread, archived, labeled or, after confirmation, deleted, and the user is told how many succeeded and failed.",
    "permission": true
  },
  {
    "key": "mail-inbox.empty-last-page",
    "title": "A user clears every message on the last page of a mailbox list",
    "expected": "Mailboxes and Team mailboxes return to the last page that still has mail with the same folder, search and filters, and the footer shows the remaining total; the empty message appears only when nothing is left.",
    "permission": true,
    "requires": ["mail"]
  },
  {
    "key": "mail-inbox.quick-actions",
    "title": "A user stars, marks, archives or deletes a conversation from its list row",
    "expected": "The conversation shows the change without being opened, the row's actions stay disabled until the change finishes, and deleting from Trash asks for confirmation first.",
    "permission": true
  },
  {
    "key": "mail-inbox.participant-filter",
    "title": "A user filters mail by a sender or recipient address or domain",
    "expected": "The list shows only matching mail, the active filter appears as a removable chip, and an incomplete address is explained without filtering.",
    "permission": true
  },
  {
    "key": "mail-inbox.counts",
    "title": "A user sees how much mail awaits in the mailbox sidebar",
    "expected": "Inbox, Drafts and Unread show counts for the selected account and update after messages are read.",
    "permission": true
  },
  {
    "key": "mail.team-filters",
    "title": "A supervisor narrows Team mailboxes by member, account, participant, read status, star and folder",
    "expected": "The list shows only matching synchronized messages, an invalid participant is reported as typed, and resetting restores the full list. On a phone, the filters beyond member and keyword open from a Filter button and the ones in use show as removable chips.",
    "permission": true,
    "requires": ["mail"]
  },
  {
    "key": "mail.team-detail",
    "title": "A supervisor reads a member's message in Team mailboxes",
    "expected": "The detail shows the sender, every recipient, the folder, inline images in the body and downloadable attachments, moves to the previous or next message, and explains a body not yet downloaded instead of offering to retry it.",
    "permission": true,
    "requires": ["mail"]
  },
  {
    "key": "mail.team-private-drafts",
    "title": "A supervisor browses Team mailboxes while a member keeps an unsent draft with a note, to-do and labels",
    "expected": "Team mailboxes lists and opens the member's synchronized mail without the unsent draft or its attachments, and shows none of the member's notes, to-dos or labels.",
    "permission": true,
    "requires": ["mail"]
  },
  {
    "key": "mail-inbox.route-sidebar",
    "title": "A user opens Mail from another page",
    "expected": "The application's sidebar turns into the Mail navigation: its header shows a back arrow with the title Mailboxes and, on a desktop, the small application logo; below it are a full-width Compose button for people with a mail account, the account picker, Inbox, Unread, Starred, Sent, Drafts, Archive, Spam and Trash, the accounts' own folders and the labels, with unread inbox mail counted in red; the folder icons and names line up with the footer's entries; its footer shows Team mailboxes, Mail settings and Mail administration to the people allowed to open them, and the page shows only the message list and the conversation.",
    "permission": true
  },
  {
    "key": "mail-inbox.account-mark",
    "title": "A user reads the message list with one or several connected accounts",
    "expected": "With one account no row names it; with two or more, each row under All accounts shows the account its message belongs to."
  },
  {
    "key": "mail-inbox.all-accounts-folders",
    "title": "A user with several accounts opens Archive under All accounts",
    "expected": "The list shows the archived mail of every connected account, and Spam and Trash do the same for their folders."
  },
  {
    "key": "mail-inbox.pick-from-page",
    "title": "A user picks a folder in the Mail sidebar while Team mailboxes is open",
    "expected": "The Mail page shows that folder's messages without a full page reload, and the sidebar marks the folder as chosen; coming back from Team mailboxes or Mail settings keeps the same folder chosen."
  },
  {
    "key": "mail-inbox.collapsed-sidebar",
    "title": "A user collapses the Mail sidebar to icons",
    "expected": "Every folder, each account's own folders and every label remain as icons whose tooltips name them, and unread inbox mail shows as a red dot on the Inbox icon."
  },
  {
    "key": "mail-inbox.phone-drawer",
    "title": "A phone user picks a folder from the Mail drawer",
    "expected": "The drawer closes and the Mail page lists the picked folder's messages."
  },
  {
    "key": "mail-inbox.compose-from-page",
    "title": "A phone user writes a message from Team mailboxes",
    "expected": "Compose in the drawer opens the composer, which stays open with what was typed when the drawer closes and when the user moves to Mail settings, and the sent message appears in Sent.",
    "requires": ["mail"]
  },
  {
    "key": "mail-inbox.back-to-origin",
    "title": "A user goes from a business page through Mail and Mail settings to Mail administration and leaves with Back",
    "expected": "Back in Mail administration returns to the Mail settings page the user left, and Back there returns to the business page Mail was opened from, such as Orders."
  },
  {
    "key": "mail-inbox.other-window-changes",
    "title": "A user keeps Team mailboxes open while mail arrives or an account loses its authorization in another window",
    "expected": "The unread counts in the Mail sidebar and the red mark beside Mail settings update without reloading the page."
  },
  {
    "key": "mail-inbox.team-only-landing",
    "title": "A compliance reviewer who may only read Team mailboxes opens Mail",
    "expected": "Mail opens on Team mailboxes; the sidebar shows no Compose, folders, labels or Mail settings.",
    "permission": true
  },
  {
    "key": "mail-inbox.header-button",
    "title": "A user sees Mail in the main sidebar by default and only in the header when an application enables the optional header button",
    "expected": "With no headerActionsMenu configured, Mail appears in the main sidebar with its unread count and does not appear beside the account menu; when an application adds headerAction('mail') in client/config/header-menu.ts or passes mail({ headerAction: true }), the Mail button beside the account menu shows the unread count and opens Mail, and turning it off or leaving out the Mail workspace shows no button."
  },
  {
    "key": "mail-inbox.lazy-navigation",
    "title": "A user works on other pages without opening Mail",
    "expected": "No mailbox list, folder or label request is sent until the user opens a Mail page."
  },
  {
    "key": "mail-inbox.former-addresses",
    "title": "A user opens a bookmark or OAuth return address to a former Mail address",
    "expected": "/mail, /mail/team and /mail/accounts open Mailboxes at /mailboxes, Team mailboxes at /mailboxes/team and Mail settings at /mailboxes/accounts with the query parameters, such as mailAuthorization=success&mailAccountId=…, and the hash kept, without a full page reload, and Back does not return to the former address."
  },
  {
    "key": "mail-inbox.phone-back",
    "title": "A phone user goes back from an open message",
    "expected": "Browser Back or the back gesture returns to the message list with its page and scroll position kept, and the next one leaves Mail. After the Back to message list button, a single Back leaves Mail."
  }
]
```
