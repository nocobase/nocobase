import { NavigationGuardProvider } from '@nocobase/app-client';
import {
  createTestI18nRuntime,
  TestI18nProvider,
} from '@nocobase/i18n/testing';
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { useState, type ReactElement } from 'react';
import { MemoryRouter, useNavigate } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  ChatPanelScope,
  type ChatPanelValue,
  type ChatPanelView,
} from '../../../client/chat.js';
import enUS from '../../../client/locales/en-US.js';
import { ConversationPanelFrame } from '../../../client/panel/panel-frame.js';
import { appResources } from './fixtures/i18n.js';

const runtime = await createTestI18nRuntime({
  application: { namespace: '@nocobase/test-app', resources: appResources },
  namespaces: { '@nocobase/app-plugin-agents': enUS },
});

function stubPhoneViewport(): void {
  vi.stubGlobal('innerWidth', 390);
  vi.stubGlobal('navigator', { userActivation: { isActive: true } });
  vi.stubGlobal(
    'matchMedia',
    vi.fn((query: string) => ({
      matches: query === '(max-width: 767px)',
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  );
}

function makePanelValue(
  overrides: Pick<ChatPanelValue, 'open' | 'view' | 'closeChat' | 'setView'>,
): ChatPanelValue {
  const noop = (): void => {};
  return {
    open: overrides.open,
    mode: 'docked',
    view: overrides.view,
    conversationId: null,
    newAgentId: null,
    available: true,
    openChat: noop,
    openScopedChat: async () => undefined,
    closeChat: overrides.closeChat,
    toggleChat: noop,
    setMode: noop,
    setView: overrides.setView,
    selectConversation: noop,
    pinned: [],
    clearPinned: noop,
    draft: null,
    composerRevision: 0,
    source: 'panel',
    resetSource: noop,
    registerComposer: () => noop,
    focusComposer: noop,
    openPage: null,
    conversationPath: null,
  };
}

function Harness({
  initialOpen = false,
  initialView = 'chat',
}: {
  readonly initialOpen?: boolean;
  readonly initialView?: ChatPanelView;
}): ReactElement {
  const [open, setOpen] = useState(initialOpen);
  const [view, setView] = useState<ChatPanelView>(initialView);
  const navigate = useNavigate();
  const value = makePanelValue({
    open,
    view,
    closeChat: () => setOpen(false),
    setView,
  });
  return (
    <ChatPanelScope value={value}>
      <output data-testid='panel-state'>
        {open ? 'open' : 'closed'}:{view}
      </output>
      <button type='button' onClick={() => setOpen(true)}>
        Open panel
      </button>
      <button type='button' onClick={() => void navigate(-1)}>
        Back
      </button>
      <ConversationPanelFrame title='Agent chat'>
        <div>Conversation content</div>
      </ConversationPanelFrame>
    </ChatPanelScope>
  );
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('ConversationPanelFrame on mobile', () => {
  it('renders as a full-screen right-side swipeable drawer on phones', async () => {
    stubPhoneViewport();
    render(
      <TestI18nProvider runtime={runtime}>
        <MemoryRouter initialEntries={['/']}>
          <NavigationGuardProvider>
            <Harness initialOpen />
          </NavigationGuardProvider>
        </MemoryRouter>
      </TestI18nProvider>,
    );

    const panel = await screen.findByTestId('chat-panel');
    expect(panel).toHaveAttribute('data-mode', 'mobile');
    expect(panel).toHaveAttribute('data-slot', 'drawer-content');
    expect(panel).toHaveAttribute('data-side', 'right');
    expect(panel).toHaveAttribute('data-swipe-direction', 'right');
  });

  it('keeps the two-layer Back gesture (conversation -> history -> closed) without duplicating drawer history', async () => {
    stubPhoneViewport();
    render(
      <TestI18nProvider runtime={runtime}>
        <MemoryRouter initialEntries={['/list', '/detail']}>
          <NavigationGuardProvider>
            <Harness />
          </NavigationGuardProvider>
        </MemoryRouter>
      </TestI18nProvider>,
    );

    fireEvent.click(screen.getByText('Open panel'));
    await screen.findByTestId('chat-panel');
    expect(screen.getByTestId('panel-state')).toHaveTextContent('open:chat');

    // Wait a tick for both overlay back layers to push before traversing back.
    await new Promise((resolve) => setTimeout(resolve, 20));

    fireEvent.click(screen.getByText('Back'));
    await waitFor(() =>
      expect(screen.getByTestId('panel-state')).toHaveTextContent(
        'open:history',
      ),
    );

    fireEvent.click(screen.getByText('Back'));
    await waitFor(() =>
      expect(screen.getByTestId('panel-state')).toHaveTextContent(
        'closed:history',
      ),
    );
  });
});
