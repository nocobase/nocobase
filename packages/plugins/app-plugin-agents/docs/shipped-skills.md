# Shipping skills with an application

An application can keep skills in its source and ship them with its code. It declares them on every start; the Agents plugin puts them in the skill library, keeps the ones nobody touched at the application's release, and leaves everything an administrator did alone.

## Declare them

Put one folder per skill in a directory, each named as its skill and holding `SKILL.md` and any files:

```text
ai/skills/
  order-follow-up/
    SKILL.md
    references/tone.md
  meeting-notes/
    SKILL.md
```

Declare the directory in a service provider's `boot()`:

```ts
import path from 'node:path';

import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
import { ServiceProvider } from '@nocobase/service-provider';

import packageMetadata from '../../package.json' with { type: 'json' };

export class ShippedSkillsProvider extends ServiceProvider<Application> {
  public override readonly name = 'acme/shipped-skills';

  public override async boot(): Promise<void> {
    await this.app.container.resolve(agentsToken).skills.declareShipped({
      app: { id: 'acme', name: 'Acme' },
      version: packageMetadata.version,
      directory: path.resolve(import.meta.dirname, '../../ai/skills'),
    });
  }
}
```

- `app.id` (up to 64 characters) identifies the application and never changes; `app.name` (up to 200) is what people read. A plugin may declare skills the same way, under its own id.
- `version` is a semantic version, such as `1.3.0` or `2.0.0-beta.4`, of up to 64 characters. It is shown beside the skill and in its history, and tells which of two releases is newer. Everything declared under one `app.id` carries the same version.
- `names` limits the declaration to some folders of the directory. Without it, every folder holding a `SKILL.md` is shipped.
- The build has to copy the directory into `dist/`, because the server reads it at start.
- The call checks the whole declaration before it writes anything, and throws when a value is empty or too long, the directory is missing, a `SKILL.md` is not valid, a skill's files are over the library's limits or at a path it does not allow, or a name is both shipped and `retired`. Catch and log the error if the application should start anyway.

It returns `{ name, outcome, skillId }` per skill. Use `skillId` to attach a skill to a scope with `skills.attach()`, for example when `outcome` is `installed`.

## What happens to each skill

| The library's skill                                            | On start                                                                                                  | `outcome`   |
| -------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- | ----------- |
| Not there yet                                                  | Added, with its source and the application's version                                                      | `installed` |
| Unchanged, and the shipped content is the same                 | No new version is made                                                                                    | `unchanged` |
| Unchanged, and the shipped content is new                      | A new version, noted as "Updated with Acme 1.3.0"                                                         | `updated`   |
| Changed or renamed by someone                                  | Left as it is; the Skills page offers the newer version to compare, then to take or dismiss               | `kept`      |
| Deleted by someone                                             | Stays deleted                                                                                             | `deleted`   |
| Not on record as the application's, but its name is in use     | Left as it is and not marked as the application's, whoever or whatever created it                         | `nameTaken` |
| Listed in `retired` because the application no longer ships it | Deleted with its attachments when unchanged; otherwise it stays as the administrator's own skill (`kept`) | `retired`   |
| Declared by an older release, or by a CLI command              | Nothing is looked at or written                                                                           | `skipped`   |

A skill is unchanged while its current content is the shipped content it last took, so restoring that version makes it follow the application again. Taking the offered version does the same, and replaces the skill's name too if it was renamed; when another skill has that name by then, the update is refused until that skill is renamed or deleted. Dismissing the offer hides that content only: the next release that changes the skill is offered again. A folder that is simply no longer declared stays in the library until its name is listed in `retired`.

## Rolling upgrades and rollbacks

The plugin remembers the newest release that declared an application's skills. An instance of an older release that is still running, or starts again beside upgraded ones, gets `skipped` for every skill and changes nothing, neither the skills nor the newer version offered for a changed one. Two instances starting at once end at the newer release's content.

The same holds for a deliberate rollback: the skills stay at the newer release's content. To go back to the older one, restore the earlier version from the skill's history. Development builds that change skills without a new version number are taken as the same release, so the last one started wins; give each deployed build its own version.

A `nocobase` command that starts the application, such as `nocobase db sample`, runs its providers too. A declaration in such a process is checked and then `skipped`; only the server installs and updates skills.

## Take over skills the application added itself

An application that wrote its skills with `skills.create` before has to say which ones are its own: pass the ids it recorded as `previousIds`, by declared name. Without an id, a skill already in the library under a declared name is never taken over, even when no person ever saved it, and the outcome is `nameTaken`.

```ts
await agents.skills.declareShipped({
  app: { id: 'acme', name: 'Acme' },
  version: packageMetadata.version,
  directory: SKILLS_DIR,
  // The ids start-up code recorded when it created the skills, such as in a settings row.
  previousIds: await recordedSkillIds(),
  // Skills it created then and no longer ships.
  retired: ['weekly-digest'],
});
```

- The ids are read only the first time a name is declared. They also tell which skills were renamed or deleted before the plugin kept track.
- The last content no person saved is taken as what the application shipped, so a skill whose current version was written by code counts as unchanged and one a person saved counts as changed.
- Once declared this way, the start-up code that created and updated the skills can go. Keep passing the ids for as long as installations may upgrade from a release that recorded them.
