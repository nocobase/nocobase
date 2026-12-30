---
function: LDAP authenticators
---

```json
[
  {
    "key": "ldap-authenticators.add",
    "title": "An administrator adds two LDAP directories",
    "expected": "The LDAP / Active Directory type asks for the servers, service account, search base and external ID attribute. Each authenticator can be tested and saved on its own, and the sign-in page offers both by their names without a restart.",
    "permission": true
  },
  {
    "key": "ldap-authenticators.sign-in",
    "title": "People from two directories sign in at the same time",
    "expected": "Each person signs in with a directory user name and password through their own directory and gets their own user, even when both directories use the same user name. Signing in again opens the same user."
  },
  {
    "key": "ldap-authenticators.wrong-password",
    "title": "Someone signs in with a wrong password, an unknown user name or while the directory is unreachable",
    "expected": "A wrong password and an unknown user name show the same message. An unreachable directory says so instead. The typed values stay in the form, and other ways to sign in keep working."
  },
  {
    "key": "ldap-authenticators.upgrade",
    "title": "An application that signs people in with the ldap configuration section upgrades the plugin",
    "expected": "Without any change to its code or configuration, the same people sign in to the same users as before."
  },
  {
    "key": "ldap-authenticators.same-name",
    "title": "An administrator adds an authenticator named after the LDAP sign-in already in use",
    "expected": "The form warns that it uses the accounts of the existing LDAP sign-in and saves only after this is confirmed. People then sign in with the authenticator to the same users as before.",
    "permission": true
  },
  {
    "key": "ldap-authenticators.secret-other-server",
    "title": "An administrator adds a server to an LDAP authenticator without typing the service account password again",
    "expected": "Testing and saving are both refused with a message asking for the password again. Changing other settings keeps the saved password.",
    "permission": true
  },
  {
    "key": "ldap-authenticators.deployment-settings",
    "title": "An administrator changes an LDAP authenticator whose deployment sets group mappings",
    "expected": "The change is saved, the group mappings stay in effect, and a setting the deployment locks cannot be changed on the page.",
    "permission": true
  },
  {
    "key": "ldap-authenticators.external-id-synced",
    "title": "An administrator changes the external ID attribute of an LDAP authenticator that a user sync source uses",
    "expected": "A confirmation names the source before anything is saved. Afterwards the source shows a problem and cannot be synced until the attribute is changed back.",
    "permission": true
  }
]
```
