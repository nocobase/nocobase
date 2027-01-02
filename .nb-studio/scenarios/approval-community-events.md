---
function: Community approval events and plugin conditions
---

```json
[
  {
    "key": "approvals.community-events",
    "title": "An administrator reviews the events of a repository-managed approval",
    "expected": "The Flow tab switches between the diagram, the node list and Events, and the page has no Events tab of its own. Events takes the whole width, without a step's details beside it, and lists the moments of the applicant, each step and the end in flow order, marks which have an event and which can block, and can show only the defined ones. Choosing a moment says when it runs; its event shows the name, kind, description, whether it blocks, what it reads, writes, calls or sets, and its code, closed until opened. In the diagram and the node list each step shows its number of events, and a step's Events tab and the End show the same details. Nothing adds, edits or asks the Agent to change an event."
  },
  {
    "key": "approvals.community-events-empty",
    "title": "An administrator opens the events of an approval without events",
    "expected": "Events in the Flow tab shows No events yet with one sentence saying when events run, without an empty list or an add button."
  },
  {
    "key": "approvals.community-event-write",
    "title": "An applicant submits a request whose hook writes to a main database collection",
    "expected": "In the community edition the business record and the request are saved together; when the hook fails, neither is saved."
  },
  {
    "key": "approvals.department-conditions-build",
    "title": "A developer builds an application whose approval is assigned to the applicant's department leaders",
    "expected": "With the Department plugin registered, approvals check and pnpm build accept the department conditions without starting the application, and invalid parameters are reported as SCHEMA at their path. Without the plugin both report FEATURE_UNAVAILABLE at the condition."
  }
]
```
