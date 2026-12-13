# Configuration management API

The routes require the authentication and authorization plugins. Use an authenticated caller with the **System → Application configuration** settings grant (`settings:config.application`). Both GET routes require `read` (View). PATCH and POST require `update` (Change). The built-in Agent's run credential is rejected. A settings editor needs both actions.

Committed changes and restart requests are audited with paths and operations, including revision changes or restart scope, without configuration values. A dry run writes no audit record. Keep values out of application logs and diagnostics.

## Read the current state

Start with `GET /api/config?section=logging&path=logging.level`. Repeat `section` or `path` to select several sections or dotted paths. A path also matches descendants. Combine these filters with `editable=true` or `editable=false` and one `status` of `default`, `customized`, `pendingRestart`, `lockedByEnv` or `readonly`.

The unpaged response contains `data` (items), `meta.total` (filtered count), `meta.status` (local store, pending restarts, errors and warnings) and `meta.revision`. Keep the string `meta.revision.store` with the form snapshot for the next write.

- Show `value` as the running value and `pendingValue`, if present, as the value after restart. Use `source`, `sourceName` and `variable` to explain precedence. `baseValue` and `baseSource` describe the baseline. A hidden override can have `storeValue` and `shadowedBy`. Secrets and credentials are redacted, sometimes across a whole mapping.
- Use `editable` and `readonlyReason` for the effective setting and `actions` for permitted store operations. A higher layer can hide a permitted write. Without `update`, every item has `editable: false`, `readonlyReason: "noPermission"` and no actions.

## Preview and save

When the item allows `set`, preview with `PATCH /api/config`. This example assumes the GET returned store revision `"7"` and the Default template's writable logging level.

```json
{
  "expectedRevision": "7",
  "dryRun": true,
  "changes": [{ "op": "set", "path": "logging.level", "value": "debug" }]
}
```

Send 1–100 changes in a batch. Each path is 1–300 characters. Supply a leaf value of the appropriate type (string, number, boolean, null or array). A `set` with the literal `[redacted]` is ignored, so returning a masked secret leaves the sealed value intact. For a `reset` action send `{"op":"unset","path":"logging.level"}` without a value to remove the override.

Review the preview, then submit the same changes with the same `expectedRevision` and `dryRun: false`. In `data`, `changed` is a boolean and `changedPaths` lists the affected paths. A preview only predicts the result. A committed no-op keeps the revision and sends no notification.

After saving, read `data.revision`, `hint`, `warnings` and `takesEffect`. For mixed batches, inspect `applied`, `pendingRestart`, `pendingRestartAll` and `shadowed` by path.

- `now` means the local instance uses the new value. Confirm other instances separately.
- `restart` requires an application restart. `restartAll` requires every instance to restart.
- `shadowed` means a higher layer still wins. Show the override named in the hint and leave deployment changes to its owner.

## Handle a rejected write

Branch on `error.reason` and surface `error.metadata.hint` when available.

- **409 `CONFIG_REVISION_CONFLICT`** applies to previews and saves. Check `metadata.current`, fetch the list again, reconcile edits and preview against the new revision. Never blindly resubmit stale values.
- **400 `CONFIG_INVALID`** includes `metadata.paths[].message` and an optional `fix` per path. Show both beside the affected field and preview the correction. For `CONFIG_PATH_NOT_WRITABLE`, inspect each path's `reason` and optional `readonlyReason`.
- **400 `CONFIG_STORE_DISABLED`** calls for a registered store. **503 `CONFIG_STORE_UNAVAILABLE`** uses the selected store's registration to tailor the hint. For `requiresDatabase: true`, including `database`, check the default connection and pending migrations (`pnpm nocobase db apply`). Other stores point to their own connection. Display the returned guidance instead of hard-coding database advice.

## Check nodes and request a restart

Use `GET /api/config/status` to compare `data.storeRevision` with each node in `data.items`. Check the `nodes` counts, `notifier`, `warnings`, `deploymentRevisionDiverged` and `envRevisionDiverged`. An online node with `applied: true` has the latest revision without errors but may still have pending restarts or shadowed paths. If the store is off or lacks shared node status, the route returns 400 `CONFIG_NODE_STATUS_UNAVAILABLE`. Use `GET /api/config` for local status.

With an orchestrator, send `POST /api/config/restart` with `{"scope":"auto"}`. The required `scope` also accepts `rolling` and `all`. Automatic selection chooses `all` if any pending path requires it and `rolling` otherwise. It considers local and online nodes' pending paths, or only local paths without shared status. A 202 response gives the accepted `data.scope` and `data.paths`. Recheck status and running values to confirm completion.

Without an orchestrator, 400 `CONFIG_RESTART_UNAVAILABLE` requires a manual restart through the deployment's process manager. A 409 `CONFIG_RESTART_NOT_NEEDED` means nothing is pending. Use `force: true` only for an intentional restart with no pending paths.
