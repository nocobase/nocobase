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
    "key": "approvals.document-number-search",
    "title": "A person finds a numbered request",
    "expected": "The number, or part of it in any case, and the original ID, with or without #, both find the request in the Approval center and in approval administration. Requests submitted before the approval had a number format still show and are found by their ID."
  },
  {
    "key": "approvals.numbering-read-only",
    "title": "An administrator reads how an approval numbers its documents",
    "expected": "Basic information shows the version's number format, an example for today, and when the sequence restarts with the time zone of its dates, with nothing to change. A version without a format says documents show their ID."
  }
]
```
