import type { ClientApplication } from '@nocobase/app-client';
import { defineClientPlugin } from '@nocobase/app-client/plugins';
import authentication from '@nocobase/app-plugin-authentication/client';
import users, { userScopeTypesToken } from '@nocobase/app-plugin-users/client';
import { ServiceProvider } from '@nocobase/service-provider';
import {
  answerApi,
  renderWithApp,
  type ApiCall,
} from '@nocobase/app-testing/client';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, it, vi } from 'vitest';

import {
  departmentScopeType,
  leaderScopeType,
} from '../../client/lib/user-scope-types.js';
import locales from '../../client/locales/index.js';
import UserScopesExamplePage from '../../client/pages/user-scopes/index.js';
import packageMetadata from '../../package.json' with { type: 'json' };
import { EXAMPLE_EMAIL_DOMAIN } from '../../shared/user-scopes.js';

const iris = {
  id: 'u-iris',
  name: 'Iris Park',
  email: `iris@${EXAMPLE_EMAIL_DOMAIN}`,
};
const jack = {
  id: 'u-jack',
  name: 'Jack Lee',
  email: `jack@${EXAMPLE_EMAIL_DOMAIN}`,
};

/** The API with the sample people `people` holds, and a preview that records whom it is asked for. */
function api(people: readonly (typeof jack)[], sent: unknown[]) {
  return vi.fn((call: ApiCall) => {
    if (call.path === 'users/scopes/candidates')
      return {
        data: people,
        meta: { page: 1, pageSize: 20, total: people.length },
      };
    if (call.path === 'users/options') return { data: { roleScopes: [] } };
    // The language the page renders in, which the Users plugin saves as the person's preference.
    if (call.path === 'i18n/locale') return { data: {} };
    if (call.path === 'users/scopes/resolve') {
      sent.push((call.json as { subjectId?: string }).subjectId ?? 'me');
      return { data: { userIds: [iris.id], total: 1, users: [iris] } };
    }
    throw new Error(`Unexpected ${call.method} ${call.path}`);
  });
}

/** The example's own condition types, as the application's client service provider adds them in `boot()`. */
class ExampleTypesProvider extends ServiceProvider<ClientApplication> {
  public readonly name = 'user-scope-example-types';
  public override boot(): Promise<void> {
    const types = this.app.container.resolve(userScopeTypesToken);
    types.add(departmentScopeType);
    types.add(leaderScopeType);
    return Promise.resolve();
  }
}
const exampleTypes = defineClientPlugin({
  packageName: 'user-scope-example-types',
  serviceProviders: [ExampleTypesProvider],
});

afterEach(() => vi.unstubAllGlobals());

async function renderPage(people: readonly (typeof jack)[], sent: unknown[]) {
  const answer = answerApi(api(people, sent));
  // The authentication plugin's own session requests use the global fetch; answer them in process too.
  vi.stubGlobal('fetch', (input: RequestInfo | URL, init?: RequestInit) =>
    answer(new Request(input, init)),
  );
  await renderWithApp(<UserScopesExamplePage />, {
    namespace: packageMetadata.name,
    // The application's own strings, which the example's condition types read from the application namespace.
    namespaces: { [packageMetadata.name]: locales, '@nocobase/i18n': locales },
    plugins: [authentication(), users(), exampleTypes()],
    fetch: answer,
  });
}

it('previews for Jack once his account is found', async () => {
  const user = userEvent.setup();
  const sent: unknown[] = [];
  await renderPage([iris, jack], sent);
  // The button is enabled once Jack's account is known; query it again, as the page renders anew as it loads.
  await vi.waitFor(() =>
    expect(screen.getByRole('button', { name: 'Preview users' })).toBeEnabled(),
  );
  await user.click(screen.getByRole('button', { name: 'Preview users' }));
  expect(await screen.findByText('1 user')).toBeInTheDocument();
  expect(sent).toEqual([jack.id]);
});

it('keeps Preview off, saying why, while Jack has no account, rather than previewing for the signed-in user', async () => {
  const sent: unknown[] = [];
  await renderPage([iris], sent);
  expect(
    await screen.findByText(
      'Jack Lee has no account in this application, so Preview cannot resolve for them. Choose someone else or Me.',
    ),
  ).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Preview users' })).toBeDisabled();
  expect(sent).toEqual([]);
});
