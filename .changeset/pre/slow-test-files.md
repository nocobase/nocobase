---
'@nocobase/dev-config': patch
---

List the slowest test files after `vitest run`. The Node and React Vitest presets print a package's ten slowest test files, marking those of 30 seconds or more, and in GitHub Actions add the files of 30 seconds or more to the job summary. The report is added only beside Vitest's default reporters and never in watch mode, so a run with reporters of its own, such as `--reporter=json`, prints exactly what it did before, and the report never changes a run's result.
