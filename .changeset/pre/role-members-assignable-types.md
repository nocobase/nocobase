---
'@nocobase/app-plugin-authorization': patch
---

Add members on a role now offers only the member types the role accepts. The built-in Member role, which can only be given to users, no longer offers departments and says that only users can be added. When the server refuses a member type, the dialog says the role cannot be given to that type instead of asking to check the input.
