---
'@nocobase/app-plugin-user-sync': minor
---

Sync the departments of a source and the memberships of its users, when the department plugin is enabled. An administrator reviews departments whose name is already taken, renames the existing one or ignores the other, and sees the departments after the sync as a tree before confirming. Departments are recognized by their external ID, the department of the source becomes the primary one of a user, and memberships added by hand are kept. A source that only syncs departments can start now. One sync reads up to 10,000 users and 2,500 departments, so that other changes to departments never wait too long.
