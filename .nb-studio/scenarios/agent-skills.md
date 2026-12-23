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
    "title": "An editor keeps an unsaved skill draft when the skill changes elsewhere",
    "expected": "While editing a skill, switching its global attachment or another person saving a new version keeps the typed draft on screen, shows the newer-version banner and holds back Save new version until the latest version is loaded."
  },
  {
    "key": "agent-skills.leave-draft",
    "title": "An editor is asked before leaving an unsaved skill draft",
    "expected": "With a new skill or an edited skill not yet saved, following a link, the breadcrumb or the browser's Back asks Discard changes? and Keep editing leaves the draft as typed; reloading the tab shows the browser's leave warning."
  },
  {
    "key": "agent-skills.create-permission",
    "title": "A member who only reads skills opens the new skill page",
    "expected": "Opening /settings/skills/new without permission to manage skills shows that creating a skill needs that permission and a link back to the skills list, with no editor; a member who manages skills sees the editor.",
    "permission": true
  },
  {
    "key": "agent-skills.agent-edit",
    "title": "An agent updates a skill for the person it works for",
    "expected": "The skill shows the agent's edit as its current version when both the agent and the person may edit that skill; an agent that was not given managing or editing skills is refused, even for a skill its person created.",
    "permission": true
  },
  {
    "key": "agent-skills.agent-restore",
    "title": "An agent restores an earlier skill version for the person it works for",
    "expected": "The earlier content becomes the skill's current content as a new version, and the version it replaced stays in the history, when both the agent and the person may edit that skill. An agent that was not given managing or editing skills is refused and the current version stays, even for a skill its person created.",
    "permission": true
  },
  {
    "key": "agent-skills.create-failure",
    "title": "An administrator's new skill cannot be saved",
    "expected": "When creating fails, for example because the server is unreachable, the reason stays above the editor in the interface language and the draft is kept; Create tries again and clears it."
  }
]
```
