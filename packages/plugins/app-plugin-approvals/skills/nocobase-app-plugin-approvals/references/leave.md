# Annual leave

Start with the [shared files](recipes.md). Staff submit a start date and a positive number of days. The manager checks availability with HR before approving. After a return, the applicant can clarify the title while the dates and duration stay fixed. HR records approved leave separately.

**`approval.json`**

```json
{
  "name": "Annual leave",
  "title": "Annual leave · {{title}}",
  "summary": ["startsOn", "days"]
}
```

**`model.json`**

```json
{
  "fields": [
    {
      "name": "title",
      "type": "string",
      "nullable": false,
      "ui": {
        "title": "Request title"
      }
    },
    {
      "name": "startsOn",
      "type": "date",
      "nullable": false,
      "ui": {
        "title": "Start date"
      }
    },
    {
      "name": "days",
      "type": "integer",
      "nullable": false,
      "validation": {
        "minimum": 1
      },
      "ui": {
        "title": "Days"
      }
    }
  ]
}
```

**`permissions.json`**

```json
{
  "fields": {
    "title": { "start": "req", "resubmit": "edit", "mgr": "read" },
    "startsOn": { "start": "req", "resubmit": "read", "mgr": "read" },
    "days": { "start": "req", "resubmit": "read", "mgr": "read" }
  }
}
```

**`tests/leave.test.json`**

```json
{
  "title": "Manager approves the leave request",
  "steps": [
    {
      "action": "submit",
      "values": {
        "title": "Annual leave",
        "startsOn": "2027-05-10",
        "days": 3
      }
    },
    {
      "expect": "visible",
      "node": "mgr",
      "readonly": ["title", "startsOn", "days"]
    },
    {
      "action": "approve",
      "as": "manager"
    },
    {
      "expect": "document",
      "status": "approved",
      "data": {
        "title": "Annual leave",
        "startsOn": "2027-05-10",
        "days": 3
      }
    }
  ]
}
```
