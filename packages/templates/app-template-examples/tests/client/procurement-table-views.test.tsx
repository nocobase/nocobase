import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, onTestFinished } from 'vitest';
import { Route, Routes } from 'react-router';
import tableViews from '@nocobase/app-plugin-table-views/client';
import ProcurementListPage from '../../client/pages/procurement/list.js';
import {
  createClientTestServer,
  renderAuthenticatedClient,
} from '../helpers/authenticated-client.js';
import { createTableViewsServer } from '../fixtures/table-views-server.js';

const page = (
  <Routes>
    <Route path='/procurement' element={<ProcurementListPage />} />
  </Routes>
);
const paths = () => {
  const seen: string[] = [];
  return {
    seen,
    afterResponse: (request: Request) => {
      seen.push(new URL(request.url).pathname);
    },
  };
};

it('shows the plain procurement list and asks for no table settings until the plugin is registered', async () => {
  const requests = paths();
  await renderAuthenticatedClient(page, {
    route: '/procurement',
    afterResponse: requests.afterResponse,
  });
  expect(
    await screen.findByRole('textbox', { name: 'Search requests' }),
  ).toBeVisible();
  await screen.findByText('No requests match your filters.');
  expect(
    screen.queryByRole('button', { name: 'Table settings' }),
  ).not.toBeInTheDocument();
  expect(requests.seen.some((path) => /\/procurement$/u.test(path))).toBe(true);
  expect(
    requests.seen.filter((path) => /tableView|procurementTable/u.test(path)),
  ).toEqual([]);
});

it('offers table settings on the procurement list once the plugin is registered', async () => {
  const server = await createClientTestServer(createTableViewsServer);
  onTestFinished(() => server.close());
  const requests = paths();
  await renderAuthenticatedClient(
    page,
    {
      route: '/procurement',
      plugins: [tableViews()],
      afterResponse: requests.afterResponse,
    },
    server,
  );
  const settings = await screen.findByRole('button', {
    name: 'Table settings',
  });
  await screen.findByText('No requests match your filters.');
  expect(
    screen.queryByRole('textbox', { name: 'Search requests' }),
  ).not.toBeInTheDocument();
  expect(requests.seen).toEqual(
    expect.arrayContaining([
      expect.stringMatching(/\/api\/tableViewSettings$/u),
      expect.stringMatching(/\/api\/procurementTable$/u),
    ]),
  );
  await userEvent.click(settings);
  await waitFor(() =>
    expect(
      screen.getByRole('dialog', { name: 'Table settings' }),
    ).toBeVisible(),
  );
});
