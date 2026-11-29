---
"@nocobase/app-cli": patch
---

Keep platform packages that declare no C library, such as esbuild's `@esbuild/linux-x64`, when building for `linux-x64-musl`, and pick the target's member of a scoped platform set by the `os`, `cpu` and `libc` it declares, as an install on the target would.
