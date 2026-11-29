---
name: Pro synchronizes the default pnpm catalog
description: Pro installs vendored NocoBase packages from the Pro workspace root and synchronizes the default catalog. Named catalogs need matching support in Pro.
type: project
modified: 2026-11-29
---

Before introducing a named pnpm catalog, check Pro’s workspace synchronizer and test installation with NocoBase under vendor/nocobase3 in the Pro workspace.

**Why:** pnpm resolves catalogs at the workspace root. Pro’s synchronizer reads the vendored default catalog and selected settings. A dependency that relies on a named catalog available only in the vendor tree fails during Pro installation.

**How to apply:** Run Pro’s synchronizer followed by a non-frozen install from the Pro root. When the synchronizer only copies the default catalog, declare package-specific version exceptions directly in the relevant manifests. Use package-local compiler dependencies for build scripts because `pnpm -w` from a vendored package can pick up the nested NocoBase workspace.
