import { expect } from 'vitest';
import {
  createAppTest,
  requestOverriddenApiRoutesAnonymously,
} from '@nocobase/app-testing/server';
import { createStandaloneServer } from '../../server/standalone.js';

// The plugin API routes this application took over with `nocobase plugin eject` (`server/overrides/`), started the way
// `pnpm start` starts them. Every override listed in `server/overrides/index.ts` is covered as soon as it is ejected.
const test = createAppTest({
  createServer: createStandaloneServer,
  config: {
    app: { publicOrigin: 'http://localhost' },
    auth: { secret: 'test-auth-secret-at-least-32-characters' },
  },
});

test('every overridden plugin route requires sign-in', async ({ testApp }) => {
  // An ejected route authenticates first, so an anonymous request is refused whatever else is wrong with it. A copy
  // that moved or dropped its `requireSignIn` is listed here with the status it answered instead.
  const answered = await requestOverriddenApiRoutesAnonymously(testApp);
  expect(answered.filter(({ status }) => status !== 401)).toEqual([]);
});
