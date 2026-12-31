---
function: Notification delivery log
---

```json
[
  {
    "key": "notifications.skipped",
    "title": "An administrator investigates recipients skipped in a dispatch",
    "expected": "The Skipped filter of the delivery log lists the sends that left people out, with the reasons and counts, even if nobody received the message. Opening one shows what each reason means and who was skipped on which channel; a delivery of the same send leads there and back. Email addresses and phone numbers are masked and the message text is not shown.",
    "permission": true
  },
  {
    "key": "notifications.retention",
    "title": "An administrator sets how long notification history is kept",
    "expected": "Under Delivery log in Runtime settings, a one-day retention period displays “1 day” and the saved period and batch size survive a reload without a restart notice. Zero keeps records forever. A negative number is reported as out of range and a fraction as not a whole number, and the previous value stays.",
    "permission": true
  },
  {
    "key": "notifications.retry-delivery",
    "title": "An administrator retries a failed notification delivery",
    "expected": "After a reason is entered, the delivery shows a fresh attempt and the reason in its retry audit, and the failed delivery leaves the Failed filter of the delivery log.",
    "permission": true
  },
  {
    "key": "notifications.deliveries-fix-failure",
    "title": "An administrator finds out why a delivery failed and how to fix it",
    "expected": "The Result column of the failed delivery states the precise cause. Its drawer shows the error code, the cause, a How to fix section and, when a setting fixes it, a link that opens that setting; each failed attempt states its own cause. The texts follow the interface language."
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
    "key": "notifications.deliveries-source",
    "title": "An administrator finds the deliveries of a business record by its number",
    "expected": "Searching the record's number, such as PO-000005, lists its deliveries; the list and the drawer show that number as a link that opens the record's page, while deliveries sent without a number still show the source type and ID."
  },
  {
    "key": "notifications.deliveries-default-range",
    "title": "An administrator opens the delivery log when nothing was sent in the last 7 days",
    "expected": "The page says there are no deliveries in this time range and suggests a longer one, and the time range and filters stay in place. It says that there are no deliveries at all only with the range All and no filter."
  }
]
```
