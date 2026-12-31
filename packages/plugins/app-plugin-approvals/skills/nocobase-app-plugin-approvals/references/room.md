# Pure approval

Start with the [shared files](recipes.md). Replace matching files and add the files below.

> “Let staff ask to borrow a meeting room. The manager approves, and only the requester edits the form.”

The shared title field holds the room and time as a short description. Add separate date fields if the request calls for them.

**`approval.json`**

```json
{ "name": "Room booking", "title": "{{title}}", "summary": ["title"] }
```

**`tests/room.test.json`**

```json
{
  "title": "Staff ask to borrow a meeting room and the manager approves",
  "steps": [
    {
      "expect": "path",
      "startable": true,
      "values": { "title": "Room A at 2 pm" },
      "nodes": ["mgr"],
      "assignees": { "mgr": ["manager"] }
    },
    { "expect": "visible", "node": "start", "editable": ["title"] },
    { "action": "submit", "values": { "title": "Room A at 2 pm" } },
    { "expect": "visible", "node": "mgr", "readonly": ["title"] },
    {
      "action": "approve",
      "as": "manager",
      "values": { "title": "Different room" },
      "expectError": { "reason": "FIELD_NOT_WRITABLE" }
    },
    { "action": "approve", "as": "manager" },
    { "expect": "document", "status": "approved", "title": "Room A at 2 pm" }
  ]
}
```

**Report example**

- **Candidate** — Room booking, `room-booking` v1, `/main/settings/approvals/flows/room-booking/1/flow`.
- **Verified** — Check clear. The routing case assigned the manager. Room booking and applicant-only editing passed.
- **Adjustable** — Room and time share one field. The manager role can be changed.
- **Handoff** — Approval publisher reviews v1, chooses **Use this version** if needed and enables the approval in the designer.
