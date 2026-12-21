# Department budget review

Start with the [shared files](recipes.md). Operations staff request a purchase in integer minor currency units. The manager checks the available budget with Finance. After a return, the applicant can clarify the item while the amount stays fixed. Finance posts approved purchases separately.

**`approval.json`**

```json
{
  "name": "Operations purchase",
  "title": "Operations purchase · {{title}}",
  "summary": ["amountMinor"]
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
        "title": "Item or service"
      }
    },
    {
      "name": "amountMinor",
      "type": "integer",
      "nullable": false,
      "validation": {
        "minimum": 1
      },
      "ui": {
        "title": "Amount in minor units"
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
    "amountMinor": { "start": "req", "resubmit": "read", "mgr": "read" }
  }
}
```

**`tests/budget.test.json`**

```json
{
  "title": "Manager approves the budget request",
  "steps": [
    {
      "action": "submit",
      "values": {
        "title": "Office supplies",
        "amountMinor": 25000
      }
    },
    {
      "expect": "visible",
      "node": "mgr",
      "readonly": ["title", "amountMinor"]
    },
    {
      "action": "approve",
      "as": "manager"
    },
    {
      "expect": "document",
      "status": "approved",
      "data": {
        "title": "Office supplies",
        "amountMinor": 25000
      }
    }
  ]
}
```
