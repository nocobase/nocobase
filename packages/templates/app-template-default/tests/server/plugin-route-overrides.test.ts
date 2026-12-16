import { expect } from 'vitest';
import {
  createAppTest,
  requestOverriddenApiRoutesAnonymously,
} from '@nocobase/app-testing/server';
import { createStandaloneServer } from '../../server/standalone.js';

// Every route under `server/overrides/`, started the way `pnpm start` starts it.
const test = createAppTest({
  createServer: createStandaloneServer,
  config: {
    app: { publicOrigin: 'http://localhost' },
    auth: { secret: 'test-auth-secret-at-least-32-characters' },
  },
});

// Overrides that answer without sign-in on purpose, such as a sign-up route: `'POST /auth/sign-up/email'`.
const publicRoutes: readonly string[] = [];

test('every overridden route requires sign-in', async ({ testApp }) => {
  // An override authenticates before anything else, so an anonymous request is refused whatever else is wrong with it.
  const answered = await requestOverriddenApiRoutesAnonymously(testApp);
  expect(
    answered.filter(
      ({ method, path, status }) =>
        status !== 401 && !publicRoutes.includes(`${method} ${path}`),
    ),
  ).toEqual([]);
});
