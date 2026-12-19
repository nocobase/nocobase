---
'@nocobase/app-plugin-mail': minor
---

Align Mail's pages with the rest of the application and edit the runtime settings in place.

- Buttons, inputs, dialogs, menus, badges and date fields take the application template's sizes and styles, in both densities and in dark mode.
- System settings › Mailboxes › Runtime configuration is one form with a save bar that appears once something changed, instead of a dialog for each group.
- Page tabs, status filters, tables and pagination look and work as on other pages. The numbered pages and the page jump are gone.
- Deleting a message permanently, applying a template and sending without a subject ask in a dialog of the application, and a scheduled send uses a calendar with a time and refuses a time in the past.
- An open date calendar no longer loses a click when the form around it renders again, and an HTML message no longer cuts off its last line.
- The Mail list pages by conversation: a page holds up to 50 conversations, its count and Select all agree, a conversation no longer appears on two pages, and an action on a conversation reaches all of its matching messages. `GET /api/mail/conversations` (`MailClient.listConversations()`) answers these rows, and `MailMessageList` takes them as `rows`; its `messages` prop still works and is deprecated, because it cannot keep a conversation on one page.
