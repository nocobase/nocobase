---
name: Plural keys in plugin client locales need every plural form
description: A plugin client key ending in _one/_other fails tests/scripts/plugin-locales.test.mjs for languages with more plural forms (ru _few/_many); prefer one non-plural key.
type: feedback
modified: 2026-12-14
---

Several plugins' non-English client locales spread the English `settings` copy. `tests/scripts/plugin-locales.test.mjs` loads every locale and fails when a language such as ru-RU resolves `key_many` and finds only `key_other`. The authorization plugin's own package tests pass, so the failure first shows in the repository's script tests in CI.

**Why:** New `_one`/`_other` keys in the authorization plugin's `settings-en-US.ts` failed CI's "Test (others)" shard although every package test passed.

**How to apply:** Phrase new counts without plurals (`'Sharing rules: {{count}}'`), or supply every plural form each supported language needs, and run `node --test tests/scripts/plugin-locales.test.mjs` after adding plugin client copy.
