import { renderWithApp } from '@nocobase/app-testing/client';
import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import EditionPage from '../../client/pages/edition-page.js';
import plugin from '../../client/plugin.js';
import { FOUNDATION_PACKAGE } from '../../shared/access.js';

describe('EditionPage', () => {
  it('shows the edition in use, what the commercial editions add, and where each link leads', async () => {
    await renderWithApp(<EditionPage />, {
      plugins: [plugin({ edition: 'ce' })],
      namespace: FOUNDATION_PACKAGE,
      publicConfig: {
        app: {
          edition: 'ce',
          version: '0.1.0',
          templateVersion: '3.0.0-beta.15',
        },
      },
    });
    expect(
      screen.getByRole('heading', { level: 1, name: 'Edition and support' }),
    ).toBeVisible();
    expect(screen.getByText('v3.0.0-beta.15')).toBeVisible();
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
    // An outline button keeps its visible border instead of the transparent one every button starts from.
    for (const name of ['Compare editions and prices', 'Contact us']) {
      const link = screen.getByRole('link', { name });
      expect(link).toHaveClass('border-border');
      expect(link).not.toHaveClass('border-transparent');
    }
  });

  it('carries the partner code only on the Customer Portal link and localizes website links', async () => {
    await renderWithApp(<EditionPage />, {
      plugins: [plugin({ edition: 'ce' })],
      namespace: FOUNDATION_PACKAGE,
      locale: 'zh-CN',
      publicConfig: {
        app: { edition: 'ce', version: '3.0.0' },
        foundation: { partner: { code: 'nb12ab34' } },
      },
    });
    expect(screen.getByText('v3.0.0')).toBeVisible();
    expect(
      Object.fromEntries(
        screen
          .getAllByRole('link')
          .map((link) => [link.textContent, link.getAttribute('href')]),
      ),
    ).toEqual({
      '前往 Customer Portal 升级':
        'https://customer.nocobase.com/register?ref=NB12AB34&redirect=%2Forganization%2Fnew%3Fref%3DNB12AB34',
      查看版本与价格: 'https://www.nocobase.com/zh-CN/pricing/',
      联系我们: 'https://www.nocobase.com/zh-CN/contact/',
      社区论坛: 'https://forum.nocobase.com',
    });
  });
});
