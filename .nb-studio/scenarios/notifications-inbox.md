---
function: Reading and browsing inbox messages
---

```json
[
  {
    "key": "notifications-inbox.popover-open",
    "title": "A recipient opens an unread message from the top bar",
    "expected": "The inbox page shows that message, the unread count goes down by one at once, and the message stays read after a reload."
  },
  {
    "key": "notifications-inbox.link-open",
    "title": "A recipient follows a link to an unread message",
    "expected": "The linked message is shown and becomes read. Opening the inbox without a link shows the first message but leaves it unread."
  },
  {
    "key": "notifications-inbox.scroll-more",
    "title": "A recipient browses older messages",
    "expected": "Scrolling near the end of the list adds the next messages without pressing Load more, until every message is listed."
  },
  {
    "key": "notifications-inbox.filter-older",
    "title": "A recipient filters for older messages behind many newer ones",
    "expected": "After choosing Earlier, the list shows the older messages without pressing Load more, even when the newest messages all arrived today."
  },
  {
    "key": "notifications-inbox.pending-older",
    "title": "A recipient finds every pending item in an application whose sources do not all count theirs",
    "expected": "Pending also lists the waiting items that sit behind many newer messages, and Load more stays available until every message has been checked."
  },
  {
    "key": "notifications-inbox.popover-open-failed",
    "title": "A recipient opens a message from the top bar while it cannot be marked read",
    "expected": "The message is shown and stays unread, and an error toast says the request failed."
  },
  {
    "key": "notifications-inbox.record-link",
    "title": "A recipient goes from a message to the record it is about",
    "expected": "The message's details show what happened as a plain title and the record's name under it as a link, which opens that record. A message that names no record links from its title."
  },
  {
    "key": "notifications-inbox.type-filter",
    "title": "A recipient filters messages by type in an application without decisions",
    "expected": "The type filter lists only types that messages can have, without Decisions."
  },
  {
    "key": "notifications-inbox.back-to-list",
    "title": "A recipient on a phone goes back from a message opened in the inbox",
    "expected": "Back returns to the inbox list with the same filter and scroll position. The next Back leaves the inbox for the page before it."
  }
]
```
