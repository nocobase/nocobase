import { cp, rm } from 'node:fs/promises';

// TypeScript copies the imported package manifest into dist, where it would shadow the published exports.
await rm(new URL('../dist/package.json', import.meta.url), { force: true });

// The server reads the shipped skills beside its compiled code, as it does beside its source.
await cp(
  new URL('../ai', import.meta.url),
  new URL('../dist/ai', import.meta.url),
  { recursive: true },
);
