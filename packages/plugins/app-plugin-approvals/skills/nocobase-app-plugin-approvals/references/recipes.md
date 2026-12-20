# Approval recipes

Each recipe starts from the shared files below. Replace the shared files with the recipe's files of the same name and add the recipe's hooks, access declaration and tests. File bodies are complete. Use the app's actual role keys and, in Pro, a verified applicant ID when simulating. The shared roles and sample collection names match the NocoBase approval development sample. For another app, resolve the equivalent keys and check the prerequisites before building.

Choose [room booking](room.md), [purchase receiving](purchase.md), [annual leave](leave.md) or [budget reservation](budget.md). See the Pro skill for ERP writeback.

## Shared files

**`approval.json`**

```json
{ "name": "Approval request", "title": "{{title}}", "summary": ["title"] }
```

**`model.json`**

```json
{
  "fields": [
    {
      "name": "title",
      "type": "string",
      "ui": {
        "title": "Request title"
      }
    }
  ]
}
```

**`flow.json`**

```json
{
  "start": {
    "draft": true,
    "initiators": [
      { "type": "role", "params": { "roles": ["approval-example-staff"] } }
    ]
  },
  "settings": { "withdraw": "beforeFirstAction" },
  "nodes": [
    {
      "key": "mgr",
      "type": "approve",
      "name": "Manager review",
      "assignee": {
        "type": "role",
        "params": { "roles": ["approval-example-manager"] }
      }
    }
  ]
}
```

**`permissions.json`**

```json
{ "fields": { "title": { "start": "req", "resubmit": "edit", "mgr": "read" } } }
```

**`tests/fixtures/people.json`**

```json
{
  "actors": {
    "alice": { "roles": ["approval-example-staff"] },
    "manager": { "roles": ["approval-example-manager"] }
  },
  "defaultApplicant": "alice"
}
```
