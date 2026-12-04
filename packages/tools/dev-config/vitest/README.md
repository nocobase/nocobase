# Vitest factories

Use the Node factory for server packages:

```js
import { createNodeVitestConfig } from '@nocobase/dev-config/vitest/node';

export default createNodeVitestConfig({
  test: {
    include: ['tests/**/*.test.ts'],
  },
});
```

Use the React factory for browser components:

```js
import { createReactVitestConfig } from '@nocobase/dev-config/vitest/react';

export default createReactVitestConfig({
  resolve: {
    alias: {
      '@': new URL('./client', import.meta.url).pathname,
    },
  },
  test: {
    include: ['tests/**/*.test.{ts,tsx}'],
  },
});
```

The React factory installs the React Vite plugin, uses JSDOM, loads
`@testing-library/jest-dom/vitest`, and runs Testing Library `cleanup` after
every test. Local setup files are merged with the shared setup.

The React factory resolves package exports using Node 24's `node` and `module-sync` conditions and keeps `react-router` external. Installed test helpers, the application navigation guard, and plugin consumers then share the native Router and application contexts. Inlining the application runtime separately would create duplicate service tokens and application contexts for installed plugins. The Node/server preset is unchanged.

Both factories set `testTimeout` and `hookTimeout` to 30 seconds, well above
Vitest's 5-second default. CI runs every package's suite in parallel on one
shared runner, so a test that finishes in well under a second locally can take
several seconds there, and the default turns ordinary growth into a timeout
failure. A package that needs a different value sets its own `testTimeout`,
which takes precedence over the shared one.

After `vitest run`, both factories print the package's ten slowest test files by the time their tests and hooks took, marking those of 30 seconds or more, and when `GITHUB_STEP_SUMMARY` is set they append the files of 30 seconds or more to that job summary as a table under the package name; a package without such a file appends nothing. The report is added only when the run uses Vitest's default reporters (`default`, `agent`, `github-actions`) and not in watch mode, so `--reporter=json` or a configuration choosing its own reporters gets exactly those. It never fails a run or changes its exit code. A configuration whose `projects` each come from a factory gets one report for the whole run.

Aliases, include patterns, coverage provider and output, thresholds, and other
package-specific behavior stay in the local configuration. The shared presets
do not impose coverage thresholds.
