import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useNavigate } from 'react-router';
import { useEffect } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import enUS from '../../locales/en-US.js';
import zhCN from '../../locales/zh-CN.js';

const i18n = vi.hoisted(() => ({ resource: {} as unknown }));
const settings = vi.hoisted(() => ({
  current: {} as Record<string, unknown>,
}));
const breadcrumb = vi.hoisted(() => ({
  levels: undefined as unknown,
}));

/** The plugin's resources with interpolation, as its `t` resolves them; English unless a test switches them. */
function translate(key: string, values: Record<string, unknown> = {}): string {
  const text = key
    .split('.')
    .reduce<unknown>(
      (node, part) => (node as Record<string, unknown> | undefined)?.[part],
      i18n.resource,
    );
  if (typeof text !== 'string') return String(values.defaultValue ?? key);
  return text.replace(/\{\{(\w+)\}\}/gu, (_match, name: string) =>
    String(values[name]),
  );
}

vi.mock('@nocobase/i18n/client', () => ({
  useTranslation: () => ({ t: translate }),
}));
vi.mock('@nocobase/app-client', () => ({
  copyText: () => Promise.resolve(true),
  useClientApplication: () => ({ config: { get: () => 'Acme CRM' } }),
  useToaster: () => ({ show: () => 'toast' }),
  usePageBreadcrumb: (levels: unknown) => {
    breadcrumb.levels = levels;
  },
}));
vi.mock('../../settings/data.js', () => ({
  useAuthenticationSettings: () => settings.current,
}));

const { SsoGuideContent } =
  await import('../../pages/sso-guide-page-content.js');
const { default: SsoGuidePage } = await import('../../pages/sso-guide-page.js');

const router = vi.hoisted(() => ({
  navigate: (_to: string): unknown => undefined,
}));
function Navigator(): null {
  const navigate = useNavigate();
  useEffect(() => {
    router.navigate = (to) => navigate(to);
  }, [navigate]);
  return null;
}

function renderGuide(type: 'sso' | 'social' = 'social'): void {
  render(
    <MemoryRouter
      initialEntries={[`/settings/authentication/sso?type=${type}`]}
    >
      <Navigator />
      <Routes>
        <Route
          path='/settings/authentication/sso'
          element={<SsoGuideContent t={translate as never} />}
        />
      </Routes>
    </MemoryRouter>,
  );
}

const read = {
  isPending: false,
  refetch: () => undefined,
  data: {
    app: {
      publicOrigin: { value: 'https://crm.example.com' },
      authBaseUrl: 'https://crm.example.com/api/auth',
      authBasePath: '/api/auth',
    },
  },
};

beforeEach(() => {
  i18n.resource = enUS;
});

it('leads from the guide’s former address to the Authentication page', () => {
  render(
    <MemoryRouter initialEntries={['/settings/authentication/sso?type=social']}>
      <Routes>
        <Route path='/settings/authentication' element={<p>Settings</p>} />
        <Route path='/settings/authentication/sso' element={<SsoGuidePage />} />
      </Routes>
    </MemoryRouter>,
  );
  expect(screen.getByText('Settings')).toBeInTheDocument();
});

describe('the single sign-on guide in Chinese', () => {
  it('names the Chinese-market presets in Chinese', () => {
    i18n.resource = zhCN;
    settings.current = read;
    renderGuide('sso');
    for (const name of ['飞书', '钉钉', '企业微信']) {
      expect(screen.getByRole('radio', { name })).toBeInTheDocument();
    }
  });
});

describe('the prompt of the single sign-on guide', () => {
  it.each([
    ['Feishu', 'feishu-oauth'],
    ['DingTalk', 'dingtalk-oauth'],
    ['WeCom', 'wecom-oauth'],
    ['Okta', 'oidc'],
    ['Microsoft Entra ID', 'oidc'],
    ['OIDC', 'oidc'],
  ])('configures %s with type %s', (name, type) => {
    settings.current = read;
    renderGuide('sso');
    fireEvent.click(screen.getByRole('radio', { name }));
    const prompt = (screen.getByTestId('agent-prompt') as HTMLTextAreaElement)
      .value;
    expect(prompt).toContain(`{\n      type: '${type}',`);
    expect(prompt.includes('authenticatorTypesToken')).toBe(type !== 'oidc');
  });
});

describe.each([
  ['sso', 'Feishu', 'Okta', 'okta'],
  ['social', 'GitHub', 'Google', 'google'],
] as const)('choosing a provider in the %s guide', (type, first, other, id) => {
  it('offers one choice at a time, and the guide follows it', () => {
    settings.current = read;
    renderGuide(type);
    const group = screen.getAllByRole('radiogroup')[0]!;
    expect(within(group).getByRole('radio', { name: first })).toBeChecked();
    fireEvent.click(within(group).getByRole('radio', { name: other }));
    expect(
      within(group)
        .getAllByRole('radio', { checked: true })
        .map((radio) => radio.closest('label')?.textContent),
    ).toEqual([other]);
    expect(screen.getByLabelText('Identifier')).toHaveValue(id);
    expect(screen.getByTestId('sso-callback')).toHaveTextContent(
      `https://crm.example.com/api/auth/callback/${id}`,
    );
  });
});

describe('the social sign-in guide', () => {
  it('keeps a built-in provider’s id, which is also its callback URL', () => {
    settings.current = read;
    renderGuide();
    const id = screen.getByLabelText('Identifier');
    expect(id).toHaveValue('github');
    expect(id).toHaveAttribute('readonly');
    fireEvent.change(id, { target: { value: 'github-work' } });
    expect(id).toHaveValue('github');
    const prompt = screen.getByTestId('agent-prompt');
    expect((prompt as HTMLTextAreaElement).value).toContain(
      "github: {\n      type: 'social',\n      provider: 'github',",
    );
    expect((prompt as HTMLTextAreaElement).value).not.toContain('github-work');
    expect(screen.getByTestId('sso-callback')).toHaveTextContent(
      'https://crm.example.com/api/auth/callback/github',
    );
  });

  it('shows the callback address in the theme’s colors, so it stays readable in dark mode', () => {
    settings.current = read;
    renderGuide();
    const box = screen.getByTestId('sso-callback').parentElement!;
    expect(box).toHaveClass('bg-muted', 'text-foreground');
    expect(box.className).not.toMatch(/zinc|gray|slate|neutral/u);
  });

  it('lets Other take any id, with type: oidc', () => {
    settings.current = read;
    renderGuide();
    fireEvent.click(screen.getByRole('radio', { name: 'Other' }));
    const id = screen.getByLabelText('Identifier');
    expect(id).not.toHaveAttribute('readonly');
    fireEvent.change(id, { target: { value: 'acme-id' } });
    const prompt = (screen.getByTestId('agent-prompt') as HTMLTextAreaElement)
      .value;
    expect(prompt).toContain("'acme-id': {\n      type: 'oidc',");
    expect(prompt).not.toContain("type: 'social'");
    expect(screen.getByTestId('sso-callback')).toHaveTextContent(
      'https://crm.example.com/api/auth/callback/acme-id',
    );
  });

  it('connects a provider type: social takes with it, though Other names it', () => {
    settings.current = read;
    renderGuide();
    fireEvent.click(screen.getByRole('radio', { name: 'Other' }));
    fireEvent.change(screen.getByLabelText('Identifier'), {
      target: { value: 'GitLab' },
    });
    expect(screen.getByLabelText('Identifier')).toHaveValue('gitlab');
    expect(
      (screen.getByTestId('agent-prompt') as HTMLTextAreaElement).value,
    ).toContain("type: 'social',\n      provider: 'gitlab',");
  });

  it('builds no prompt when the settings cannot be read', () => {
    settings.current = {
      isPending: false,
      isFetching: false,
      refetch: () => undefined,
    };
    renderGuide();
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Could not load the authentication settings.',
    );
    expect(screen.queryByTestId('agent-prompt')).toBeNull();
  });

  it('waits on Retry while the settings are read again', () => {
    settings.current = {
      isPending: false,
      isFetching: true,
      refetch: () => undefined,
    };
    renderGuide();
    expect(screen.getByRole('button', { name: /Retry/u })).toBeDisabled();
  });

  it('names social sign-in in its title and breadcrumb, under Authentication', () => {
    settings.current = read;
    renderGuide();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      'Turn on social sign-in',
    );
    expect(breadcrumb.levels).toEqual([
      { label: 'Authentication', to: '/settings/authentication' },
      { label: 'Turn on social sign-in' },
    ]);
  });
});

describe('switching between single sign-on and social sign-in in the address', () => {
  it('starts the guide over, with nothing locked', () => {
    settings.current = read;
    renderGuide('sso');
    fireEvent.change(screen.getByLabelText('Identifier'), {
      target: { value: 'acme' },
    });
    act(() => {
      void router.navigate('/settings/authentication/sso?type=social');
    });
    expect(screen.getByLabelText('Identifier')).toHaveValue('github');
    expect(breadcrumb.levels).toEqual([
      { label: 'Authentication', to: '/settings/authentication' },
      { label: 'Turn on social sign-in' },
    ]);
    act(() => {
      void router.navigate('/settings/authentication/sso?type=sso');
    });
    const id = screen.getByLabelText('Identifier');
    expect(id).toHaveValue('feishu');
    expect(id).not.toHaveAttribute('readonly');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      'Turn on single sign-on (OIDC)',
    );
  });
});

describe('the Other identifier', () => {
  it('stays empty while it is cleared, and the callback and configuration fall back to custom', () => {
    settings.current = read;
    renderGuide();
    fireEvent.click(screen.getByRole('radio', { name: 'Other' }));
    const id = screen.getByLabelText('Identifier');
    fireEvent.change(id, { target: { value: '' } });
    expect(id).toHaveValue('');
    expect(screen.getByTestId('sso-callback')).toHaveTextContent(
      'https://crm.example.com/api/auth/callback/custom',
    );
    expect(
      (screen.getByTestId('agent-prompt') as HTMLTextAreaElement).value,
    ).toContain("custom: {\n      type: 'oidc',");
    fireEvent.change(id, { target: { value: 'a' } });
    expect(id).toHaveValue('a');
  });
});
