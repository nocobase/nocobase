import {
  TestI18nProvider,
  createTestI18nRuntime,
} from '@nocobase/i18n/testing';
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import type { ReactElement } from 'react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { describe, expect, it, vi } from 'vitest';

import enUS from '../../client/locales/en-US.ts';
import LoginPage from '../../client/pages/auth/login.tsx';
import ForgotPasswordPage from '../../client/pages/auth/forgot-password.tsx';
import RegisterPage from '../../client/pages/auth/register.tsx';

const passwordLoginAction = vi.hoisted(() => ({
  error: undefined as { message: string } | undefined,
  isPending: false,
  submit: vi.fn(),
  emailVerification: undefined as
    { isSent: boolean; isPending: boolean; resend: () => void } | undefined,
}));

const passwordAvailable = vi.hoisted(() => ({ value: true }));
const signUpAvailable = vi.hoisted(() => ({ value: true }));
const resetCapability = vi.hoisted(() => ({
  data: { passwordResetAvailable: true } as
    { passwordResetAvailable: boolean } | undefined,
  isPending: false,
  isError: false,
  refetch: vi.fn(),
}));
const passwordResetRequest = vi.hoisted(() => ({
  isPending: false,
  isSuccess: false,
  submit: vi.fn(),
}));

vi.mock('@nocobase/app-plugin-authentication/client/actions', () => ({
  usePasswordLogin: () => passwordLoginAction,
  usePasswordRegistration: () => ({ isPending: false, submit: vi.fn() }),
  usePasswordResetRequest: () => passwordResetRequest,
}));

const authenticators = vi.hoisted(() => ({
  buttons: [] as {
    id: string;
    label: string;
    text?: string;
    onClick: () => void;
  }[],
  methods: [] as { id: string; label: string; content: string }[],
  challenge: null as { title: string } | null,
}));

vi.mock('@nocobase/app-plugin-authentication/client', () => ({
  useAuthenticatorSignInButtons: () => authenticators.buttons,
  useAuthenticatorSignInMethods: (methods: readonly unknown[]) => [
    ...methods,
    ...authenticators.methods,
  ],
  usePasswordSignInAvailable: () => passwordAvailable.value,
  useTwoFactorChallenge: () => authenticators.challenge,
  useSignUpAvailable: () => signUpAvailable.value,
  usePasswordResetCapability: () => resetCapability,
}));

const runtime = await createTestI18nRuntime({
  application: { namespace: 'app', resources: enUS },
});

function renderAt(path: string, page: ReactElement) {
  return render(
    <TestI18nProvider runtime={runtime}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route element={page} path={path} />
          <Route element={<p>Login route</p>} path='/login' />
        </Routes>
      </MemoryRouter>
    </TestI18nProvider>,
  );
}

describe('application authentication pages', () => {
  it('wires the login form to the plugin authentication action', async () => {
    passwordLoginAction.submit.mockClear();
    renderAt('/', <LoginPage />);

    expect(screen.getByRole('heading', { name: 'Welcome back' })).toBeVisible();
    expect(screen.queryByRole('tablist')).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Username or email'), {
      target: { value: 'alice' },
    });
    const passwordInput = screen.getByLabelText('Password');
    fireEvent.change(passwordInput, { target: { value: 'password' } });

    fireEvent.click(screen.getByRole('button', { name: 'Show password' }));
    expect(passwordInput).toHaveAttribute('type', 'text');
    fireEvent.click(screen.getByRole('button', { name: 'Hide password' }));
    expect(passwordInput).toHaveAttribute('type', 'password');
    expect(passwordLoginAction.submit).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    await waitFor(() => {
      expect(passwordLoginAction.submit).toHaveBeenCalledWith({
        identifier: 'alice',
        password: 'password',
      });
    });
    expect(
      screen.getByRole('link', { name: 'Forgot password?' }),
    ).toHaveAttribute('href', '/forgot-password');
  });

  it('offers to send the verification email again once a sign-in asked for it', () => {
    const resend = vi.fn();
    passwordLoginAction.error = { message: 'Check your inbox.' };
    passwordLoginAction.emailVerification = {
      isSent: true,
      isPending: false,
      resend,
    };
    try {
      renderAt('/', <LoginPage />);
      expect(screen.getByRole('status')).toHaveTextContent('Check your inbox.');
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
      fireEvent.click(
        screen.getByRole('button', { name: 'Resend verification email' }),
      );
      expect(resend).toHaveBeenCalledOnce();
    } finally {
      passwordLoginAction.error = undefined;
      passwordLoginAction.emailVerification = undefined;
    }
  });

  it('shows the forms and buttons of enabled authenticators beside the password form', () => {
    const onClick = vi.fn();
    authenticators.buttons = [
      { id: 'corp', label: 'Acme SSO', onClick },
      {
        id: 'passkey',
        label: 'Passkey',
        text: 'Sign in with a passkey',
        onClick,
      },
    ];
    authenticators.methods = [
      { id: 'ldap', label: 'Directory', content: 'Directory form' },
    ];
    try {
      renderAt('/', <LoginPage />);
      expect(screen.getAllByRole('tab').map((tab) => tab.textContent)).toEqual([
        'Password',
        'Directory',
      ]);
      fireEvent.click(
        screen.getByRole('button', { name: 'Continue with Acme SSO' }),
      );
      expect(onClick).toHaveBeenCalledOnce();
      expect(
        screen.getByRole('button', { name: 'Sign in with a passkey' }),
      ).toBeVisible();
    } finally {
      authenticators.buttons = [];
      authenticators.methods = [];
    }
  });

  it('leaves the password form out while password sign-in is off', () => {
    passwordAvailable.value = false;
    authenticators.buttons = [
      { id: 'corp', label: 'Acme SSO', onClick: vi.fn() },
    ];
    try {
      renderAt('/', <LoginPage />);
      expect(screen.queryByLabelText('Password')).toBeNull();
      expect(screen.queryByText(/email and password/u)).toBeNull();
      expect(
        screen.getByRole('button', { name: 'Continue with Acme SSO' }),
      ).toBeVisible();
    } finally {
      passwordAvailable.value = true;
      authenticators.buttons = [];
    }
  });

  it('is headed by the second step while a password waits for its code', () => {
    authenticators.challenge = { title: 'Enter your code' };
    try {
      renderAt('/', <LoginPage />);
      expect(
        screen.getByRole('heading', { name: 'Enter your code' }),
      ).toBeVisible();
      expect(screen.queryByText(/email and password/u)).toBeNull();
    } finally {
      authenticators.challenge = null;
    }
  });

  it('puts the brand panel beside the form on wide screens', () => {
    renderAt('/', <LoginPage />);
    const panel = screen.getByRole('complementary', {
      name: 'About this application',
    });
    expect(panel).toHaveClass('hidden', 'xl:block');
    expect(panel).toHaveTextContent('NocoBase 3');
    expect(within(panel).getByRole('heading', { level: 2 })).toHaveTextContent(
      /^Build with AI\.\s*Build on NocoBase\.$/,
    );
    expect(panel).toHaveTextContent(
      'The open-source foundation for building business software with AI.',
    );
    expect(panel).toHaveTextContent('Ready out of the box');
    expect(panel).toHaveTextContent('Agent-friendly');
    expect(panel).toHaveTextContent('Extensible');
    expect(panel).toHaveTextContent(
      "AI writes code fast. Reliable business software shouldn't be built from scratch every time.",
    );
  });

  it('shows the action error', () => {
    passwordLoginAction.error = { message: 'Invalid username or password.' };
    renderAt('/', <LoginPage />);
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Invalid username or password.',
    );
    passwordLoginAction.error = undefined;
  });

  it('offers sign-up only while the server accepts it', () => {
    signUpAvailable.value = false;
    const { unmount } = renderAt('/', <LoginPage />);
    expect(
      screen.queryByRole('link', { name: 'Sign up' }),
    ).not.toBeInTheDocument();
    unmount();

    signUpAvailable.value = true;
    renderAt('/', <LoginPage />);
    expect(screen.getByRole('link', { name: 'Sign up' })).toHaveAttribute(
      'href',
      '/register',
    );
  });

  it('hides password recovery when it is not available', () => {
    resetCapability.data = { passwordResetAvailable: false };
    renderAt('/', <LoginPage />);
    expect(
      screen.queryByRole('link', { name: 'Forgot password?' }),
    ).not.toBeInTheDocument();
    resetCapability.data = { passwordResetAvailable: true };
  });

  it('shows the administrator contact message on direct access while recovery is disabled', () => {
    resetCapability.data = { passwordResetAvailable: false };
    renderAt('/forgot-password', <ForgotPasswordPage />);
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Self-service password reset is not enabled',
    );
    expect(screen.queryByLabelText('Email')).not.toBeInTheDocument();
    resetCapability.data = { passwordResetAvailable: true };
  });

  it('shows loading, retries a failed capability request, and restores the form', () => {
    resetCapability.data = undefined;
    resetCapability.isPending = true;
    resetCapability.isError = false;
    const { rerender } = renderAt('/forgot-password', <ForgotPasswordPage />);
    expect(screen.getByLabelText('Loading')).toBeVisible();

    resetCapability.isPending = false;
    resetCapability.isError = true;
    rerender(
      <TestI18nProvider runtime={runtime}>
        <MemoryRouter initialEntries={['/forgot-password']}>
          <Routes>
            <Route element={<ForgotPasswordPage />} path='/forgot-password' />
          </Routes>
        </MemoryRouter>
      </TestI18nProvider>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(resetCapability.refetch).toHaveBeenCalled();

    resetCapability.data = { passwordResetAvailable: true };
    resetCapability.isPending = false;
    resetCapability.isError = false;
    passwordResetRequest.submit.mockClear();
    rerender(
      <TestI18nProvider runtime={runtime}>
        <MemoryRouter initialEntries={['/forgot-password']}>
          <Routes>
            <Route element={<ForgotPasswordPage />} path='/forgot-password' />
          </Routes>
        </MemoryRouter>
      </TestI18nProvider>,
    );
    fireEvent.change(screen.getByLabelText('Email'), {
      target: { value: 'person@example.com' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Send reset link' }));
    expect(passwordResetRequest.submit).toHaveBeenCalledWith({
      email: 'person@example.com',
    });
  });

  it('sends a visitor back to sign-in while sign-up is off', () => {
    signUpAvailable.value = false;
    renderAt('/register', <RegisterPage />);
    expect(screen.getByText('Login route')).toBeVisible();
    signUpAvailable.value = true;
  });
});
