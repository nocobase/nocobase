import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { usePasswordResetRequest } from '../../actions/use-password-reset-request.js';

const requestPasswordReset = vi.hoisted(() => vi.fn());
vi.mock('@nocobase/app-client', () => ({
  resolveAppUrl: (path: string) => `/main${path}`,
}));
vi.mock('../../auth-provider.js', () => ({
  useAuthentication: () => ({ client: { requestPasswordReset } }),
}));

describe('usePasswordResetRequest', () => {
  it('uses the application reset page as the callback URL', async () => {
    requestPasswordReset.mockReset().mockResolvedValue({});
    const { result } = renderHook(() => usePasswordResetRequest());
    await act(async () =>
      result.current.submit({ email: 'alice@example.com' }),
    );
    expect(requestPasswordReset).toHaveBeenCalledExactlyOnceWith(
      {
        email: 'alice@example.com',
        redirectTo: `${window.location.origin}/main/reset-password`,
      },
      { throw: true },
    );
    expect(result.current.isSuccess).toBe(true);
  });

  it('sends one request for a double submit', async () => {
    const answer = Promise.withResolvers<unknown>();
    requestPasswordReset.mockReset().mockReturnValue(answer.promise);
    const { result } = renderHook(() => usePasswordResetRequest());
    let first!: Promise<void>;
    act(() => {
      first = result.current.submit({ email: 'alice@example.com' });
      void result.current.submit({ email: 'alice@example.com' });
    });
    expect(requestPasswordReset).toHaveBeenCalledOnce();
    await act(async () => {
      answer.resolve({});
      await first;
    });
    expect(result.current.isSuccess).toBe(true);
    expect(result.current.isPending).toBe(false);
  });
});
