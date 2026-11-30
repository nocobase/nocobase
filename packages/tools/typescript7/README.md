# @nocobase/typescript7

This package lets an application running TypeScript 6 use the native TypeScript compiler for `pnpm build` and `nocobase-typecheck` while keeping the TypeScript 6 JavaScript API. Set `NOCOBASE_TSC=tsc` to select the application's own compiler. Applications that install TypeScript 7 directly can remove this compatibility package and run the standard `tsc`.
