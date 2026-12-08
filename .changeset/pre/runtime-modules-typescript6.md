---
'@nocobase/dev-config': patch
---

Read the shared modules' exports with the TypeScript 6 compiler API, so building an application that uses TypeScript 7 no longer fails in the runtime-modules Vite plugin. The compiler loads only when the shared modules are analyzed, so loading the Vite configuration and starting a development server no longer pay for it.
