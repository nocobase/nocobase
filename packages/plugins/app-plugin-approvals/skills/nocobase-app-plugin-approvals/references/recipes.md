# Approval recipes

Copy the shared files into a separate `approvals/<key>/` directory for each recipe. Replace matching files and add the listed tests. The examples use fixture roles. Before delivery, use `pnpm nocobase approvals options --json` to find the application's staff and manager role keys and replace them in both the flow and the people fixture.

Choose [room booking](room.md), [purchase receiving](purchase.md), [annual leave](leave.md) or [department budget review](budget.md). Each approval records the decision on the document. If automatic reservations or accounting updates are required, flag them separately for Professional edition review before delivery.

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
