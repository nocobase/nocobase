---
function: "Projects and project access"
---

```json
[
  {
    "key": "projects.browse",
    "title": "A member opens their project",
    "expected": "The project page shows the selected project's details and issues visible to that member.",
    "permission": true
  },
  {
    "key": "projects.create",
    "title": "A project administrator creates a project",
    "expected": "The newly named project appears in the Projects list.",
    "permission": true
  },
  {
    "key": "projects.edit",
    "title": "A project administrator edits project details",
    "expected": "The project's header shows the saved name after a refresh.",
    "permission": true
  },
  {
    "key": "projects.visibility",
    "title": "A project administrator makes a project private",
    "expected": "Members retain access and nonmembers can no longer open the project or its issues.",
    "permission": true
  },
  {
    "key": "projects.start",
    "title": "A project administrator starts a planned project",
    "expected": "The project status shows In Progress.",
    "permission": true
  },
  {
    "key": "projects.pause",
    "title": "A project administrator pauses an active project",
    "expected": "The project status shows Paused.",
    "permission": true
  },
  {
    "key": "projects.complete",
    "title": "A project administrator completes a project",
    "expected": "The project status shows Completed.",
    "permission": true
  },
  {
    "key": "projects.cancel",
    "title": "A project administrator cancels a project",
    "expected": "The project status shows Canceled.",
    "permission": true
  },
  {
    "key": "projects.resume",
    "title": "A project administrator resumes a paused project",
    "expected": "The project status returns to In Progress.",
    "permission": true
  },
  {
    "key": "projects.delete",
    "title": "A project administrator removes a disposable project",
    "expected": "The deleted project disappears from the available project list.",
    "permission": true
  },
  {
    "key": "projects.member-add",
    "title": "A project administrator adds a member",
    "expected": "The invited user appears among the project's members and can open the private project.",
    "permission": true
  },
  {
    "key": "projects.member-remove",
    "title": "A project administrator removes a member",
    "expected": "The removed user no longer has access granted solely through membership.",
    "permission": true
  },
  {
    "key": "projects.invite",
    "title": "A project administrator sends a project invitation",
    "expected": "The pending invitation shows the intended recipient and project.",
    "permission": true
  },
  {
    "key": "projects.accept-invite",
    "title": "An invitee joins the intended project",
    "expected": "The invitee appears as a member of the project named on the invitation.",
    "permission": true
  },
  {
    "key": "projects.resend-invite",
    "title": "An administrator resends a project invitation",
    "expected": "The intended test inbox receives a renewed invitation to that project.",
    "permission": true,
    "requires": [
      "mail"
    ]
  },
  {
    "key": "projects.revoke-invite",
    "title": "A project administrator withdraws a project invitation",
    "expected": "The invitee can no longer use the withdrawn invitation to join.",
    "permission": true
  },
  {
    "key": "projects.resource-add",
    "title": "A project administrator adds a project resource",
    "expected": "The project lists the new resource under its displayed name.",
    "permission": true
  },
  {
    "key": "projects.resource-edit",
    "title": "A project administrator changes a resource",
    "expected": "The project resource list shows the updated resource details.",
    "permission": true
  },
  {
    "key": "projects.resource-remove",
    "title": "A project administrator removes a resource",
    "expected": "The resource disappears from the project without removing the project.",
    "permission": true
  }
]
```
