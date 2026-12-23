# Shipping skills with an application

An application can keep skills in its source and ship them with its code. It declares them on every start; the Agents plugin puts them in the skill library, keeps the ones nobody touched at the application's release, and leaves everything an administrator did alone.

## Declare them

Put one folder per skill in a directory, each named as its skill and holding `SKILL.md` and any files, and declare the directory in a service provider's `boot()`:

```ts
import path from 'node:path';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';

const results = await container.resolve(agentsToken).skills.declareShipped({
  app: { id: 'crm', name: 'NocoCRM' },
  version: packageMetadata.version,
  directory: path.resolve(import.meta.dirname, '../../ai/skills'),
});
```

- `app.id` identifies the application and never changes; `app.name` is what people read. A plugin may declare skills the same way, under its own id.
- `version` is shown beside the skill and in its history. Whether a skill has a newer version depends on its content, not on this number.
- `names` limits the declaration to some folders of the directory. Without it, every folder holding a `SKILL.md` is shipped.
- The build has to copy the directory into `dist/`, because the server reads it at start. `packages/examples/app-plugin-skills-example` is a complete example.
- The call throws when the directory is missing or a `SKILL.md` is not valid, before it writes anything. Catch and log the error if the application should start anyway.

It returns `{ name, outcome, skillId }` per skill. Use `skillId` to attach a skill to a scope with `skills.attach()`, for example when `outcome` is `installed`.

## What happens to each skill

| The library's skill                                            | On start                                                                                         | `outcome`   |
| -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ | ----------- |
| Not there yet                                                  | Added, with its source and the application's version                                             | `installed` |
| Unchanged, and the shipped content is the same                 | Nothing is written                                                                               | `unchanged` |
| Unchanged, and the shipped content is new                      | A new version, noted as "Updated with NocoCRM 1.3.0"                                             | `updated`   |
| Changed or renamed by someone                                  | Left as it is; the Skills page offers the newer version to compare, then to take or dismiss      | `kept`      |
| Deleted by someone                                             | Stays deleted                                                                                    | `deleted`   |
| A person's own skill, or another application's, has the name   | Left as it is and not marked as the application's                                                | `nameTaken` |
| Listed in `retired` because the application no longer ships it | Deleted with its attachments when unchanged; otherwise it stays as the administrator's own skill | `retired`   |

A skill is unchanged while its current content is the shipped content it last took, so restoring that version makes it follow the application again. Taking the offered version does the same, and replaces the skill's name too if it was renamed. Dismissing it hides that content only: the next release that changes the skill is offered again. Starting an older release of the application brings unchanged skills back to that release's content. A folder that is simply no longer declared stays in the library until its name is listed in `retired`.

## Replace start-up code that writes skills itself

An application that called `skills.create` and `skills.save` at start, and recorded the ids of what it created, passes those ids as `previousIds`. They are read only the first time a skill is declared, and tell the plugin which skills were renamed or deleted before it kept track. A skill whose versions were all written by code (no person as author) counts as unchanged; one a person saved counts as changed.

**NocoCRM** keeps the ids in the `agents-skills-v1` row of `crmSettings`. `provisionSkills` becomes the following, and `updateShipped`, `shippedSkill` and the marker's writes go away:

```ts
export async function provisionSkills(
  agents: Agents,
  database: DatabaseManager,
  dir: string,
  logger: SkillLogger,
): Promise<void> {
  const marker = await database
    .query()
    .selectFrom('crmSettings')
    .select('value')
    .where('id', '=', SKILLS_MARKER)
    .executeTakeFirst();
  await agents.skills.declareShipped({
    app: { id: 'crm', name: 'NocoCRM' },
    version: packageMetadata.version,
    directory: dir,
    names: METHOD_SKILLS,
    previousIds: marker ? skillIdsOf(marker.value, logger) : {},
  });
}
```

**NocoITAM** does the same with its own marker and lists the skills it stopped shipping. `refreshShippedSkills`, `retireShippedSkills` and the fingerprints in `shipped-skills.ts` go away:

```ts
await agents.skills.declareShipped({
  app: { id: 'itam', name: 'NocoITAM' },
  version: packageMetadata.version,
  directory: SKILLS_DIR,
  names: [...METHOD_SKILLS, ...WORK_SKILLS, ...READING_SKILLS],
  previousIds: skillIdsOf(await readMarker(database, SKILLS_MARKER)),
  retired: ['renewal-review', 'catalog', 'receiving'],
});
```

Keep reading the marker for as long as installations may upgrade from a release that wrote it. Code that looks a skill up by the marker's id can use the returned `skillId` instead.
