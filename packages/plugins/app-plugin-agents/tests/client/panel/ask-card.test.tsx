import { fireEvent, render, screen } from '@testing-library/react';
import {
  createTestI18nRuntime,
  TestI18nProvider,
} from '@nocobase/i18n/testing';
import { expect, it, vi } from 'vitest';

import { AskCard } from '../../../client/panel/ask-card.js';
import enUS from '../../../client/locales/en-US.js';
import zhCN from '../../../client/locales/zh-CN.js';

it.each([
  [
    'en-US',
    'Approve',
    'Reject',
    'Approved, go ahead.',
    'Rejected, do not do it.',
  ],
  ['zh-CN', '批准', '拒绝', '批准，继续吧。', '拒绝，不要这样做。'],
] as const)(
  'answers the agent’s question with Approve or Reject (%s)',
  async (locale, approve, reject, approved, rejected) => {
    const runtime = await createTestI18nRuntime({
      namespaces: {
        '@nocobase/app-plugin-agents': {
          'en-US': () => Promise.resolve({ default: enUS }),
          'zh-CN': () => Promise.resolve({ default: zhCN }),
        },
      },
      locale,
    });
    const onAnswer = vi.fn();
    render(
      <TestI18nProvider runtime={runtime}>
        <AskCard
          question='Delete these 2 old migrations?'
          onAnswer={onAnswer}
        />
      </TestI18nProvider>,
    );
    expect(screen.getByText('Delete these 2 old migrations?')).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: approve }));
    fireEvent.click(screen.getByRole('button', { name: reject }));
    expect(onAnswer.mock.calls).toEqual([[approved], [rejected]]);
  },
);
