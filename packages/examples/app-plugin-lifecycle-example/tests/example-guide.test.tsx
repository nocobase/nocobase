import {
  createTestI18nRuntime,
  TestI18nProvider,
} from '@nocobase/i18n/testing';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ExampleGuide } from '../client/components/example-guide.js';
import locales from '../client/locales/index.js';

const namespace = '@nocobase/app-plugin-lifecycle-example';

function useViewport(phone: boolean): void {
  vi.stubGlobal(
    'matchMedia',
    (query: string): MediaQueryList =>
      ({
        matches: phone && query.includes('max-width'),
        media: query,
      }) as MediaQueryList,
  );
}

async function renderGuide(): Promise<HTMLElement> {
  const runtime = await createTestI18nRuntime({
    namespaces: { [namespace]: locales },
  });
  render(
    <TestI18nProvider runtime={runtime}>
      <ExampleGuide page='exports' />
    </TestI18nProvider>,
  );
  return screen.getByRole('button', { name: /About this example/ });
}

describe('example guide', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('opens by default on a wide screen', async () => {
    useViewport(false);
    const toggle = await renderGuide();
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
  });

  it('folds by default on a phone and remembers when the reader opens it', async () => {
    useViewport(true);
    const toggle = await renderGuide();
    expect(toggle.getAttribute('aria-expanded')).toBe('false');

    fireEvent.click(toggle);
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    cleanup();

    const again = await renderGuide();
    expect(again.getAttribute('aria-expanded')).toBe('true');
  });

  it('remembers a guide folded on a wide screen', async () => {
    useViewport(false);
    fireEvent.click(await renderGuide());
    cleanup();

    const again = await renderGuide();
    expect(again.getAttribute('aria-expanded')).toBe('false');
  });
});
