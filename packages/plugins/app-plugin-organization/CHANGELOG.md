# @nocobase/app-plugin-organization

## 3.0.0-beta.0

## 0.1.0-beta.1

### Patch Changes

- e7c9462: Stop preinstalling and enabling Organization in new Default applications: `@nocobase/app-plugin-organization` now declares the `do-not-preinstall` policy and is removed from `@nocobase/app-template-default`'s dependencies and plugin registrations. Applications that need departments, members or department-based access control install and register it on demand with `pnpm nocobase plugin register @nocobase/app-plugin-organization`, and existing applications that already use it keep the dependency and registrations in their own source.
- 1a5019a: Collapse System settings › Organization entries into a default-collapsed submenu with a building icon.
- Updated dependencies [ed9e0cb]
- Updated dependencies [3965d60]
  - @nocobase/app-server@5.0.0-beta.23
  - @nocobase/app-client@4.0.0-beta.24
  - @nocobase/app-plugin-authentication@2.0.0-beta.35

## 0.1.0-beta.0

### Minor Changes

- e7729f6: Add department components and hooks for business screens at `@nocobase/app-plugin-organization/client/business`: a filter tree for lists, a searchable department select for filter bars, forms and dialogs, batched department labels, and hooks for building custom department UI. They use the application's registered department sources, need no Organization settings permission and keep results separate per session and permissions.
- e7729f6: Let applications offer authorized department choices, resolve labels in batches and filter business records by department without granting access to Organization settings.
- e7729f6: Show each department's full path from the root in business department choices and labels, so departments with the same name can be told apart. The department source endpoints now return the names of every ancestor in `path`, including ancestors the user cannot choose, without their IDs or any other detail. `DepartmentSelect` shows full paths in its options, chosen values and chips, `DepartmentLabel` shows the full path by default (`format='name'` keeps the short name), and `DepartmentFilterTree` names the ancestors of a top-level department without offering them. From the keyboard, ArrowDown on the last loaded option of `DepartmentSelect` now loads the next page without leaving the field.
- e7729f6: Let applications open the Organization Departments and Members pages from their business menu under a path prefix such as `/hr`, keep or remove the System settings entries, and mount only some pages. Both entries share the same page permissions, links between the pages follow the entry the viewer is in, and `defineOrganizationPageRoutes()` and `useOrganizationPageLink()` let extensions mount their own organization pages the same way, including pages without a menu entry and links that fill path parameters. The Departments page now links to the selected department's members.
- e7729f6: Add the Organization plugin for departments, members, department heads, department role assignments and the My departments record scopes, and enable it in the Default template. Deleting an account now also ends its department memberships and clears it as a department head.

### Patch Changes

- 7da3c4e: Name the Departments page in the empty organization's link from Members: it now reads **Go to Departments** (前往部门 in Chinese) in every language, matching the menu entry it opens, instead of "Go to organization management".
- e7729f6: Grant departments and members only through the Organization permissions (`organization` `read` and `manage`). A grant stored on a settings item named `organization` no longer gives access to departments or members; grant the Organization permissions in the role editor instead.
- e7729f6: Keep the Users “My department” scope in sync with each person's primary department when live organization changes take effect.
- Updated dependencies [88259c1]
- Updated dependencies [56e12f7]
- Updated dependencies [56e12f7]
- Updated dependencies [1e23ad0]
- Updated dependencies [e7729f6]
- Updated dependencies [e7729f6]
- Updated dependencies [e7729f6]
- Updated dependencies [e7729f6]
- Updated dependencies [fca1cdf]
- Updated dependencies [eb4004e]
- Updated dependencies [7a3c815]
  - @nocobase/app-server@5.0.0-beta.22
  - @nocobase/app-client@4.0.0-beta.23
  - @nocobase/app-plugin-users@2.0.0-beta.32
  - @nocobase/app-plugin-authorization@1.0.0-beta.51
  - @nocobase/app-plugin-authentication@2.0.0-beta.35
  - @nocobase/db@1.0.0-beta.35

## 0.0.1

### Patch Changes

- Add the initial plugin scaffold.
