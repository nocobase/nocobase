# @nocobase/app-plugin-organization

## 3.0.0-beta.2

### Patch Changes

- dacd417: Mark `@nocobase/app-plugin-organization` as `deprecated` (`nocobase.pluginPolicy: "deprecated"`) in its package manifest, README, and Agent Skill, update application development and upgrade Skills to recommend `@nocobase/app-plugin-department` for new applications, and add a Department replacement hint when `nocobase plugin register` rejects first-time registration of `@nocobase/app-plugin-organization` or `@nocobase/app-plugin-organization-pro`.
- Updated dependencies [2ffe2ab]
- Updated dependencies [4e41770]
- Updated dependencies [5178479]
- Updated dependencies [482bff9]
- Updated dependencies [98d78bc]
- Updated dependencies [ccb5801]
- Updated dependencies [27f5398]
- Updated dependencies [59fc924]
- Updated dependencies [e95ecfd]
- Updated dependencies [f45dcee]
- Updated dependencies [33b859f]
  - @nocobase/app-plugin-authorization@3.0.0-beta.2
  - @nocobase/app-client@4.0.0-beta.26
  - @nocobase/app-server@5.0.0-beta.25
  - @nocobase/app-plugin-users@3.0.0-beta.2
  - @nocobase/app-plugin-authentication@3.0.0-beta.2

## 3.0.0-beta.1

### Patch Changes

- ebf826a: Close plugin dialogs, sheets and confirmations with the mobile Back gesture, show the backdrop of confirmations opened inside another dialog, enlarge their close buttons on phones, and let the Agents conversation details be swiped closed.
- cf23bfe: Start all NocoBase 3 packages below `3.0.0` on the `3.0.0-beta.x` version line (beginning at `3.0.0-beta.1`) to avoid confusion with NocoBase 2 and avoid `0.x` semver caret breaks after exiting prerelease, and republish `>=3.0.0` packages against the updated workspace dependency ranges.
- Updated dependencies [d1ce77c]
- Updated dependencies [dda452b]
- Updated dependencies [66f2678]
- Updated dependencies [dda452b]
- Updated dependencies [7643de5]
- Updated dependencies [af5da5b]
- Updated dependencies [5879c10]
- Updated dependencies [870b3c5]
- Updated dependencies [91c033b]
- Updated dependencies [85b372e]
- Updated dependencies [5879c10]
- Updated dependencies [85b372e]
- Updated dependencies [94a6905]
- Updated dependencies [85b372e]
- Updated dependencies [ec289b2]
- Updated dependencies [ebf826a]
- Updated dependencies [94a6905]
- Updated dependencies [fbd0875]
- Updated dependencies [6afc09a]
- Updated dependencies [7ba8ff4]
- Updated dependencies [5846d2e]
- Updated dependencies [ebf826a]
- Updated dependencies [4efe5cb]
- Updated dependencies [a9d710d]
- Updated dependencies [a1191ca]
- Updated dependencies [eb81b81]
- Updated dependencies [af5da5b]
- Updated dependencies [3b3e2a0]
- Updated dependencies [6bd3106]
- Updated dependencies [48d3a89]
- Updated dependencies [0609c74]
- Updated dependencies [d1ce77c]
- Updated dependencies [faca341]
- Updated dependencies [e7d8e31]
- Updated dependencies [cf23bfe]
- Updated dependencies [3cb65d3]
  - @nocobase/app-server@5.0.0-beta.24
  - @nocobase/app-plugin-authentication@3.0.0-beta.1
  - @nocobase/app-plugin-authorization@3.0.0-beta.1
  - @nocobase/db@3.0.0-beta.1
  - @nocobase/app-plugin-users@3.0.0-beta.1
  - @nocobase/app-client@4.0.0-beta.25
  - @nocobase/authorization@3.0.0-beta.1
  - @nocobase/i18n@3.0.0-beta.1
  - @nocobase/service-provider@3.0.0-beta.1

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
