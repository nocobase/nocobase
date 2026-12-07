---
'@nocobase/worker-thread': patch
---

Type the configuration `createWorkerRpc` returns as `WorkerRpc<THost>`, so APIs that accept it can check at compile time that it offers the methods their Worker calls. Runtime behavior is unchanged, and `WorkerRpc` without a type argument still accepts any configuration.
