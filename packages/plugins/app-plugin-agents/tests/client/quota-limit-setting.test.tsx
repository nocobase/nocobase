import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { callsTo, clientMocks, resetApi, toasts } from './fake-client.js';
import { runner } from './fixtures.js';
import { renderPage } from './render.js';
vi.mock('@nocobase/app-client', () => clientMocks.appClient());
vi.mock('@nocobase/i18n/client', () => clientMocks.i18n());
const { QuotaLimitSetting } =
  await import('../../client/pages/runtimes/quota-limit-setting.js');
afterEach(cleanup);
beforeEach(() =>
  resetApi({
    'PATCH settings/agents/runners/r1': (request) =>
      runner('r1', request.json as object),
  }),
);
it('validates and saves a ceiling, preserving other tools, and can remove it', async () => {
  const data = runner('r1', { canManage: true, quotaLimits: { codex: 90 } });
  const view = renderPage(
    <QuotaLimitSetting
      runner={data}
      tool='claude'
      now={Date.now()}
      onClear={() => {}}
    />,
  );
  const input = screen.getByRole('spinbutton');
  fireEvent.change(input, { target: { value: '101' } });
  expect(screen.getByRole('alert')).toHaveClass('text-destructive');
  expect(screen.getByRole('button').hasAttribute('disabled')).toBe(true);
  fireEvent.change(input, { target: { value: '80' } });
  fireEvent.click(screen.getByRole('button'));
  await waitFor(() =>
    expect(callsTo('PATCH', 'settings/agents/runners/r1')).toHaveLength(1),
  );
  // Only this tool is sent: the server keeps the other tools' ceilings as it has them then.
  expect(callsTo('PATCH', 'settings/agents/runners/r1')[0]?.json).toEqual({
    quotaLimitsPatch: { claude: 80 },
  });
  await waitFor(() =>
    expect(toasts.at(-1)).toMatchObject({
      type: 'success',
      title: 'runtimes.quota.ceilingSaved(tool=tools.claude,value=80)',
    }),
  );
  view.unmount();
  renderPage(
    <QuotaLimitSetting
      runner={{ ...data, quotaLimits: { claude: 80 } }}
      tool='claude'
      now={Date.now()}
      onClear={() => {}}
    />,
  );
  fireEvent.change(screen.getByRole('spinbutton'), { target: { value: '' } });
  fireEvent.click(screen.getByRole('button'));
  await waitFor(() =>
    expect(callsTo('PATCH', 'settings/agents/runners/r1')).toHaveLength(2),
  );
  expect(callsTo('PATCH', 'settings/agents/runners/r1')[1]?.json).toEqual({
    quotaLimitsPatch: { claude: null },
  });
});
it('shows a reached ceiling and keeps settings read only without management permission', () => {
  renderPage(
    <QuotaLimitSetting
      runner={runner('r1', {
        canManage: false,
        quotaLimits: { claude: 80 },
        quotaUsage: [
          {
            tool: 'claude',
            window: 'five_hour',
            scope: 'tool',
            target: '',
            usedPercent: 81,
            resetsAt: null,
            observedAt: new Date().toISOString(),
          },
        ],
      })}
      tool='claude'
      now={Date.now()}
      onClear={() => {}}
    />,
  );
  expect(screen.getByRole('status').textContent).toContain(
    'runtimes.quota.ceilingReached',
  );
  expect(screen.getByRole('status').getAttribute('data-tone')).toBe('amber');
  // A tag is the standard badge, in its tone's colors.
  expect(screen.getByRole('status').getAttribute('data-slot')).toBe('badge');
  expect(screen.getByRole('status').getAttribute('title')).toBe(
    'runtimes.quota.ceilingPaused',
  );
  expect(screen.getByRole('spinbutton').hasAttribute('disabled')).toBe(true);
  expect(screen.queryByRole('button')).toBeNull();
});

it('shows an empty disabled input when a viewer has no configured ceiling', () => {
  renderPage(
    <QuotaLimitSetting
      runner={runner('r1', { canManage: false })}
      tool='claude'
      now={Date.now()}
      onClear={() => {}}
    />,
  );
  const input = screen.getByRole('spinbutton') as HTMLInputElement;
  expect(input.disabled).toBe(true);
  expect(input.value).toBe('');
  expect(input.hasAttribute('placeholder')).toBe(false);
  expect(screen.queryByRole('button')).toBeNull();
  expect(screen.queryByRole('status')).toBeNull();
});

it('clears the reached label after the saved ceiling is raised above usage', () => {
  const data = runner('r1', {
    canManage: true,
    quotaLimits: { claude: 70 },
    quotaUsage: [
      {
        tool: 'claude',
        window: 'seven_day',
        scope: 'tool',
        target: '',
        usedPercent: 76,
        resetsAt: null,
        observedAt: new Date().toISOString(),
      },
    ],
  });
  const view = renderPage(
    <QuotaLimitSetting
      runner={data}
      tool='claude'
      now={Date.now()}
      onClear={() => {}}
    />,
  );
  expect(screen.getByRole('status')).toBeTruthy();
  view.unmount();
  renderPage(
    <QuotaLimitSetting
      runner={{ ...data, quotaLimits: { claude: 80 } }}
      tool='claude'
      now={Date.now()}
      onClear={() => {}}
    />,
  );
  expect(screen.queryByRole('status')).toBeNull();
  expect((screen.getByRole('spinbutton') as HTMLInputElement).value).toBe('80');
});

it('places the missing quota message before the visible threshold without claiming quota is healthy', async () => {
  const { QuotaCell } = await import('../../client/pages/runtimes/quota.js');
  renderPage(
    <QuotaCell
      runner={runner('r1', { canManage: false })}
      tool='claude'
      now={Date.now()}
      onClear={() => {}}
    />,
  );
  const empty = screen.getByText('runtimes.quota.noUsage');
  const input = screen.getByRole('spinbutton');
  expect(
    empty.compareDocumentPosition(input) & Node.DOCUMENT_POSITION_FOLLOWING,
  ).toBeTruthy();
  expect(screen.queryByText('runtimes.quota.ok')).toBeNull();
  expect(screen.queryByText('runtimes.quota.ceilingHint')).toBeNull();
});
