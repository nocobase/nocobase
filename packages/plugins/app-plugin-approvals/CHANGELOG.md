# @nocobase/app-plugin-approvals

## 3.0.0-beta.1

### Minor Changes

- e702338: The approval center gets its own sidebar: Start an approval, Waiting for me, Started by me, Handled by me and Copied to me with their counts, and approval management at the foot for those who may open it. Each list shows its name with an approval filter that searches the approvals and a search by title or number in one row; Started by me adds All, In progress, Drafts and Finished tabs. A document opened from a list keeps that list selected and named in the breadcrumb, including when moving on to the next item. The center can be added to the main menu with its pending count, and extensions can reuse `ApprovalTaskBoxView`, `useTaskCounts` and the center's path helpers; `centerNavItems` is deprecated in favor of route contributions.
- 9f3a395: Create versioned approval forms, route requests to reviewers in sequence or in parallel, and track progress in the approval center. Reviewers receive notifications when a request needs their attention.

### Patch Changes

- d702819: Share approval engine state across lifecycle hooks, transitions, node progression, and path previews without changing approval behavior.
- 1df3fe7: Separate document operations, prechecks, and task actions from the approval engine entry points while preserving the existing API.
- 3f3af41: Move Terminate on the approval page into the header's More actions menu on desktops and into the bottom bar's More menu on phones, so approval managers no longer hit it by accident.
- 71ec8e5: Split approval document views into domain modules while preserving the public API and query behavior.
- 8702647: Extract shared approval view types and helpers while preserving the existing entry point.
- 1a35167: Show Approvals (`/approvals`) and Mail (`/mail`) in the main sidebar menu by default once registered, and mark their top-right header buttons (`approval-flows-todo` and `mail`) as `visibility: 'optional'` so they stay out of the header unless explicitly enabled via `client/config/header-menu.ts` (or `mail({ headerAction: true })`). Shorten the Approvals main menu label from "Approval center" to "Approvals" (and label its sidebar footer link to System settings as "Approval administration").
- bc856b9: Reduce the deployment size of Approvals by shipping only the release builds of QuickJS.
- 9bbfa43: Separate approval engine types, extension contracts, title formatting, errors, and persistence without changing approval behavior.
- 26ddeb0: Split approval definition management into focused modules while preserving the designer extension points.
- a51c513: Assign explicit default main-menu `navigation.order` values (`Approvals`: 100, `Mailboxes`: 110, `Knowledge`: 120) so built-in collaboration workspaces appear in a consistent order below application business pages (`0`) and platform entry pages (`10`/`20`).
- Updated dependencies [5964de1]
- Updated dependencies [2ffe2ab]
- Updated dependencies [4e41770]
- Updated dependencies [9f3a395]
- Updated dependencies [5178479]
- Updated dependencies [482bff9]
- Updated dependencies [98d78bc]
- Updated dependencies [dacd417]
- Updated dependencies [ccb5801]
- Updated dependencies [27f5398]
- Updated dependencies [1ae63e1]
- Updated dependencies [3dac135]
- Updated dependencies [59fc924]
- Updated dependencies [e95ecfd]
- Updated dependencies [f45dcee]
- Updated dependencies [33b859f]
  - @nocobase/audit@3.0.0-beta.2
  - @nocobase/app-plugin-authorization@3.0.0-beta.2
  - @nocobase/app-cli@3.0.0-beta.2
  - @nocobase/app-client@4.0.0-beta.26
  - @nocobase/app-server@5.0.0-beta.25
  - @nocobase/app-plugin-users@3.0.0-beta.2
  - @nocobase/app-plugin-authentication@3.0.0-beta.2
  - @nocobase/app-plugin-notification@3.0.0-beta.2
  - @nocobase/app-plugin-file@3.0.0-beta.1
  - @nocobase/lifecycle@3.0.0-beta.1

## 3.0.0-beta.0
