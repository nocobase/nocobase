---
'@nocobase/app-plugin-approvals': patch
---

Let extensions customize approval definitions with `definitionHooks` on the extension registry (`editable`, `writtenFiles`, `review`, `activated` and `removing`) and call the management service's version operations directly. Add `appliesToNode`, `canonical`, `APPROVAL_KEY_PATTERN` and `TestRunStatus` to `/definition` and `branchNames` to `/client/designer`. Subclassing the management service, `removeFlow`, the re-export of `/server/spi` from `/server` and the `/server/spi` names marked `@deprecated` still work and will be removed during the beta.
