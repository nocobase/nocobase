---
'@nocobase/app-template-default': patch
---

Build the application image on Node.js 24.24.0. The previous pin, 24.15.0, predates the fix for the Brotli decoder flaw CVE-2026-111497, which can lead to remote code execution. An existing application changes `NODE_VERSION` in its own `Dockerfile`, or passes `--build-arg NODE_VERSION=24.24.0`, and rebuilds its image.
