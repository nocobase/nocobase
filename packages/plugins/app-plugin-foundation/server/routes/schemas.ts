import { z } from 'zod';

import type {
  FoundationLocalizedText,
  FoundationPluginView,
  FoundationPluginsMeta,
} from '../../shared/plugins.js';

export const PluginsQuery: z.ZodObject<{
  client: z.ZodOptional<
    z.ZodUnion<readonly [z.ZodString, z.ZodArray<z.ZodString>]>
  >;
}> = z.strictObject({
  client: z
    .union([z.string(), z.array(z.string())])
    .optional()
    .meta({
      description:
        'A package the browser application registers; repeat it for each. Without it, a plugin with a page counts as registered in the browser exactly when it is on the server.',
    }),
});

const LocalizedText: z.ZodType<FoundationLocalizedText> = z
  .union([z.string(), z.record(z.string(), z.string())])
  .meta({
    ref: 'FoundationLocalizedText',
    description: 'One text, or one per locale such as `en-US` and `zh-CN`.',
  });

export const PluginSchema: z.ZodType<FoundationPluginView> = z
  .object({
    packageName: z.string(),
    name: z.string().meta({
      description:
        'The name `pnpm nocobase plugin` commands take: the short name of an official plugin, the package name otherwise.',
    }),
    version: z.string().optional().meta({
      description: 'The installed version in the source project or deployment.',
    }),
    title: LocalizedText.optional(),
    description: LocalizedText.optional(),
    docs: LocalizedText.optional(),
    dependencyField: z
      .enum(['dependencies', 'devDependencies'])
      .optional()
      .meta({
        description: "Where the application's package.json declares it.",
      }),
    enabled: z.boolean().meta({
      description: 'Whether the running application registers it.',
    }),
    state: z
      .enum([
        'absent',
        'preinstalled',
        'registered',
        'unregistered',
        'inconsistent',
      ])
      .meta({
        description: 'The state `pnpm nocobase plugin inspect` reports.',
      }),
    skillsOnly: z.boolean().meta({
      description:
        'The plugin ships only Agent Skills, so declaring it in dependencies enables it.',
    }),
    registrationUnknown: z.boolean().meta({
      description:
        'Only the CLI could register it, and this deployment was built before the build recorded what the CLI registers; rebuild to tell.',
    }),
    issues: z
      .array(
        z.enum([
          'PLUGIN_NOT_INSTALLED',
          'DEPENDENCY_MISSING',
          'REGISTERED_DEV_DEPENDENCY',
          'PARTIALLY_REGISTERED',
          'CLIENT_ENTRY_UNEXPECTED',
          'SERVER_ENTRY_UNEXPECTED',
          'CLI_ENTRY_UNEXPECTED',
        ]),
      )
      .meta({
        description: 'Registration problems, as `plugin inspect` codes.',
      }),
    requires: z.array(z.string()).meta({
      description: 'Application plugins this one builds on.',
    }),
    optionalRequires: z.array(z.string()).meta({
      description:
        'Those of `requires` its manifest marks optional: it starts without them and loses only the features that need them.',
    }),
    missingRequires: z.array(z.string()).meta({
      description:
        'Those of `requires` the application has not enabled; for an enabled plugin, only those it cannot work without. One whose registration cannot be told is not counted.',
    }),
  })
  .meta({ ref: 'FoundationPlugin' });

export const PluginsMetaSchema: z.ZodType<FoundationPluginsMeta> = z.object({
  deployed: z.boolean().meta({
    description:
      'The application runs from a build, which installs only dependencies.',
  }),
});
