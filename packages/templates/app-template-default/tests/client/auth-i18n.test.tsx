import { I18nRuntime } from '@nocobase/i18n';
import { I18nProvider } from '@nocobase/i18n/client';
import { act, fireEvent, render, screen } from '@testing-library/react';
import type { ReactElement } from 'react';
import {
  ClientApplicationContext,
  createAppClientConfig,
  type ClientApplication,
} from '@nocobase/app-client';
import { MemoryRouter } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import locales from '../../client/locales/index.js';
import ForgotPasswordPage from '../../client/pages/auth/forgot-password.js';
import LoginPage from '../../client/pages/auth/login.js';
import RegisterPage from '../../client/pages/auth/register.js';
import ResetPasswordPage from '../../client/pages/auth/reset-password.js';
import { Loading } from '../../client/components/loading.js';

const resetState = vi.hoisted(() => ({
  success: false,
  available: true,
  pending: false,
  failed: false,
  retry: vi.fn(),
}));

vi.mock('@nocobase/app-plugin-authentication/client', () => ({
  useAuthenticatorSignInButtons: () => [],
  useAuthenticatorSignInMethods: (methods: readonly unknown[]) => methods,
  usePasswordSignInAvailable: () => true,
  useTwoFactorChallenge: () => null,
  useSignUpAvailable: () => true,
  usePasswordResetCapability: () => ({
    data: { passwordResetAvailable: resetState.available },
    isPending: resetState.pending,
    isError: resetState.failed,
    refetch: resetState.retry,
  }),
}));

vi.mock('@nocobase/app-plugin-authentication/client/actions', () => ({
  usePasswordLogin: () => ({ isPending: false, submit: vi.fn() }),
  usePasswordRegistration: () => ({ isPending: false, submit: vi.fn() }),
  usePasswordReset: () => ({
    isPending: false,
    isSuccess: resetState.success,
    submit: vi.fn(),
  }),
  usePasswordResetRequest: () => ({
    isPending: false,
    isSuccess: true,
    submit: vi.fn(),
  }),
}));
async function runtime() {
  const value = new I18nRuntime({
    applicationNamespace: 'app',
    defaultLocale: 'en-US',
    locales: ['en-US', 'zh-CN'],
  });
  value.registerApplicationNamespace('app', locales);
  await value.init('en-US');
  return value;
}
function renderPage(value: I18nRuntime, page: ReactElement) {
  return render(
    <I18nProvider runtime={value}>
      <MemoryRouter>{page}</MemoryRouter>
    </I18nProvider>,
  );
}
describe('authentication translations', () => {
  it('shows translated success and stops offering a second reset', async () => {
    resetState.success = true;
    try {
      const value = await runtime();
      renderPage(value, <ResetPasswordPage />);
      expect(screen.getByRole('status')).toHaveTextContent(
        'Your password has been reset.',
      );
      expect(screen.queryByLabelText('New password')).not.toBeInTheDocument();
      await act(() => value.changeLanguage('zh-CN'));
      expect(screen.getByRole('status')).toHaveTextContent(
        '密码已重置，请用新密码登录。',
      );
    } finally {
      resetState.success = false;
    }
  });
  it('hides the form when capability is disabled and allows retry after a failed lookup', async () => {
    resetState.available = false;
    try {
      const value = await runtime();
      const view = renderPage(value, <ResetPasswordPage />);
      expect(screen.queryByLabelText('New password')).not.toBeInTheDocument();
      resetState.failed = true;
      view.rerender(
        <I18nProvider runtime={value}>
          <MemoryRouter>
            <ResetPasswordPage />
          </MemoryRouter>
        </I18nProvider>,
      );
      fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
      expect(resetState.retry).toHaveBeenCalledOnce();
    } finally {
      resetState.available = true;
      resetState.failed = false;
      resetState.retry.mockReset();
    }
  });

  it('updates the login page, brand panel and visibility control on language change', async () => {
    const value = await runtime();
    renderPage(value, <LoginPage />);
    await act(() => value.changeLanguage('zh-CN'));
    expect(screen.getByRole('heading', { name: '欢迎回来' })).toBeVisible();
    expect(screen.getByLabelText('用户名或邮箱')).toBeVisible();
    expect(screen.getByRole('button', { name: '显示密码' })).toBeVisible();
    expect(screen.getByRole('link', { name: '注册' })).toBeVisible();
    expect(
      screen.getByRole('heading', {
        name: /^用 AI 开发业务系统\s*从 NocoBase 开始$/,
      }),
    ).toBeVisible();
    expect(screen.getByText('开箱即用')).toBeVisible();
    await act(() => value.changeLanguage('en-US'));
    expect(screen.getByRole('heading', { name: 'Welcome back' })).toBeVisible();
  });
  it('leaves the NocoBase brand panel out for an application with its own logo', async () => {
    const value = await runtime();
    const app = {
      config: createAppClientConfig({
        rawConfig: { app: { title: 'Acme', logo: '/assets/acme.svg' } },
      }),
    } as unknown as ClientApplication;
    render(
      <I18nProvider runtime={value}>
        <ClientApplicationContext.Provider value={app}>
          <MemoryRouter>
            <LoginPage />
          </MemoryRouter>
        </ClientApplicationContext.Provider>
      </I18nProvider>,
    );
    expect(screen.getByRole('heading', { name: 'Welcome back' })).toBeVisible();
    expect(screen.getByText('Acme')).toBeVisible();
    expect(screen.queryByText('Build on NocoBase.')).toBeNull();
    expect(screen.queryByRole('complementary')).toBeNull();
  });
  it('retranslates an existing password mismatch', async () => {
    const value = await runtime();
    const { container } = renderPage(value, <RegisterPage />);
    for (const [label, text] of [
      ['Name', 'Test'],
      ['Username', 'tester'],
      ['Email', 'tester@example.test'],
    ]) {
      fireEvent.change(screen.getByLabelText(label!), {
        target: { value: text },
      });
    }
    fireEvent.change(screen.getByLabelText('Password'), {
      target: { value: 'one' },
    });
    fireEvent.change(screen.getByLabelText('Confirm password'), {
      target: { value: 'two' },
    });
    fireEvent.submit(container.querySelector('form')!);
    expect(screen.getByText("Passwords don't match.")).toBeVisible();
    await act(() => value.changeLanguage('zh-CN'));
    expect(screen.getByText('两次输入的密码不一致。')).toBeVisible();
  });
  it('translates reset states and generic loading', async () => {
    const value = await runtime();
    renderPage(
      value,
      <>
        <ResetPasswordPage />
        <ForgotPasswordPage />
        <Loading />
      </>,
    );
    await act(() => value.changeLanguage('zh-CN'));
    expect(screen.getByText('此密码重置链接无效或已过期。')).toBeVisible();
    expect(screen.getByText('如果账户存在，重置链接已发送。')).toBeVisible();
    expect(await screen.findByRole('status', { name: '加载中' })).toBeVisible();
  });
});
