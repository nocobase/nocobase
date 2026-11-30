import { act, render, screen } from '@testing-library/react';
import {
  createTestI18nRuntime,
  TestI18nProvider,
} from '@nocobase/i18n/testing';
import { afterEach, expect, it, vi } from 'vitest';

import { RunningTime } from '../../../client/panel/live-steps.js';
import enUS from '../../../client/locales/en-US.js';
import zhCN from '../../../client/locales/zh-CN.js';

afterEach(() => vi.useRealTimers());

it.each([
  ['en-US', 'Running · 6 min, 12 sec', 'Running · 6 min, 13 sec'],
  ['zh-CN', '运行中 · 6分钟 12秒', '运行中 · 6分钟 13秒'],
] as const)(
  'counts how long the agent has worked, each second (%s)',
  async (locale, first, next) => {
    const runtime = await createTestI18nRuntime({
      namespaces: {
        '@nocobase/app-plugin-agents': {
          'en-US': () => Promise.resolve({ default: enUS }),
          'zh-CN': () => Promise.resolve({ default: zhCN }),
        },
      },
      locale,
    });
    vi.useFakeTimers({ now: Date.parse('2026-10-01T00:06:12Z') });
    render(
      <TestI18nProvider runtime={runtime}>
        <RunningTime since='2026-10-01T00:00:00Z' />
      </TestI18nProvider>,
    );
    const text = () =>
      screen.getByTestId('chat-run-elapsed').textContent?.replace(/\s+/gu, ' ');
    const normalize = (value: string) => value.replace(/,/gu, '');
    expect(normalize(text() ?? '')).toBe(normalize(first));
    await act(async () => {
      vi.advanceTimersByTime(1000);
    });
    expect(normalize(text() ?? '')).toBe(normalize(next));
  },
);

it('shows nothing without the time the turn began', () => {
  const { container } = render(<RunningTime since={undefined} />);
  expect(container).toBeEmptyDOMElement();
});
