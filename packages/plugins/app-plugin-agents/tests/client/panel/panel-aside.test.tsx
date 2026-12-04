import {
  createTestI18nRuntime,
  TestI18nProvider,
} from '@nocobase/i18n/testing';
import { act, render, screen } from '@testing-library/react';
import type { ComponentType, ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { ChatPanelValue } from '../../../client/chat/provider.js';
import enUS from '../../../client/locales/en-US.js';
import { agentsLayoutExtension } from '../../../client/shell/layout.js';
import {
  ChatPanelPreloadContext,
  type ChatPanelComponent,
} from '../../../client/shell/panel-preload.js';

const panel = { available: true, open: true, mode: 'docked' };
vi.mock('../../../client/chat/provider.js', async (original) => ({
  ...(await original<typeof import('../../../client/chat/provider.js')>()),
  useChatPanel: () => panel as unknown as ChatPanelValue,
}));

// The panel's code arrives when a test says so.
let arrive: (component: ChatPanelComponent) => void = () => {};
vi.mock('../../../client/shell/panel-preload.js', async (original) => ({
  ...(await original<
    typeof import('../../../client/shell/panel-preload.js')
  >()),
  loadedChatPanel: () => undefined,
  loadChatPanel: () =>
    new Promise<ChatPanelComponent>((resolve) => {
      arrive = resolve;
    }),
}));

const runtime = await createTestI18nRuntime({
  namespaces: { '@nocobase/app-plugin-agents': enUS },
});

const Aside = agentsLayoutExtension({
  chatPath: '/chat',
  panel: { width: 380, defaultOpen: false },
} as Parameters<typeof agentsLayoutExtension>[0]).aside as ComponentType;

function renderAside(preload = vi.fn()): ReturnType<typeof render> {
  return render(
    <TestI18nProvider runtime={runtime}>
      <ChatPanelPreloadContext.Provider value={preload}>
        <Aside />
      </ChatPanelPreloadContext.Provider>
    </TestI18nProvider>,
  );
}

function phone(matches: boolean): void {
  vi.stubGlobal(
    'matchMedia',
    (query: string) =>
      ({
        matches,
        media: query,
        addEventListener: () => {},
        removeEventListener: () => {},
      }) as unknown as MediaQueryList,
  );
}

function RealPanel({ width }: { readonly width?: number }): ReactElement {
  return <aside data-testid='chat-panel'>{width}</aside>;
}

beforeEach(() => {
  panel.open = true;
  panel.mode = 'docked';
  phone(false);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('the panel aside', () => {
  it('shows a placeholder of the panel’s size at once, then the panel when its code arrives', async () => {
    const preload = vi.fn();
    renderAside(preload);
    const placeholder = screen.getByTestId('chat-panel-placeholder');
    expect(placeholder).toHaveAttribute('aria-busy', 'true');
    expect(placeholder).toHaveStyle({ width: '380px' });
    expect(screen.getByRole('complementary', { name: 'Agent chat' })).toBe(
      placeholder,
    );
    // Opening starts the data together with the code.
    expect(preload).toHaveBeenCalled();

    await act(async () => arrive(RealPanel));
    expect(screen.getByTestId('chat-panel')).toHaveTextContent('380');
    expect(screen.queryByTestId('chat-panel-placeholder')).toBeNull();
  });

  it('covers the screen on a phone', () => {
    phone(true);
    renderAside();
    const placeholder = screen.getByRole('dialog', { name: 'Agent chat' });
    expect(placeholder).toHaveClass('fixed', 'inset-0');
    expect(placeholder.style.width).toBe('');
  });

  it('renders nothing before the panel first opens', () => {
    panel.open = false;
    const preload = vi.fn();
    const { container } = renderAside(preload);
    expect(container).toBeEmptyDOMElement();
    expect(preload).not.toHaveBeenCalled();
  });
});
