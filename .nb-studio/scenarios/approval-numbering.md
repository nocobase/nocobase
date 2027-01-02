---
function: Approval document numbers
---

```json
[
  {
    "key": "approvals.document-number",
    "title": "An applicant submits requests to an approval that numbers its documents",
    "expected": "A saved draft shows only its ID. The first submission takes the approval's next number, which the lists, the request's header, details and print, its title and its notifications show. Two people submitting at once get different numbers, and another approval counts on its own. A request that is returned and resubmitted, or rejected, keeps its number, and no later request gets it."
  },
  {
    "key": "approvals.numbering-date-formats",
    "title": "An administrator changes how the dates in an approval's document numbers are written",
    "expected": "After importing and enabling a version whose `numbering` combines the year, month and day in another way, such as `CG-{{YYYY-MM}}-{{0000}}`, `CG/{{YYYY}}/{{MM}}/{{0000}}` or `BX{{YYMMDD}}{{000}}`, the next submission shows its number in that form. The sequence restarts with the smallest date unit in the format, and changing `{{YYYYMM}}` to `{{YYYY-MM}}` goes on from the month's last sequence. Requests submitted earlier keep their numbers."
  },
  {
    "key": "approvals.numbering-invalid-date",
    "title": "An administrator checks a version whose number format has an incomplete date",
    "expected": "The version cannot be enabled. Its problems name the position in the format and what is missing: the year for `{{MM}}`, the month for `{{YYYY-DD}}`, and both for `{{DD}}`."
  },
  {
    "key": "approvals.document-number-search",
    "title": "A person finds a numbered request",
    "expected": "The number, or part of it in any case, and the original ID, with or without #, both find the request in the Approval center and in approval administration. Requests submitted before the approval had a number format still show and are found by their ID."
  },
  {
    "key": "approvals.numbering-community-basic",
    "title": "An administrator checks how an approval numbers its documents without Approvals Pro",
    "expected": "The Display tab has a Document number section that shows the approval's number format as text, or says that none is set and documents show their ID, without a control that changes it. Basic info has no such section."
  }
]
```
