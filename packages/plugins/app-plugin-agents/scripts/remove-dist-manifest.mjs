import { rm } from 'node:fs/promises';

// TypeScript copies the imported package manifest into dist. The copy would shadow the
// published exports for server self-imports when an application vendors the entire dist tree.
await rm(new URL('../dist/package.json', import.meta.url), { force: true });
