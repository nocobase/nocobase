import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import ts from 'typescript6';

const repo = path.resolve(import.meta.dirname, '..');
const values = ['FormFeedback', 'formFeedbackErrors'];
const types = [
  'FormFeedbackAttempt',
  'FormFeedbackField',
  'FormFeedbackOptions',
];

function exportedNames(file) {
  const runtime = /\.[cm]?js$/.test(file);
  const options = {
    allowJs: true,
    module: ts.ModuleKind.NodeNext,
    moduleResolution: ts.ModuleResolutionKind.NodeNext,
    // Only follow exports from the packed files. Ambient libraries are not package exports.
    noLib: true,
    types: [],
    skipLibCheck: true,
    noEmit: true,
  };
  const host = ts.createCompilerHost(options);
  if (runtime) {
    // TypeScript prefers sibling declarations for .js imports; a runtime check must follow the actual JavaScript.
    const fileExists = host.fileExists;
    host.fileExists = (candidate) =>
      !/\.(?:[cm]?ts|tsx)$/.test(candidate) && fileExists(candidate);
  }
  const program = ts.createProgram([file], options, host);
  const source = program.getSourceFile(file);
  const checker = program.getTypeChecker();
  const symbol = source && checker.getSymbolAtLocation(source);
  return new Set(
    symbol
      ? checker
          .getExportsOfModule(symbol)
          .filter((entry) => {
            const target =
              entry.flags & ts.SymbolFlags.Alias
                ? checker.getAliasedSymbol(entry)
                : entry;
            return (
              (!runtime || target.flags & ts.SymbolFlags.Value) &&
              target.declarations?.some((declaration) =>
                runtime
                  ? /\.[cm]?js$/.test(declaration.getSourceFile().fileName)
                  : declaration.getSourceFile().isDeclarationFile,
              )
            );
          })
          .map((entry) => entry.name)
      : [],
  );
}

function checkRuntimePackage(
  directory,
  requiredValues,
  requiredTypes,
  subpath = '.',
) {
  const manifest = JSON.parse(
    fs.readFileSync(path.join(directory, 'package.json'), 'utf8'),
  );
  const entry = manifest.exports?.[subpath];
  const runtime = entry?.import ?? (subpath === '.' ? manifest.main : null);
  const declarations =
    entry?.types ?? (subpath === '.' ? manifest.types : null);
  if (!runtime || !declarations)
    throw new Error(
      'The runtime package must publish JavaScript and declarations.',
    );
  for (const [file, required] of [
    [runtime, requiredValues],
    [declarations, [...requiredValues, ...requiredTypes]],
  ]) {
    const exported = exportedNames(path.resolve(directory, file));
    const missing = required.filter((name) => !exported.has(name));
    if (missing.length)
      throw new Error(
        `${manifest.name}@${manifest.version} lacks ${missing.join(', ')} in ${file}.`,
      );
  }
  return manifest.version;
}

export function checkFormFeedbackPackage(directory) {
  return checkRuntimePackage(directory, values, types);
}

export function checkPendingFeedbackPackage(directory) {
  return checkRuntimePackage(
    directory,
    ['usePendingFeedback'],
    ['PendingFeedback'],
  );
}

export function checkAvatarInitialsPackage(directory) {
  return checkRuntimePackage(
    directory,
    ['getAvatarInitials'],
    ['AvatarInitialsOptions'],
  );
}

export function checkRequiredMarkPackage(directory) {
  return checkRuntimePackage(directory, ['RequiredMark'], []);
}

export function checkListPlaceholderPackage(directory) {
  return checkRuntimePackage(
    directory,
    ['ListEmpty', 'ListError', 'ListNoResults'],
    ['ListPlaceholderOptions'],
  );
}

/** The exports the agents Registry items import from the agents plugin, by the subpath they import them from. */
const AGENTS_EXPORTS = [
  [
    './shared/models',
    ['REASONING_LEVELS', 'isReasoningLevel'],
    ['ReasoningLevel'],
  ],
  [
    './client/chat',
    ['useThinkingMemory', 'shownThinking', 'thinkingLevelText'],
    [],
  ],
];

export function checkAgentsPluginPackage(directory) {
  let version;
  for (const [subpath, requiredValues, requiredTypes] of AGENTS_EXPORTS)
    version = checkRuntimePackage(
      directory,
      requiredValues,
      requiredTypes,
      subpath,
    );
  return version;
}

export function runtimeFloor(
  registry,
  itemName = 'feedback-form',
  packageName = '@nocobase/app-client',
) {
  const item = registry.items.find((entry) => entry.name === itemName);
  const spec = item?.dependencies?.find((value) =>
    value.startsWith(`${packageName}@`),
  );
  const range = spec?.slice(`${packageName}@`.length);
  // Fail closed for unions or ranges whose minimum has not been explicitly checked.
  const floor = range?.match(
    /^(?:\^|~)?(\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?)$/,
  )?.[1];
  if (!floor)
    throw new Error(
      `${itemName} must declare a single exact, caret or tilde ${packageName.replace('@nocobase/', '')} version floor.`,
    );
  return floor;
}

export function checkFormFeedbackPeer(registry, manifest) {
  const item = registry.items.find((entry) => entry.name === 'feedback-form');
  const spec = item?.dependencies?.find((value) =>
    value.startsWith('@nocobase/i18n@'),
  );
  const range = spec?.slice('@nocobase/i18n@'.length);
  const peer = manifest.peerDependencies?.['@nocobase/i18n'];
  // Use the runtime's declared contract verbatim, so installing the item cannot downgrade its translation context.
  if (!peer || range !== peer)
    throw new Error(
      `feedback-form must declare @nocobase/i18n@${peer ?? 'the runtime peer range'}, matching the published runtime.`,
    );
}

function run(command, args) {
  const result = spawnSync(command, args, {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  if (result.status !== 0 || result.error)
    throw new Error(`${command} failed while checking the published runtime.`);
  return result.stdout;
}

export function checkRelease(
  registryUrl = 'https://registry.npmjs.org',
  registry = JSON.parse(
    fs.readFileSync(
      path.join(repo, 'ui-library/registry/components/registry.json'),
      'utf8',
    ),
  ),
  agentsRegistry = JSON.parse(
    fs.readFileSync(
      path.join(repo, 'ui-library/registry/agents/registry.json'),
      'utf8',
    ),
  ),
  authorizationRegistry = JSON.parse(
    fs.readFileSync(
      path.join(repo, 'ui-library/registry/authorization/registry.json'),
      'utf8',
    ),
  ),
) {
  const work = fs.mkdtempSync(
    path.join(os.tmpdir(), 'registry-runtime-release-'),
  );
  try {
    const packages = new Map();
    for (const [itemName, checkPackage, source, packageName] of [
      ['feedback-form', checkFormFeedbackPackage, registry],
      ['property-fields', checkAvatarInitialsPackage, registry],
      ['loading', checkPendingFeedbackPackage, registry],
      ['pending-button', checkPendingFeedbackPackage, registry],
      ['list-feedback', checkListPlaceholderPackage, registry],
      [
        'default-access-editor',
        checkRequiredMarkPackage,
        authorizationRegistry,
      ],
      // The thinking level menu imports these plugin exports.
      [
        'agent-picker',
        checkAgentsPluginPackage,
        agentsRegistry,
        '@nocobase/app-plugin-agents',
      ],
      [
        'agent-chat',
        checkAgentsPluginPackage,
        agentsRegistry,
        '@nocobase/app-plugin-agents',
      ],
    ].filter(
      // The components are required; an agents or authorization registry without these items has nothing to check.
      ([itemName, , source]) =>
        source === registry ||
        source.items.some((entry) => entry.name === itemName),
    )) {
      const runtimePackage = packageName ?? '@nocobase/app-client';
      const floor = runtimeFloor(source, itemName, runtimePackage);
      const spec = `${runtimePackage}@${floor}`;
      try {
        // Several items share a floor. Check each against the same immutable tarball for this run.
        if (!packages.has(spec)) {
          const itemWork = path.join(work, itemName);
          fs.mkdirSync(itemWork);

          const [packed] = JSON.parse(
            run('npm', [
              'pack',
              spec,
              `--registry=${registryUrl}`,
              '--ignore-scripts',
              '--json',
              '--pack-destination',
              itemWork,
              '--cache',
              path.join(work, 'npm-cache'),
            ]),
          );
          run('tar', [
            '-xzf',
            path.join(itemWork, packed.filename),
            '-C',
            itemWork,
          ]);

          packages.set(spec, {
            directory: path.join(itemWork, 'package'),
            integrity: packed.integrity,
          });
        }
        const { directory, integrity } = packages.get(spec);
        if (itemName === 'feedback-form') {
          checkFormFeedbackPeer(
            registry,
            JSON.parse(
              fs.readFileSync(path.join(directory, 'package.json'), 'utf8'),
            ),
          );
        }
        const version = checkPackage(directory);
        if (version !== floor)
          throw new Error(
            'The downloaded runtime does not match the declared floor.',
          );
        console.log(
          `${itemName} registry release allowed: ${runtimePackage}@${version} (${integrity}).`,
        );
      } catch (error) {
        throw new Error(
          `${itemName} requires a published ${runtimePackage}@${floor}: ${error.message}`,
          { cause: error },
        );
      }
    }
  } finally {
    fs.rmSync(work, { recursive: true, force: true });
  }
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href
) {
  try {
    checkRelease();
  } catch (error) {
    console.error(
      `Registry release blocked: ${error.message} Publish the runtime first, then raise the item's runtime dependency floor to that obtainable release before retrying.`,
    );
    process.exitCode = 1;
  }
}
