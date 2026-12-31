---
'@nocobase/app-plugin-approvals': patch
---

Remove the deprecated extension interfaces. **Upgrade `@nocobase/app-plugin-approvals` and `@nocobase/app-plugin-approvals-pro` together**: an Approvals Pro release that still subclasses the management service does not start with this version, and the package manager does not prevent that combination.

If you wrote your own approval extension:

- Replace the registry's `management` slot and `removeFlow` with `definitionHooks`. `ApprovalManagement` is exported as a type only; call the service through `approvalManagementToken`.
- `/server` no longer re-exports `/server/spi`: import engine and extension contracts from `/server/spi`. Configuration, functions, actions, notifications and the node type contracts stay in `/server`.
- `/server/spi` no longer exports the names marked `@deprecated`: import shared types and functions such as `Flow` and `MODEL_FILE` from `/definition`, and route schemas such as `VersionParams` from `/server/route-kit`.
- `/client/designer` exports a fixed list of designer components and helpers instead of everything in its modules.
