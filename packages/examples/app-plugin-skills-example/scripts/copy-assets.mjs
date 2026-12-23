import { cp } from 'node:fs/promises';

// The server reads the shipped skills beside its compiled code, as it does beside its source.
await cp(
  new URL('../ai', import.meta.url),
  new URL('../dist/ai', import.meta.url),
  { recursive: true },
);
