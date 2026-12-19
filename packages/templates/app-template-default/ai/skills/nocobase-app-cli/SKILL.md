---
name: nocobase-app-cli
description: Use the nocobase-app CLI to sign in, discover live business commands, and interact with this NocoBase application within the signed-in user's permissions.
---

# Using `nocobase-app`

Use the `nocobase-app` command line whenever you need to read or update data in this NocoBase application. Every command runs over the application's HTTP API with the signed-in person's real permissions.

## Session and authentication

Check the active profile before running business commands:

```bash
nocobase-app whoami --json
```

If no profile is signed in, run `nocobase-app login --server <url>` and give the user the verification URL and device code to approve in their browser. In headless or CI environments, authenticate with `NOCOBASE_APP_SERVER` and `NOCOBASE_APP_API_KEY` instead.

## Discovering commands

The command tree is published dynamically by the server's `GET /api/cli/manifest` and includes only the commands the current user is allowed to run. Always inspect the live CLI help instead of guessing endpoints or flags:

```bash
nocobase-app --help
nocobase-app docs <command>
```

## Structured output and safety

Pass `--json` when reading or chaining command output so you receive the standard `cli-envelope` document (`schemaVersion`, `ok`, `result`, `error`, `warnings`). Respect permission refusals and confirmation prompts; never try to bypass a denied command through raw HTTP requests or another identity.

## Application-specific workflows

Add your application's recurring business commands, domain terminology, and safe mutation rules here so agents follow your team's conventions automatically.
