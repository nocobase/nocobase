---
function: "Customer contacts example"
---

```json
[
  {
    "key": "customer-contacts.browse",
    "title": "A user opens a customer's contacts",
    "expected": "The customer's detail page shows the contact records associated with that customer.",
    "permission": true
  },
  {
    "key": "customer-contacts.edit-customer",
    "title": "A user updates customer details",
    "expected": "The selected customer shows the saved details after reload.",
    "permission": true
  },
  {
    "key": "customer-contacts.batch",
    "title": "A user updates a selection of customers",
    "expected": "Only the selected customers show the saved bulk changes.",
    "permission": true
  },
  {
    "key": "customer-contacts.add-contact",
    "title": "A user adds a contact to a customer",
    "expected": "The new contact appears under the intended customer.",
    "permission": true
  },
  {
    "key": "customer-contacts.edit-contact",
    "title": "A user updates a customer contact",
    "expected": "The selected customer's contact list shows the updated information.",
    "permission": true
  },
  {
    "key": "customer-contacts.remove-contact",
    "title": "A user removes a customer contact",
    "expected": "The removed contact disappears from the customer's contact list.",
    "permission": true
  },
  {
    "key": "customer-contacts.reset",
    "title": "An administrator restores the customer example data",
    "expected": "The customer and contact lists return to the example dataset.",
    "permission": true
  }
]
```
