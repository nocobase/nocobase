---
"@nocobase/app-server": patch
"@nocobase/app-skills": patch
---

Keep APP_CONFIG_NODE_ID optional in built variables manifests so managed child applications deploy without an explicit configuration node ID. The configuration plugin continues to generate an instance ID when the variable is unset. Rebuild existing deployment archives to include the corrected manifest.
