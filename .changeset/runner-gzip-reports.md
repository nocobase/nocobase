---
"@nocobase/agent-protocol": patch
"@nocobase/agent-runner": patch
"@nocobase/app-plugin-agents": patch
---

Compress runner event and completion reports to reduce bandwidth and help large reports pass through request-size limits. Use JSON when the application lacks gzip support or replies with HTTP 415.
