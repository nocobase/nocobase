import { appResources } from './fixtures/i18n.js';
import { render, screen, fireEvent, within } from '@testing-library/react';
import {
  createTestI18nRuntime,
  TestI18nProvider,
} from '@nocobase/i18n/testing';
import { agentsUi } from '../../../client/ui-registry.js';
import { MemoryRouter, useLocation } from 'react-router';
import { expect, it, vi } from 'vitest';
import { ConversationHeader } from '../../../client/panel/conversation-header.js';
import {
  ConversationAssociations,
  ConversationAssociationSummary,
  ConversationAssociationsProvider,
} from '../../../client/panel/conversation-associations.js';
import enUS from '../../../client/locales/en-US.js';

const state = vi.hoisted(() => ({
  remove: vi.fn(),
  links: [
    {
      id: 'l',
      kind: 'work',
      title: { 'zh-CN': '设备', 'en-US': 'Devices' },
      targetId: 'w',
      view: {
        key: 'W-1',
        title: 'Generic work',
        status: 'Ready',
        url: '/work/w',
      },
    },
  ],
}));
vi.mock('../../../client/panel/conversation-links.js', () => ({
  useConversationLinks: () => ({ data: state.links }),
  useRemoveConversationLink: () => ({
    mutate: state.remove,
    isPending: false,
    isError: false,
  }),
}));
vi.mock('../../../client/chat.js', async () => ({
  ...(await import('../../../client/chat/associations.js')),
  useAssociationKinds: (await import('../../../client/ui-registry.js'))
    .useAssociationKinds,
}));
vi.mock('@nocobase/app-client', () => ({ resolveAppUrl: (x: string) => x }));
const runtime = await createTestI18nRuntime({
  application: { namespace: '@nocobase/test-app', resources: appResources },
  namespaces: { '@nocobase/app-plugin-agents': enUS },
});
function wrapper({ children }: { children: React.ReactNode }) {
  return (
    <TestI18nProvider runtime={runtime}>
      <MemoryRouter>{children}</MemoryRouter>
    </TestI18nProvider>
  );
}

it.each(['panel', 'page'] as const)(
  'orders existing and empty %s headers independently of associations',
  (kind) => {
    const onNew = vi.fn(),
      close = vi.fn(),
      toggle = vi.fn(),
      back = vi.fn();
    const props = {
      title: 'Saved conversation',
      onBack: back,
      onNew,
      onToggleDetails: toggle,
      onClose: kind === 'panel' ? close : undefined,
      onExpand: kind === 'panel' ? vi.fn() : undefined,
      menuItems: <span>Archive</span>,
    };
    const view = render(<ConversationHeader {...props} />, { wrapper });
    expect(
      within(screen.getByTestId('conversation-header'))
        .getAllByRole('button')
        .map((x) => x.getAttribute('aria-label'))
        .filter(Boolean),
    ).toEqual(
      kind === 'panel'
        ? [
            'Back to list',
            'New conversation',
            'Show details',
            'Full width',
            'More',
            'Close',
          ]
        : ['Back to list', 'New conversation', 'Show details', 'More'],
    );
    const newButton = screen.getByRole('button', { name: 'New conversation' });
    expect(newButton).toHaveAttribute('title', 'New conversation');
    expect(newButton.querySelector('svg')).toHaveClass('lucide-plus');
    fireEvent.click(newButton);
    expect(onNew).toHaveBeenCalledOnce();
    fireEvent.click(screen.getByRole('button', { name: 'Show details' }));
    expect(toggle).toHaveBeenCalledOnce();
    view.rerender(
      <ConversationHeader
        title='New conversation'
        onBack={back}
        onExpand={props.onExpand}
        onClose={props.onClose}
      />,
    );
    expect(
      within(screen.getByTestId('conversation-header'))
        .getAllByRole('button')
        .map((x) => x.getAttribute('aria-label'))
        .filter(Boolean),
    ).toEqual(
      kind === 'panel'
        ? ['Back to list', 'Full width', 'Close']
        : ['Back to list'],
    );
    expect(
      screen.queryByRole('button', { name: 'New conversation' }),
    ).toBeNull();
    if (kind === 'panel') {
      fireEvent.click(screen.getByRole('button', { name: 'Close' }));
      expect(close).toHaveBeenCalledOnce();
    }
  },
);
it('renders generic links without application registrations and unlinks through their existing contract', () => {
  render(<ConversationAssociations conversationId='c' />, { wrapper });
  expect(screen.getByRole('heading')).toHaveTextContent('Devices');
  // The title has the first line to itself; the key and the status share the second.
  expect(
    screen.getByRole('link', { name: 'W-1 Generic work' }),
  ).toHaveTextContent('Generic workW-1Ready');
  expect(screen.getByText('Ready')).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: enUS.chat.unlink }));
  expect(state.remove).toHaveBeenCalledWith(state.links[0]);
});
it('uses per-kind slots without placing business data in the generic panel', () => {
  render(
    <ConversationAssociationsProvider
      slots={{
        work: {
          label: 'Related work',
          render: ({ links }) => <div>Adapter {links[0]!.targetId}</div>,
        },
      }}
    >
      <ConversationAssociations conversationId='c' />
    </ConversationAssociationsProvider>,
    { wrapper },
  );
  expect(screen.getByText('Adapter w')).toBeVisible();
  expect(screen.queryByRole('link')).toBeNull();
});
it('summarizes generic links by their status words and opens the details', () => {
  const open = vi.fn();
  render(
    <ConversationAssociationSummary conversationId='c' onOpenDetails={open} />,
    { wrapper },
  );
  const summary = screen.getByTestId('conversation-association-summary');
  expect(summary).toHaveTextContent(`${enUS.chat.relatedWork} 1`);
  expect(within(summary).getByText('Ready 1')).toBeVisible();
  fireEvent.click(summary);
  expect(open).toHaveBeenCalledOnce();
});
it('keeps the default rows under a slot label without a renderer', () => {
  render(
    <ConversationAssociationsProvider slots={{ work: { label: 'Documents' } }}>
      <ConversationAssociations conversationId='c' />
    </ConversationAssociationsProvider>,
    { wrapper },
  );
  expect(screen.getByRole('heading', { name: /Documents/ })).toBeVisible();
  // The title has the first line to itself; the key and the status share the second.
  expect(
    screen.getByRole('link', { name: 'W-1 Generic work' }),
  ).toHaveTextContent('Generic workW-1Ready');
});

it('merges local labels with the registered icon and lets the local handler take over', () => {
  const onOpen = vi.fn();
  const global = vi.fn();
  const unregister = agentsUi.associations.registerKind('work', {
    label: () => 'Assets',
    icon: <span>Icon</span>,
    onOpen: global,
  });
  try {
    const view = render(<ConversationAssociations conversationId='c' />, {
      wrapper,
    });
    expect(screen.getByRole('heading')).toHaveTextContent('IconAssets');
    view.rerender(
      <ConversationAssociationsProvider
        slots={{ work: { label: { key: 'Local', ns: '' }, onOpen } }}
      >
        <ConversationAssociations conversationId='c' />
      </ConversationAssociationsProvider>,
    );
    expect(screen.getByRole('heading')).toHaveTextContent('IconLocal');
    fireEvent.click(screen.getByRole('link'));
    expect(onOpen).toHaveBeenCalledWith(state.links[0]);
    expect(global).not.toHaveBeenCalled();
  } finally {
    unregister();
  }
});

it('routes unclaimed links in the app and preserves modified and external clicks', () => {
  function Location() {
    return <output>{useLocation().pathname}</output>;
  }
  const open = vi.fn(() => false);
  const content = (
    <>
      <ConversationAssociations conversationId='c' onOpen={open} />
      <Location />
    </>
  );
  const view = render(content, { wrapper });
  const anchor = screen.getByRole('link');
  for (const key of ['ctrlKey', 'metaKey', 'altKey', 'shiftKey']) {
    expect(fireEvent.click(anchor, { [key]: true })).toBe(true);
  }
  expect(open).not.toHaveBeenCalled();
  expect(fireEvent.click(anchor)).toBe(false);
  expect(screen.getByRole('status')).toHaveTextContent('/work/w');
  view.unmount();
  const old = state.links[0]!.view.url;
  try {
    state.links[0]!.view.url = '//example.org/path';
    render(content, { wrapper });
    expect(screen.getByRole('link')).toHaveAttribute(
      'href',
      '//example.org/path',
    );
    expect(fireEvent.click(screen.getByRole('link'))).toBe(true);
    expect(open).toHaveBeenCalledOnce();
  } finally {
    state.links[0]!.view.url = old;
  }
});
