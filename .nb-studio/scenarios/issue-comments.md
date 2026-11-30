---
function: "Issue discussion"
---

```json
[
  {
    "key": "issue-comments.post",
    "title": "A participant posts a comment on an issue",
    "expected": "The issue shows the comment under the participant's identity.",
    "permission": true
  },
  {
    "key": "issue-comments.reply",
    "title": "A participant replies to a comment",
    "expected": "The reply appears in the selected comment's thread.",
    "permission": true
  },
  {
    "key": "issue-comments.edit",
    "title": "A participant updates their comment",
    "expected": "The thread displays the saved text under the original comment.",
    "permission": true
  },
  {
    "key": "issue-comments.delete",
    "title": "A participant deletes their comment",
    "expected": "The comment body is no longer displayed in the issue discussion.",
    "permission": true
  },
  {
    "key": "issue-comments.react",
    "title": "A participant reacts to a comment",
    "expected": "The selected reaction appears on the intended comment.",
    "permission": true
  },
  {
    "key": "issue-comments.unreact",
    "title": "A participant removes their reaction",
    "expected": "The participant's reaction is removed from the comment.",
    "permission": true
  },
  {
    "key": "issue-comments.resolve",
    "title": "An authorized participant resolves a discussion thread",
    "expected": "The selected thread is displayed as resolved.",
    "permission": true
  },
  {
    "key": "issue-comments.reopen",
    "title": "An authorized participant reopens a discussion thread",
    "expected": "The selected thread returns to an unresolved state.",
    "permission": true
  }
]
```
