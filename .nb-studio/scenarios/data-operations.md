---
function: Application data operations
---

```json
[
  {
    "key": "data-operations.create-record",
    "title": "A user adds a record to a permitted collection",
    "expected": "The collection lists the new record with its submitted field values.",
    "permission": true
  },
  {
    "key": "data-operations.edit-record",
    "title": "A user updates a permitted collection record",
    "expected": "The reopened record displays the saved values.",
    "permission": true
  },
  {
    "key": "data-operations.delete-record",
    "title": "A user removes a disposable collection record",
    "expected": "The deleted record no longer appears in the collection result.",
    "permission": true
  },
  {
    "key": "data-operations.read-records",
    "title": "A user filters and sorts collection records",
    "expected": "The collection returns only matching records in the requested order.",
    "permission": true
  },
  {
    "key": "data-operations.membership",
    "title": "A user filters accessible records by a set of identifiers or enum values",
    "expected": "The page and total include each accessible match once. Enum values that differ in case or trailing spaces stay distinct. An empty set returns no records, and filtering on a restricted field is denied.",
    "permission": true
  },
  {
    "key": "data-operations.association",
    "title": "A user links a record to a related record",
    "expected": "The reopened record displays the selected relationship.",
    "permission": true
  },
  {
    "key": "data-operations.repeat-submission",
    "title": "A user repeats the same record submission",
    "expected": "Only one record is created for the same submission key."
  },
  {
    "key": "data-operations.stale-edit",
    "title": "Two editors submit changes to the same versioned record",
    "expected": "The newer committed values remain in place and the stale edit is reported to its editor.",
    "permission": true
  },
  {
    "key": "data-operations.oracle-insensitive",
    "title": "A user filters Oracle text and fixed-width fields without regard to case",
    "expected": "Equality includes case variants of the requested value and inequality excludes them."
  },
  {
    "key": "data-operations.mssql-update",
    "title": "A developer creates a SQL Server foreign key that restricts updates",
    "expected": "The constraint is created and a referenced key cannot be changed while dependent rows exist."
  }
]
```
