import {
  TestI18nProvider,
  createTestI18nRuntime,
} from '@nocobase/i18n/testing';
import { render, screen, within } from '@testing-library/react';
import type { ReactElement } from 'react';
import { expect, it, vi } from 'vitest';

import {
  APP_CLIENT_NAMESPACE,
  ListEmpty,
  ListError,
  ListNoResults,
  appClientLocales,
} from '../src/index.js';

async function show(ui: ReactElement, locale: string) {
  const runtime = await createTestI18nRuntime({
    locale,
    namespaces: { [APP_CLIENT_NAMESPACE]: appClientLocales },
  });
  return render(<TestI18nProvider runtime={runtime}>{ui}</TestI18nProvider>);
}

it.each([
  ['en-US', 'No data yet', 'No matching results', 'Clear filters', 'Retry'],
  ['zh-CN', '暂无数据', '未找到匹配项', '清除筛选', '重试'],
])(
  'gives each state its own %s text and only its own recovery action',
  async (locale, empty, noResults, clear, retry) => {
    const onClear = vi.fn();
    const onRetry = vi.fn();
    await show(
      <>
        <ListEmpty />
        <ListNoResults onClear={onClear} />
        <ListError onRetry={onRetry} />
      </>,
      locale,
    );
    const [emptyMessage, noResultsMessage] = screen.getAllByRole('status');
    expect(emptyMessage).toHaveTextContent(empty);
    expect(noResultsMessage).toHaveTextContent(noResults);
    expect(screen.getAllByRole('alert')).toHaveLength(1);
    expect(
      screen.getAllByRole('button').map((button) => button.textContent),
    ).toEqual([clear, retry]);
    screen.getByRole('button', { name: clear }).click();
    expect(onClear).toHaveBeenCalledOnce();
    screen.getByRole('button', { name: retry }).click();
    expect(onRetry).toHaveBeenCalledOnce();
  },
);

it('takes the page wording and density, and can leave out the icon and action', async () => {
  const { container } = await show(
    <ListError
      density='inline'
      icon={null}
      title='Unable to load members'
      description='You may not read this list.'
    />,
    'en-US',
  );
  const alert = screen.getByRole('alert');
  expect(within(alert).getByText('Unable to load members')).toBeVisible();
  expect(within(alert).getByText('You may not read this list.')).toBeVisible();
  expect(screen.queryByRole('button')).not.toBeInTheDocument();
  expect(container.querySelector('svg')).toBeNull();
  expect(
    container.querySelector('[data-slot="list-placeholder"]'),
  ).toHaveAttribute('data-density', 'inline');
});

it('disables Retry at once and names the wait while it runs', async () => {
  await show(<ListError onRetry={vi.fn()} retrying />, 'en-US');
  expect(screen.getByRole('button', { name: 'Retry' })).toBeDisabled();
  expect(
    await screen.findByRole('button', { name: 'Retrying…' }),
  ).toBeDisabled();
});
