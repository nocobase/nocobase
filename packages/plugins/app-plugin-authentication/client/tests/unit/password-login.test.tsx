import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { usePasswordLogin } from '../../actions/use-password-login.js';

const email = vi.hoisted(() => vi.fn());
const username = vi.hoisted(() => vi.fn());
const refresh = vi.hoisted(() => vi.fn());
const sendVerificationEmail = vi.hoisted(() => vi.fn());
vi.mock('@nocobase/app-client', () => ({
  resolveAppUrl: (path: string) => `/main${path}`,
}));
vi.mock('../../auth-provider.js', () => ({
  useAuthentication: () => ({
    client: { signIn: { email, username }, sendVerificationEmail },
    refresh,
  }),
}));

describe('usePasswordLogin', () => {
  it.each([
    { identifier: 'alice@example.com', method: 'email' },
    { identifier: 'alice', method: 'username' },
  ])(
    'uses $method sign-in for $identifier and refreshes the session',
    async ({ identifier, method }) => {
      email.mockReset().mockResolvedValue({});
      username.mockReset().mockResolvedValue({});
      refresh.mockReset().mockResolvedValue(undefined);
      const { result } = renderHook(() => usePasswordLogin());
      await act(async () =>
        result.current.submit({ identifier, password: 'password' }),
      );
      const selected = method === 'email' ? email : username;
      const other = method === 'email' ? username : email;
      expect(selected).toHaveBeenCalledExactlyOnceWith(
        { [method]: identifier, password: 'password' },
        { throw: true },
      );
      expect(other).not.toHaveBeenCalled();
      expect(refresh).toHaveBeenCalledOnce();
      expect(result.current.error).toBeUndefined();
    },
  );

  it('exposes a failed sign-in without refreshing the session', async () => {
    email.mockReset().mockRejectedValue(
      Object.assign(new Error('Unauthorized'), {
        status: 401,
        error: {
          code: 'INVALID_EMAIL_OR_PASSWORD',
          message: 'Invalid email or password',
        },
      }),
    );
    username.mockReset();
    refresh.mockReset();
    const { result } = renderHook(() => usePasswordLogin());
    await act(async () =>
      result.current.submit({
        identifier: 'alice@example.com',
        password: 'wrong',
      }),
    );
    expect(result.current.error).toEqual({
      code: 'INVALID_EMAIL_OR_PASSWORD',
      message: 'Incorrect email or password.',
    });
    expect(result.current.isPending).toBe(false);
    expect(refresh).not.toHaveBeenCalled();
  });

  it('sends one sign-in for a double submit and reports a session that could not be read', async () => {
    const answer = Promise.withResolvers<unknown>();
    email.mockReset().mockReturnValue(answer.promise);
    refresh
      .mockReset()
      .mockRejectedValue(Object.assign(new Error('503'), { status: 503 }));
    const { result } = renderHook(() => usePasswordLogin());
    const input = { identifier: 'alice@example.com', password: 'password' };
    let first!: Promise<void>;
    act(() => {
      first = result.current.submit(input);
      void result.current.submit(input);
    });
    expect(email).toHaveBeenCalledOnce();
    await act(async () => {
      answer.resolve({});
      await first;
    });
    // Signed in, but the session was not read: not taken as signed in.
    expect(result.current.error).toEqual({
      message: 'Something went wrong. Please try again.',
    });
    expect(result.current.isPending).toBe(false);
  });

  it.each(['alice@example.com', 'alice'])(
    'sends the verification email again for %s',
    async (identifier) => {
      const unverified = Object.assign(new Error('Forbidden'), {
        status: 403,
        error: { code: 'EMAIL_NOT_VERIFIED', verificationEmailSent: true },
      });
      email.mockReset().mockRejectedValue(unverified);
      username.mockReset().mockRejectedValue(unverified);
      const byEmail = identifier.includes('@');
      const again = byEmail ? sendVerificationEmail : username;
      sendVerificationEmail.mockReset().mockResolvedValue({ status: true });
      const { result } = renderHook(() => usePasswordLogin());
      const input = { identifier, password: 'password' };
      await act(async () => result.current.submit(input));
      expect(result.current.emailVerification).toMatchObject({ isSent: true });
      const first = result.current.error?.message;

      await act(async () => result.current.emailVerification!.resend());
      expect(again).toHaveBeenLastCalledWith(
        byEmail
          ? { email: identifier, callbackURL: '/main/login' }
          : { username: identifier, password: 'password' },
        { throw: true },
      );
      expect(sendVerificationEmail).toHaveBeenCalledTimes(byEmail ? 1 : 0);
      expect(result.current.error?.message).not.toBe(first);
      expect(result.current.emailVerification?.isSent).toBe(true);

      again.mockRejectedValue(Object.assign(new Error('429'), { status: 429 }));
      await act(async () => result.current.emailVerification!.resend());
      expect(result.current.error?.message).toBe(
        'Too many attempts. Please wait a moment and try again.',
      );
      // Still offered, for when the limit has passed.
      expect(result.current.emailVerification?.isSent).toBe(false);
    },
  );

  it('offers nothing to send again when the server sent no verification email', async () => {
    email.mockReset().mockRejectedValue(
      Object.assign(new Error('Forbidden'), {
        status: 403,
        error: { code: 'EMAIL_NOT_VERIFIED' },
      }),
    );
    const { result } = renderHook(() => usePasswordLogin());
    await act(async () =>
      result.current.submit({ identifier: 'a@x.invalid', password: 'p' }),
    );
    expect(result.current.error?.message).toBe(
      'Verify your email address before signing in.',
    );
    expect(result.current.emailVerification).toBeUndefined();
  });

  it('leaves an unmounted form alone when the answer arrives', async () => {
    const answer = Promise.withResolvers<unknown>();
    email.mockReset().mockReturnValue(answer.promise);
    refresh.mockReset().mockResolvedValue(undefined);
    const errors = vi.spyOn(console, 'error');
    const { result, unmount } = renderHook(() => usePasswordLogin());
    let pending!: Promise<void>;
    act(() => {
      pending = result.current.submit({
        identifier: 'alice@example.com',
        password: 'password',
      });
    });
    unmount();
    await act(async () => {
      answer.resolve({});
      await pending;
    });
    expect(errors).not.toHaveBeenCalled();
    errors.mockRestore();
  });
});
