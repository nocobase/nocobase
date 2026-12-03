---
"@nocobase/app-cli": patch
---

Keep esbuild's statically linked `@esbuild/linux-x64` when building for `linux-x64-musl` instead of dropping it, and pick the target's member of a scoped platform set by the `os`, `cpu` and `libc` it declares, as an install on the target would. Other plain `linux-<arch>` packages are still treated as glibc builds.
