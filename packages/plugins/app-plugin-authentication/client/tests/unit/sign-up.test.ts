import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { createAppClientConfig } from '@nocobase/app-client';

const useClientApplication = vi.hoisted(() => vi.fn());
const capability = vi.hoisted(() => ({
  data: undefined as { passwordSignInAvailable?: boolean } | undefined,
}));
vi.mock('@nocobase/app-client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@nocobase/app-client')>()),
  useClientApplication,
}));

vi.mock('../../password-reset-capability.js', () => ({
  usePasswordResetCapability: () => capability,
}));

const { usePasswordSignInAvailable, useSignUpAvailable } =
  await import('../../sign-up.js');

function withPublished(rawPublicConfig: Record<string, unknown>): void {
  useClientApplication.mockReturnValue({
    config: createAppClientConfig({ rawConfig: {}, rawPublicConfig }),
  });
}

describe('useSignUpAvailable', () => {
  it.each([
    [{}, true],
    [{ auth: { emailAndPassword: { enabled: true } } }, true],
    [{ auth: { emailAndPassword: { disableSignUp: true } } }, false],
    [{ auth: { emailAndPassword: { enabled: false } } }, false],
    [
      { auth: { emailAndPassword: { enabled: true, disableSignUp: false } } },
      true,
    ],
  ])('reads %j as sign-up available: %s', (published, expected) => {
    withPublished(published);

    expect(renderHook(() => useSignUpAvailable()).result.current).toBe(
      expected,
    );
  });
});

describe('usePasswordSignInAvailable', () => {
  it.each([
    [{}, undefined, true],
    [{ auth: { emailAndPassword: { enabled: false } } }, undefined, false],
    // Changed since the page loaded: what the server says now counts.
    [{ auth: { emailAndPassword: { enabled: true } } }, false, false],
    [{ auth: { emailAndPassword: { enabled: false } } }, true, true],
  ])('reads %j, and %j from the server, as %s', (published, now, expected) => {
    withPublished(published);
    capability.data =
      now === undefined ? undefined : { passwordSignInAvailable: now };
    const { result } = renderHook(() => usePasswordSignInAvailable());
    capability.data = undefined;

    expect(result.current).toBe(expected);
  });
});
