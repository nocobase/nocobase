---
function: "Organization API identities"
---

```json
[
  {
    "key": "organization-keys.list",
    "title": "An administrator reviews organization API identities",
    "expected": "The settings page lists the organization identities and their states.",
    "permission": true
  },
  {
    "key": "organization-keys.create",
    "title": "An administrator creates an organization API identity",
    "expected": "The new identity appears with the configured name and can authenticate within its assigned access.",
    "permission": true
  },
  {
    "key": "organization-keys.edit",
    "title": "An administrator edits an organization API identity",
    "expected": "Its detail page shows the saved name and description.",
    "permission": true
  },
  {
    "key": "organization-keys.permissions",
    "title": "An administrator changes an organization's key permissions",
    "expected": "The identity can perform the newly granted action under its assigned scope.",
    "permission": true
  },
  {
    "key": "organization-keys.disable",
    "title": "An administrator disables an organization identity",
    "expected": "Its key stops authenticating while the identity is disabled.",
    "permission": true
  },
  {
    "key": "organization-keys.enable",
    "title": "An administrator re-enables an organization identity",
    "expected": "The identity's key can authenticate again under its existing permissions.",
    "permission": true
  },
  {
    "key": "organization-keys.rotate",
    "title": "An administrator rotates an organization key",
    "expected": "Only the replacement key authenticates after rotation.",
    "permission": true
  },
  {
    "key": "organization-keys.delete",
    "title": "An administrator deletes an organization identity",
    "expected": "The deleted identity is absent from the list and cannot authenticate.",
    "permission": true
  },
  {
    "key": "organization-keys.member-keys",
    "title": "An administrator reviews members' keys",
    "expected": "The Member Keys page identifies the user who owns each listed key.",
    "permission": true
  },
  {
    "key": "organization-keys.revoke-member-key",
    "title": "An administrator removes a member's key",
    "expected": "The member's removed key no longer authenticates.",
    "permission": true
  },
  {
    "key": "organization-keys.rules",
    "title": "An administrator changes rules for member API keys",
    "expected": "The Member Key Rules page shows the saved issuance restrictions.",
    "permission": true
  }
]
```
