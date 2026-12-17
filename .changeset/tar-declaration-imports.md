---
'@nocobase/tar': patch
---

Publish declarations whose relative imports end in `.js`, so TypeScript consumers that do not enable `allowImportingTsExtensions` can type-check against the package.
