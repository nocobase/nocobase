import { screen } from '@testing-library/react';
import { expect, it } from 'vitest';

import EditionPage from '../../client/pages/settings/edition/index.js';
import { createAuthenticatedClientRenderer } from '../helpers/authenticated-client.js';

const render = createAuthenticatedClientRenderer();

it('shows the edition in use, what the commercial editions add, and where each link leads', async () => {
  await render(<EditionPage />);
  expect(
    screen.getByRole('heading', { level: 1, name: 'Edition and support' }),
  ).toBeVisible();
  for (const name of ['Community Edition', 'Professional', 'Enterprise'])
    expect(screen.getByRole('heading', { name })).toBeVisible();
  expect(
    Object.fromEntries(
      screen
        .getAllByRole('link')
        .map((link) => [link.textContent, link.getAttribute('href')]),
    ),
  ).toEqual({
    'Upgrade in Customer Portal': 'https://customer.nocobase.com/register',
    'Compare editions and prices': 'https://www.nocobase.com/pricing/',
    'Contact us': 'https://www.nocobase.com/contact/',
    'Community forum': 'https://forum.nocobase.com',
  });
  for (const link of screen.getAllByRole('link')) {
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  }
});
