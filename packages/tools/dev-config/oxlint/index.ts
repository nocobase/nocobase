import { fileURLToPath } from 'node:url';
import type { DummyRuleMap, OxlintConfig, OxlintOverride } from 'oxlint';

import {
  applicationBrowserApiFiles,
  applicationClientFiles,
  applicationNodeFiles,
  browserApiFiles,
  browserApiRestrictions,
  commandFiles,
  commandImportRestrictions,
  commandConsoleRestrictions,
  commandPropertyRestrictions,
  defaultIgnores,
  nonBrowserApiFiles,
  reactFiles,
  testFiles,
  toolingFiles,
  typescriptFiles,
} from '../lint/policy.js';
import {
  baseRules,
  reactRules,
  nativeReactCompatibilityRules,
  typeAwareRules,
  typescriptRules,
  untypedRules,
  vitestRules,
} from './native-rules.js';

const allFiles: string[] = ['**/*.{js,jsx,mjs,cjs,ts,tsx,mts,cts}'];
const nodeTestFiles: string[] = ['**/tests/build/**/*.test.mjs'];
const policyPlugin = {
  name: 'nocobase',
  specifier: fileURLToPath(new URL('./policy-rules.js', import.meta.url)),
};

export interface SharedConfigOptions {
  ignores?: string[];
  rules?: DummyRuleMap;
  overrides?: OxlintOverride[];
  /** Files using node:test get Node globals and skip the Vitest preset. */
  nodeTestFiles?: string[];
}

export const node: OxlintOverride[] = [
  { files: allFiles, env: { node: true } },
];

export const react: OxlintOverride[] = [
  {
    files: reactFiles,
    env: { browser: true },
    jsPlugins: [policyPlugin],
    rules: {
      ...reactRules,
      ...nativeReactCompatibilityRules,
      'nocobase/no-client-env': 'error',
    },
  },
];

const createBrowserApiOverride = (files: string[]): OxlintOverride => ({
  files,
  excludeFiles: nonBrowserApiFiles,
  rules: {
    'no-restricted-properties': ['error', ...browserApiRestrictions],
  },
});

const createTestOverrides = (nodeTests: string[]): OxlintOverride[] => [
  {
    files: nodeTests,
    env: { node: true },
    jsPlugins: [policyPlugin],
    rules: { 'nocobase/no-partial-clock-fake': 'error' },
  },
  {
    files: testFiles,
    excludeFiles: nodeTests,
    env: { vitest: true },
    jsPlugins: [policyPlugin],
    rules: { ...vitestRules, 'nocobase/no-partial-clock-fake': 'error' },
  },
];

const createConfig = (
  options: SharedConfigOptions,
  environment: OxlintOverride[],
): OxlintConfig => ({
  plugins: ['eslint', 'typescript', 'react', 'vitest'],
  categories: { correctness: 'off' },
  env: { es2024: true },
  options: { typeAware: true, reportUnusedDisableDirectives: 'warn' },
  ignorePatterns: [
    '**/node_modules/**',
    ...defaultIgnores,
    // Node's build tests are sources, unlike the build output that the shared ignore covers.
    '!**/tests/build/**',
    '**/.claude/worktrees/**',
    '**/.pnpm-store/**',
    '**/vendor/**',
    ...(options.ignores ?? []),
  ],
  rules: baseRules,
  overrides: [
    {
      files: typescriptFiles,
      rules: { ...typescriptRules, ...typeAwareRules },
    },
    ...environment,
    ...createTestOverrides([
      ...nodeTestFiles,
      ...(options.nodeTestFiles ?? []),
    ]),
    {
      files: testFiles,
      rules: {
        'typescript/no-explicit-any': 'off',
        'no-unused-expressions': 'off',
      },
    },
    { files: [...testFiles, ...toolingFiles], rules: untypedRules },
    {
      files: commandFiles,
      excludeFiles: testFiles,
      jsPlugins: [policyPlugin],
      rules: {
        'no-restricted-properties': [
          'error',
          ...commandPropertyRestrictions,
          ...commandConsoleRestrictions,
        ],
        'no-restricted-imports': ['error', commandImportRestrictions],
        'nocobase/no-direct-command-output': 'error',
      },
    },
    { files: allFiles, rules: options.rules },
    ...(options.overrides ?? []),
  ],
});

export const createUniversalLibraryConfig = (
  options: SharedConfigOptions = {},
): OxlintConfig => createConfig(options, []);

export const createNodeLibraryConfig = (
  options: SharedConfigOptions = {},
): OxlintConfig => createConfig(options, node);

export const createClientLibraryConfig = (
  options: SharedConfigOptions = {},
): OxlintConfig =>
  createConfig(options, [
    ...react,
    createBrowserApiOverride(browserApiFiles),
    { files: applicationNodeFiles, env: { node: true } },
  ]);

export const createShadcnRegistryConfig = (
  root = 'client',
): OxlintOverride[] => [
  {
    files: [`${root}/components/ui/**/*.tsx`, `${root}/hooks/use-mobile.ts`],
    rules: {
      'react/only-export-components': 'off',
      'react/set-state-in-effect': 'off',
      'react/no-unstable-nested-components': 'off',
      'react/no-array-index-key': 'off',
      'react/no-danger': 'off',
      'react/hook-use-state': 'off',
    },
  },
  {
    files: [`${root}/components/ui/chart.tsx`],
    rules: {
      'typescript/no-unsafe-assignment': 'off',
      'typescript/no-unsafe-member-access': 'off',
      'typescript/no-unsafe-argument': 'off',
      'typescript/restrict-template-expressions': 'off',
    },
  },
];

export const createApplicationConfig = (
  options: SharedConfigOptions = {},
): OxlintConfig =>
  createConfig(options, [
    ...react.map((config) => ({ ...config, files: applicationClientFiles })),
    createBrowserApiOverride(applicationBrowserApiFiles),
    { files: applicationNodeFiles, env: { node: true } },
    ...createShadcnRegistryConfig(),
  ]);
