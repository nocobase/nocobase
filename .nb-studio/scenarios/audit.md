---
function: Audit logs
---

```json
[
  {
    "key": "audit.retention",
    "title": "An administrator changes the default audit retention period",
    "expected": "The configuration shows the new whole number of days immediately for values from 7 through 3650. Invalid values leave the previous period in effect."
  },
  {
    "key": "audit.retention-lock",
    "title": "An operator enforces a deployment policy for audit retention",
    "expected": "When audit.retentionDays is locked, attempts to change it through the runtime store are rejected and the deployment value remains visible."
  },
  {
    "key": "audit.file-retention",
    "title": "An operator sets a separate retention period for one file destination",
    "expected": "After restart, an archive older than the global period but younger than the destination override remains in the destination with the longer period and disappears from the destination using the global period."
  },
  {
    "key": "audit.localized-operation",
    "title": "An operator reads audit operation names in the stored default language",
    "expected": "After the application restarts with Simplified Chinese as its stored default language, the localized audit label for creating a record reads 创建记录."
  },
  {
    "key": "audit.config-change",
    "title": "An operator traces a configuration change in the audit log",
    "expected": "With an audit destination configured, updating a setting adds an audit entry with resource config, action update, the operation name Update configuration, the operator's user id and the changed setting paths. Credentials in its details, such as a token value or a password inside a URL, read ******."
  },
  {
    "key": "audit.config-change-unaudited",
    "title": "An operator changes configuration while audit is off",
    "expected": "With audit.enabled set to false or no audit destination, the change adds no audit entry and the application log still shows its config.update line with the changed paths; after an audited application shuts down, later changes also return to that log line."
  },
  {
    "key": "audit.sensitive-values",
    "title": "An operator reads a captured request without exposing credentials",
    "expected": "With body capture on, audit entries for creating and editing a permission set show its key in both the request and response. Fields such as password, accessToken, apiKey, secretKey, privateKey, accessKey, signingKey, pin, and code read ******. Values containing a Bearer or Basic credential or a JSON Web Token read ******. URLs omit user information, query strings, and webhook tokens. Business fields such as statusCode, countryCode, orderCode, and state keep their values. Custom field and path rules mask matching values, including key, regardless of case."
  },
  {
    "key": "audit.failed-request",
    "title": "An operator reviews a failed request in the audit log",
    "expected": "A request answered with a standard error appears with outcome failure or denied, its HTTP status, and a response holding only the error's code, status, reason and domain; the error message, its details and any non-standard error body do not appear. A request rejected before its body was read is answered without a one-second delay."
  },
  {
    "key": "audit.portal-roles",
    "title": "An operator sees which roles a portal user acted with",
    "expected": "An audited action performed through a portal route shows the portal user as the actor and lists the permission sets that authorized it under roles, instead of an empty list.",
    "permission": true
  },
  {
    "key": "audit.account-security",
    "title": "An operator traces account security changes in the audit log",
    "expected": "Signing in, including with a trailing slash in the address, requesting a password reset, changing an email, revoking sessions, linking or unlinking an account, and creating or revoking an API key each add an audit entry with its operation name and the affected user or API key ID; no password or API key value appears."
  },
  {
    "key": "audit.delivery-problem",
    "title": "An operator notices an audit destination that cannot keep up or write",
    "expected": "The user's requests still succeed. The application log shows, at most once a minute per destination, an error naming the destination with the number of failed writes and a code such as EACCES, TIMEOUT or UNKNOWN, and a warning with the number of dropped events; counts held back are logged when the minute ends or at shutdown, and no event content or error message appears."
  }
]
```
