import { z } from 'zod';

import { PLUGIN_SOURCES } from '@nocobase/app-server/plugins';

import {
  FOUNDATION_PLUGIN_EDITIONS,
  FOUNDATION_PLUGIN_POLICIES,
  type FoundationLocalizedText,
  type FoundationPackageManager,
  type FoundationPluginEdition,
  type FoundationPluginPolicy,
  type FoundationPluginView,
  type FoundationPluginsMeta,
} from '../../shared/plugins.js';

/** npm's limit on a package name's length. */
const PACKAGE_NAME_MAX_LENGTH = 214;
/** More client registrations than any application has; a longer list is not a browser's. */
const CLIENT_PLUGINS_MAX = 500;

const ClientPackage = z.string().min(1).max(PACKAGE_NAME_MAX_LENGTH);

export const PluginsQuery: z.ZodObject<{
  client: z.ZodOptional<
    z.ZodUnion<readonly [z.ZodString, z.ZodArray<z.ZodString>]>
  >;
}> = z.strictObject({
  client: z
    .union([ClientPackage, z.array(ClientPackage).max(CLIENT_PLUGINS_MAX)])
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

const Surface = z.enum(['client', 'server', 'cli']);

type PluginShape = {
  packageName: z.ZodString;
  name: z.ZodString;
  version: z.ZodOptional<z.ZodString>;
  source: z.ZodType<FoundationPluginView['source']>;
  title: z.ZodOptional<z.ZodType<FoundationLocalizedText>>;
  description: z.ZodOptional<z.ZodType<FoundationLocalizedText>>;
  docs: z.ZodOptional<z.ZodType<FoundationLocalizedText>>;
  edition: z.ZodOptional<z.ZodType<FoundationPluginEdition>>;
  pluginPolicy: z.ZodOptional<z.ZodType<FoundationPluginPolicy>>;
  dependencyField: z.ZodOptional<
    z.ZodEnum<{
      dependencies: 'dependencies';
      devDependencies: 'devDependencies';
    }>
  >;
  enabled: z.ZodBoolean;
  state: z.ZodType<FoundationPluginView['state']>;
  skillsOnly: z.ZodBoolean;
  registrationUnknown: z.ZodBoolean;
  issues: z.ZodArray<z.ZodType<FoundationPluginView['issues'][number]>>;
  unregisteredEntries: z.ZodArray<
    z.ZodType<FoundationPluginView['unregisteredEntries'][number]>
  >;
  requires: z.ZodArray<z.ZodString>;
  optionalRequires: z.ZodArray<z.ZodString>;
  missingRequires: z.ZodArray<z.ZodString>;
  referencedBy: z.ZodArray<z.ZodString>;
};

/** A `ZodObject`, so an application that ejects the route can `.extend()` it. */
export const PluginSchema: z.ZodObject<PluginShape> = z
  .object({
    packageName: z.string(),
    name: z.string().meta({
      description:
        'The name `pnpm nocobase plugin` commands take: the short name of an official plugin, the package name otherwise.',
    }),
    version: z.string().optional().meta({
      description: 'The installed version in the source project or deployment.',
    }),
    source: z.enum(PLUGIN_SOURCES as [FoundationPluginView['source']]).meta({
      description:
        "Where it comes from, as `plugin inspect` reports it: `custom` for a package in the application's own source, whatever its name; otherwise `official` in the `@nocobase` scope and `third-party` in any other. `unknown` only in a deployment whose build did not record it.",
    }),
    title: LocalizedText.optional(),
    description: LocalizedText.optional(),
    docs: LocalizedText.optional().meta({
      description: 'Its documentation, an `http:` or `https:` address.',
    }),
    edition: z
      .enum(FOUNDATION_PLUGIN_EDITIONS as [FoundationPluginEdition])
      .optional()
      .meta({
        description:
          'The lowest commercial edition it needs; absent for a Community plugin.',
      }),
    pluginPolicy: z
      .enum(FOUNDATION_PLUGIN_POLICIES as [FoundationPluginPolicy])
      .optional()
      .meta({
        description: "How its edition's application template installs it.",
      }),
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
    unregisteredEntries: z.array(Surface).meta({
      description:
        'For a plugin only partly registered, the places it exports an entry for that the application does not register it in.',
    }),
    requires: z.array(z.string()).meta({
      description:
        'Application plugins this one builds on, from its dependencies and peerDependencies.',
    }),
    optionalRequires: z.array(z.string()).meta({
      description:
        'Those of `requires` its manifest marks optional: it starts without them and loses only the features that need them.',
    }),
    missingRequires: z.array(z.string()).meta({
      description:
        'Those of `requires` it cannot work without that the application has not enabled. Optional ones and one whose registration cannot be told are not counted.',
    }),
    referencedBy: z.array(z.string()).meta({
      description:
        "The application's own source files that would still import it once its registrations were removed; unregistering it first needs them changed. Always empty in a deployment, which has no source to read.",
    }),
  })
  .meta({ ref: 'FoundationPlugin' }) satisfies z.ZodType<FoundationPluginView>;

type PluginsMetaShape = {
  total: z.ZodNumber;
  deployed: z.ZodBoolean;
  packageManager: z.ZodType<FoundationPackageManager>;
};

/** A `ZodObject`, so an application that ejects the route can `.extend()` it. */
export const PluginsMetaSchema: z.ZodObject<PluginsMetaShape> = z.object({
  total: z
    .number()
    .int()
    .nonnegative()
    .meta({ description: 'Number of plugins in this list.' }),
  deployed: z.boolean().meta({
    description:
      'The application runs from a build, which installs only dependencies.',
  }),
  packageManager: z.enum(['pnpm', 'npm', 'yarn']).meta({
    description:
      "The package manager the application's commands run with, from its packageManager field or lockfile.",
  }),
}) satisfies z.ZodType<FoundationPluginsMeta>;
