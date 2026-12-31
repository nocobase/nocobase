# Variables, skills, attachments and usage

## Variables and secrets

Variables (`agSecrets`) are environment variables for a runner agent's process. Every one is a secret sealed with the App's secrets service, so `secrets.keys` must be configured first (otherwise `SECRETS_KEY_MISSING`, 503). They are set on an agent, on a working directory (`workdir`) or on a scope the App registers (`scopes.register`), and merged for a run in the order the subject names its scopes, then its working directories, then the agent. They reach only runners with the `secrets` feature. Values are write-only; revealing one and every delivery are audited (`agSecretAudits`, `variable audit list`). The redactor replaces delivered values with `[REDACTED]` in everything a runner reports.

An App can build its own scoped variables page using `useAgentsApi` and `agentsKeys` from `@nocobase/app-plugin-agents/client/kit`. On the CLI: `variable list|set|delete|reveal <scope kind> <scope>`. `pnpm nocobase secrets rotate` reseals them under a new key.

## The skill library

Skills (`agSkills`) follow the open Agent Skills format: a directory with `SKILL.md` (front matter `name` and `description` required) and supporting files under `scripts/`, `references/` and `assets/`. Every save is a version runs get at once; saves name the revision they were made against and conflict with 409 `REVISION_CONFLICT`. Skills are attached to the fixed `global/default` target, a registered application scope, or a working directory. Agents may run a skill's scripts. File contents go to the Drive disk `agents.skills.disk` names. See the README's "What it does" (Skills) and "Configuration" sections.

Every run merges global → application scopes → workdir; later targets override the same slug. `skill attachment get/set global default` requires `agents.agents` read/manage for reading and manage for writing. An empty `skillIds` array clears the target. Agent skill attachments are refused and legacy rows are ignored; agent variables remain supported. `global` is reserved and cannot be registered as an application scope or used for variables. Global changes affect subsequent claims and their existing skill fingerprint; no runner protocol change is needed.

Skills the App's CLI ships (`nocobase.cli.skills`) reach every run beside the run's own.

## Skills the App ships

Never write skills into the library with `skills.create` at start. Keep them in the App's source, one folder per skill (`ai/skills/<name>/SKILL.md`), have the build copy the directory into `dist/`, and declare it in a provider's `boot()`:

```ts
await container.resolve(agentsToken).skills.declareShipped({
  app: { id: 'acme', name: 'Acme' },
  version: packageMetadata.version,
  directory: path.resolve(import.meta.dirname, '../../ai/skills'),
});
```

New skills are added; one nobody changed takes the shipped content whenever it differs, and its history says "Updated with Acme 1.3.0"; one an administrator changed, renamed or deleted is left alone, and a changed one shows "New version available" on the Skills page, to compare and then take or dismiss. Restoring the shipped version or taking the new one makes a skill follow the App again. `version` is a semantic version and orders the releases: an older release starting beside or after a newer one, as in a rolling upgrade or a rollback, changes nothing, and neither does the process of a `nocobase` command (`skipped`). The call returns `{ name, outcome, skillId }` per skill, throws before writing anything when the declaration, the directory or a skill in it is not usable, and accepts `names` (ship only these folders), `previousIds` (ids by name an App recorded when it wrote skills itself; the only way to take over a skill already in the library, otherwise a name in use is `nameTaken`) and `retired` (names no longer shipped: deleted when unchanged, otherwise left to the administrator; never a name that is shipped too).

## Chat attachments

A person may send files with a message: each is uploaded first (`POST /api/agents/chatAttachments`, one file, stored through the file plugin), readable only by its uploader until sent, then sent with the message (`attachmentIds`). After that only the conversation's owner and a run of its agent on that conversation read it. The agent downloads a file with the CLI (`conversation attachment download <file-id>`). Uploads never sent are purged. Size and count limits are the `CHAT_ATTACHMENT_*` constants in `@nocobase/app-plugin-agents/shared/conversations`, whose header comment is the contract.

## Usage, prices and reports

Every run records what it used (tokens per model and tool) as it reports. The Usage page (`usageRoute`, `GET /api/agents/usage`) groups it by agent, person, group, subject, day, model, tool or type; who reads `agents.prices` (Usage · view) sees every run and the Prices tab, where who manages it sets prices; costs are computed from them. Everyone else, a reader of agents included, sees only the runs they started or own. Model calls outside runs (embeddings, reranking, short generations through `models.gateway`) appear as "Other model use" (`GET /api/agents/usage/models`). The App's own report pages read `reporting.usage`, `reporting.runFigures`, `reporting.range` and `reporting.modelUsage` from `agentsToken`, and each subject kind's `reports.describe` labels and groups its runs.
