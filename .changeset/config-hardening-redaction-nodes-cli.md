---
'@nocobase/app-server': patch
'@nocobase/app-plugin-config': patch
'@nocobase/app-cli': patch
'@nocobase/app-skills': patch
---

Harden runtime configuration writes: keys below a secret-looking mapping are named by their public parent in diffs, status, update results, audit records, provenance and validation issues; a connection string with a credential is sealed in the database store, refused by the YAML store and redacted in every output, including libpq key-value strings with quotes, semicolon strings with unparsable tokens and JDBC URLs. Node status no longer comes back after an instance stops, uses time-zone-aware timestamps and never counts a node that refused the latest revision as applied. The configuration routes answer for the YAML store, no store and no database with a clear error or the right revision, and a restart is audited with its outcome. On the command line, `config store clear` also removes entries the store cannot open and entries the configuration ignores and checks `--if-revision` and `--path` when nothing matches; store commands and `config status` work while the configuration is invalid so it can be repaired; `config get` and `config list` conceal copies of secrets an environment variable overrides and show published leaves below secret-looking names; `config list` reports warnings and the values an instance starting now runs with; `config unset` reports a stored value that still decides the path; and `config store export` reports entries it could not open and replaces an existing file atomically with owner-only permissions.
