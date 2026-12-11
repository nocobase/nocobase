---
function: Agent skills
---

```json
[
  {
    "key": "agent-skills.list",
    "title": "An administrator opens a registered skill",
    "expected": "The Skills page opens the selected skill's description and current version.",
    "permission": true
  },
  {
    "key": "agent-skills.create",
    "title": "An administrator creates a skill",
    "expected": "The skill appears under its saved name and content.",
    "permission": true
  },
  {
    "key": "agent-skills.edit",
    "title": "An administrator updates a skill",
    "expected": "The skill detail shows the edited content as its current version.",
    "permission": true
  },
  {
    "key": "agent-skills.restore",
    "title": "An administrator restores an earlier skill version",
    "expected": "The selected earlier content becomes the current skill content.",
    "permission": true
  },
  {
    "key": "agent-skills.import",
    "title": "An administrator imports a skill package",
    "expected": "The imported skill appears with the expected files and description.",
    "permission": true
  },
  {
    "key": "agent-skills.attach",
    "title": "An administrator attaches a skill to an agent or runtime",
    "expected": "The configuration lists the selected skill for the intended target.",
    "permission": true
  },
  {
    "key": "agent-skills.remove",
    "title": "An administrator deletes a disposable skill",
    "expected": "The deleted skill disappears from the Skills list.",
    "permission": true
  },
  {
    "key": "agent-skills.find",
    "title": "A member finds a skill and sees whether it is attached globally",
    "expected": "The skills table has a Global column tagging skills every run gets; searching by name or description and filtering by global attachment narrow it, 20 per page, and Clear filters shows all again."
  },
  {
    "key": "agent-skills.keep-draft",
    "title": "An editor keeps an unsaved skill draft",
    "expected": "While editing a skill, switching its global attachment or another person's save keeps the draft and shows the newer-version banner with saving held back; following a link away or using Back asks Discard changes? first. A member who only reads skills opening /skills/new is told creating needs permission to manage skills.",
    "permission": true
  }
]
```
