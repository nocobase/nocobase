# Purchase receiving

## Single delivery

Start with the [shared files](recipes.md). Use the title for the purchase order number and enter the received quantity on the document. The manager reviews it against the delivery slip. This version works without an order catalog.

**`approval.json`**

```json
{
  "name": "Purchase receiving",
  "title": "{{title}}",
  "summary": ["receivedQuantity"]
}
```

**`model.json`**

```json
{
  "fields": [
    {
      "name": "title",
      "type": "string",
      "ui": { "title": "Purchase order number" }
    },
    {
      "name": "receivedQuantity",
      "type": "integer",
      "validation": { "minimum": 1 },
      "ui": { "title": "Quantity received" }
    }
  ]
}
```

**`permissions.json`**

```json
{
  "fields": {
    "title": { "start": "req", "resubmit": "edit", "mgr": "read" },
    "receivedQuantity": { "start": "req", "resubmit": "req", "mgr": "read" }
  }
}
```

**`tests/receiving.test.json`**

```json
{
  "title": "The manager confirms delivery of ten items",
  "steps": [
    {
      "action": "submit",
      "values": { "title": "PO-201", "receivedQuantity": 10 }
    },
    { "action": "approve", "as": "manager" },
    {
      "expect": "document",
      "status": "approved",
      "data": { "title": "PO-201", "receivedQuantity": 10 }
    }
  ]
}
```

## Alternative with an existing order catalog

Use a separate directory for this variant. Start with the [shared files](recipes.md). Replace matching files and add the files below.

> “Choose a purchase order, enter the quantity received for each of its lines, and let the applicant correct the order if the manager returns it.”

Keep the shared manager flow. The sample uses `approvalExampleReceivingOrders` and `approvalExampleReceivingLines` on `main`. Both have a unique string `code`. The line's `orderCode` identifies its order. The applicant needs read access to the selected rows and the columns used for keys, filtering and snapshots. The received quantity belongs to the approval document.

**`approval.json`**

```json
{
  "name": "Purchase receiving",
  "title": "{{title}}",
  "startFormOrder": ["purchaseOrder", "lines"]
}
```

**`model.json`**

```json
{
  "fields": [
    { "name": "title", "type": "string" },
    {
      "name": "purchaseOrder",
      "type": "belongsTo",
      "target": "approvalExampleReceivingOrders",
      "targetKey": "code"
    },
    {
      "name": "lines",
      "type": "hasMany",
      "target": "approvalExampleReceivingLines",
      "targetKey": "code",
      "filter": {
        "$and": [{ "orderCode": { "$eq": "{{values.purchaseOrder.code}}" } }]
      },
      "snapshot": [{ "name": "orderedQuantity", "type": "integer" }],
      "fields": [
        {
          "name": "receivedQuantity",
          "type": "integer",
          "from": "orderedQuantity",
          "validation": { "minimum": 0 }
        }
      ]
    }
  ]
}
```

**`permissions.json`**

```json
{
  "fields": {
    "title": { "start": "req", "resubmit": "edit", "mgr": "read" },
    "purchaseOrder": { "start": "req", "resubmit": "req", "mgr": "read" },
    "lines": { "start": "req", "resubmit": "req", "mgr": "read" }
  }
}
```

Verify with two orders the test applicant may read. With the sample data, select `PO-201` and line `LINE-201-A`. The received quantity starts at 12. Enter 10, fill in the title and submit. The saved line should contain both `orderedQuantity: 12` and `receivedQuantity: 10`.

Have the manager return the document. Resubmit with only `{"purchaseOrder":"PO-202"}` in `values` to exercise the retained line. Expect `INVALID_ARGUMENT` at `values.lines.0`. Retry with `{"purchaseOrder":"PO-202","lines":[{"code":"LINE-202-A","receivedQuantity":5}]}`. The saved line should have the new order's original quantity of 15 and the entered quantity of 5.
