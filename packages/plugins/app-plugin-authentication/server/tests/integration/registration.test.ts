// @vitest-environment node

import { describe, expect, it, vi } from 'vitest';
import { createUserAdministrationService } from '../../user-administration.js';
import { createAuthFixture } from './support.js';

describe('password registration outcomes', () => {
  const combinations = [true, false].flatMap((autoSignIn) =>
    [true, false].flatMap((requireEmailVerification) =>
      [true, false].map((notifyExisting) => ({
        autoSignIn,
        requireEmailVerification,
        notifyExisting,
      })),
    ),
  );

  it.each(combinations)(
    'preserves accounts and reports sessions: %j',
    async ({ autoSignIn, requireEmailVerification, notifyExisting }) => {
      const sendVerificationEmail = vi.fn();
      const onExistingUserSignUp = vi.fn();
      const fixture = await createAuthFixture({
        emailAndPassword: {
          enabled: true,
          autoSignIn,
          requireEmailVerification,
          ...(notifyExisting ? { onExistingUserSignUp } : {}),
        },
        emailVerification: { sendVerificationEmail },
      });
      const { connection, router, signUp } = fixture;
      const post = (path: string, body: unknown) =>
        router.request(`/api/auth/${path}`, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(body),
        });
      try {
        const first = await signUp();
        expect(first.response.status).toBe(200);
        const firstBody = await first.response.json();
        expect(Boolean(firstBody.token)).toBe(
          autoSignIn && !requireEmailVerification,
        );
        expect(first.cookie.includes('session_token')).toBe(
          autoSignIn && !requireEmailVerification,
        );
        expect(
          (
            await router.request('/private', {
              headers: { cookie: first.cookie },
            })
          ).status,
        ).toBe(autoSignIn && !requireEmailVerification ? 200 : 401);
        expect(sendVerificationEmail).toHaveBeenCalledTimes(
          requireEmailVerification ? 1 : 0,
        );
        if (requireEmailVerification) {
          const url = sendVerificationEmail.mock.calls[0]![0].url as string;
          const verified = await router.request(url);
          expect(verified.status).toBe(302);
          expect(
            await connection.query
              .selectFrom('user')
              .select('emailVerified')
              .executeTakeFirst(),
          ).toMatchObject({ emailVerified: true });
        }
        const users = await connection.query
          .selectFrom('user')
          .selectAll()
          .execute();
        const accounts = await connection.query
          .selectFrom('account')
          .selectAll()
          .execute();
        const sessions = await connection.query
          .selectFrom('session')
          .selectAll()
          .execute();
        const duplicate = await signUp({
          username: 'replacement',
          password: 'replacement-password',
        });
        const generic = !autoSignIn || requireEmailVerification;
        expect(duplicate.response.status).toBe(generic ? 200 : 422);
        expect(duplicate.cookie).not.toContain('session_token');
        const duplicateBody = await duplicate.response.json();
        if (generic) {
          expect(duplicateBody.token).toBeNull();
          expect(duplicateBody.user.id).not.toBe(firstBody.user.id);
        } else {
          expect(duplicateBody.code).toBe(
            'USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL',
          );
        }
        expect(
          await connection.query.selectFrom('user').selectAll().execute(),
        ).toEqual(users);
        expect(
          await connection.query.selectFrom('account').selectAll().execute(),
        ).toEqual(accounts);
        expect(
          await connection.query.selectFrom('session').selectAll().execute(),
        ).toEqual(sessions);
        expect(onExistingUserSignUp).toHaveBeenCalledTimes(
          generic && notifyExisting ? 1 : 0,
        );
        expect(sendVerificationEmail).toHaveBeenCalledTimes(
          requireEmailVerification ? 1 : 0,
        );
        expect(
          (
            await post('sign-in/username', {
              username: 'replacement',
              password: 'replacement-password',
            })
          ).status,
        ).toBe(401);
        expect(
          (
            await post('sign-in/username', {
              username: 'alice.admin',
              password: 'correct horse battery staple',
            })
          ).status,
        ).toBe(200);
      } finally {
        await fixture.dispose();
      }
    },
  );

  it.each([{ enabled: false }, { enabled: true, disableSignUp: true }])(
    'refuses registration without records when %j',
    async (emailAndPassword) => {
      const fixture = await createAuthFixture({ emailAndPassword });
      try {
        expect((await fixture.signUp()).response.ok).toBe(false);
        expect(
          await fixture.connection.query
            .selectFrom('user')
            .selectAll()
            .execute(),
        ).toEqual([]);
        expect(
          await fixture.connection.query
            .selectFrom('session')
            .selectAll()
            .execute(),
        ).toEqual([]);
      } finally {
        await fixture.dispose();
      }
    },
  );

  it('applies changed registration and password rules without a restart, keeping signed-in sessions', async () => {
    const fixture = await createAuthFixture({
      emailAndPassword: { enabled: true, autoSignIn: true },
    });
    try {
      const first = await fixture.signUp();
      expect(first.response.status).toBe(200);

      fixture.auth.reconfigure({
        ...fixture.settings,
        emailAndPassword: {
          enabled: true,
          autoSignIn: true,
          minPasswordLength: 40,
        },
      });
      const short = await fixture.signUp({
        email: 'bob@example.com',
        username: 'bob',
      });
      expect(short.response.status).toBe(400);
      expect(await short.response.json()).toMatchObject({
        code: 'PASSWORD_TOO_SHORT',
      });

      fixture.auth.reconfigure({
        ...fixture.settings,
        emailAndPassword: {
          enabled: true,
          autoSignIn: true,
          disableSignUp: true,
        },
      });
      expect(
        (
          await fixture.signUp({
            email: 'carol@example.com',
            username: 'carol',
          })
        ).response.ok,
      ).toBe(false);
      expect(
        (
          await fixture.router.request('/private', {
            headers: { cookie: first.cookie },
          })
        ).status,
      ).toBe(200);
    } finally {
      await fixture.dispose();
    }
  });

  it.each([false, true])(
    'sends the verification email through the selected mailer unless the code sends it (code callback %s)',
    async (codeCallback) => {
      const sendVerificationEmail = vi.fn();
      const send = vi.fn(() =>
        Promise.resolve({ status: 'accepted' as const, id: 'sent' }),
      );
      const fixture = await createAuthFixture({
        baseURL: 'https://public.example.test/api/auth',
        emailAndPassword: {
          enabled: true,
          autoSignIn: true,
          requireEmailVerification: true,
        },
        ...(codeCallback
          ? { emailVerification: { sendVerificationEmail } }
          : {}),
        passwordResetServices: { sender: { send } },
      });
      try {
        const signedUp = await fixture.signUp();
        expect(signedUp.response.status).toBe(200);
        if (codeCallback) {
          await vi.waitFor(() =>
            expect(sendVerificationEmail).toHaveBeenCalledOnce(),
          );
          expect(send).not.toHaveBeenCalled();
          return;
        }
        await vi.waitFor(() => expect(send).toHaveBeenCalledOnce());
        const [message] = send.mock.calls[0] as unknown as [
          { to: string; subject: string; text: string },
        ];
        expect(message).toMatchObject({
          to: 'alice@example.com',
          subject: expect.stringContaining('Verify your email'),
        });
        const url = /https:\/\/\S+verify-email\S+/u.exec(message.text)?.[0];
        expect(url).toBeTruthy();
        const verified = await fixture.router.request(
          url!.replace('https://public.example.test', 'http://localhost'),
        );
        expect(verified.status).toBe(302);
      } finally {
        await fixture.dispose();
      }
    },
  );

  it('sends nothing to an address that stands in for a missing one', async () => {
    const send = vi.fn(() =>
      Promise.resolve({ status: 'accepted' as const, id: 'sent' }),
    );
    const fixture = await createAuthFixture({
      baseURL: 'https://public.example.test/api/auth',
      emailAndPassword: { enabled: true, requireEmailVerification: true },
      passwordReset: { enabled: true },
      passwordResetServices: { sender: { send } },
    });
    try {
      for (const email of ['ou_1@Feishu.INVALID', 'bob@example.com']) {
        const username = email.split('@')[0];
        const { response } = await fixture.signUp({ email, username });
        expect(response.status).toBe(200);
        const reset = await fixture.router.request(
          '/api/auth/request-password-reset',
          {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ email }),
          },
        );
        expect(reset.status).toBe(200);
      }
      // Bob's verification and reset, and neither of the placeholder's, which would have come first.
      await vi.waitFor(() => expect(send).toHaveBeenCalledTimes(2));
      expect(
        send.mock.calls.map(
          (call) => (call as unknown as [{ to: string }])[0].to,
        ),
      ).toEqual(['bob@example.com', 'bob@example.com']);
    } finally {
      await fixture.dispose();
    }
  });

  it('lets an account someone else created verify its address by signing in', async () => {
    const send = vi.fn((_message: { to: string; text: string }) =>
      Promise.resolve({ status: 'accepted' as const, id: 'sent' }),
    );
    const origin = 'https://public.example.test';
    const fixture = await createAuthFixture({
      baseURL: `${origin}/main/api/auth`,
      basePath: '/main/api/auth',
      emailAndPassword: { enabled: true, requireEmailVerification: true },
      passwordResetServices: { sender: { send } as never },
    });
    const { auth, connection } = fixture;
    const request = (path: string, body?: object) =>
      auth.handler(
        new Request(new URL(path, origin), {
          method: body ? 'POST' : 'GET',
          headers: { 'content-type': 'application/json', origin },
          ...(body ? { body: JSON.stringify(body) } : {}),
        }),
      );
    const signIn = (
      body: { email?: string; username?: string },
      password = 'strong-password',
    ) =>
      request(`/main/api/auth/sign-in/${body.email ? 'email' : 'username'}`, {
        ...body,
        password,
      });
    const linkOf = (call: number): string =>
      /https:\/\/\S+verify-email\S+/u.exec(send.mock.calls[call][0].text)![0];
    try {
      const users = createUserAdministrationService({ auth, connection });
      const create = (username: string, email: string) =>
        users.create({
          name: username,
          username,
          email,
          password: 'strong-password',
        });
      const bob = await create('bob', 'bob@example.com');
      // Creating the account sends nothing by itself: its transaction may still roll back.
      await auth.sendVerificationEmail(bob.id);
      await vi.waitFor(() => expect(send).toHaveBeenCalledOnce());
      expect(new URL(linkOf(0)).searchParams.get('callbackURL')).toBe(
        '/main/login',
      );

      for (const body of [{ email: 'bob@example.com' }, { username: 'bob' }]) {
        const wrong = await signIn(body, 'wrong-password');
        expect(wrong.status).toBe(401);
        expect(await wrong.json()).not.toHaveProperty('verificationEmailSent');
      }
      expect(send).toHaveBeenCalledOnce();

      const byEmail = await signIn({ email: 'bob@example.com' });
      expect(byEmail.status).toBe(403);
      expect(await byEmail.json()).toMatchObject({
        code: 'EMAIL_NOT_VERIFIED',
        verificationEmailSent: true,
      });
      await vi.waitFor(() => expect(send).toHaveBeenCalledTimes(2));

      // The address an administrator changed is the one that is verified, not the one the first link went to.
      await users.update(bob.id, { email: 'robert@example.com' });
      const byUsername = await signIn({ username: 'bob' });
      expect(await byUsername.json()).toMatchObject({
        verificationEmailSent: true,
      });
      await vi.waitFor(() => expect(send).toHaveBeenCalledTimes(3));
      expect(send.mock.calls[2][0].to).toBe('robert@example.com');
      const stale = await request(linkOf(0));
      expect(stale.headers.get('location')).toBe(
        '/main/login?error=USER_NOT_FOUND',
      );
      const verified = await request(linkOf(2));
      expect(verified.headers.get('location')).toBe('/main/login');
      expect((await signIn({ username: 'bob' })).status).toBe(200);
      await auth.sendVerificationEmail(bob.id);

      // Neither an address nobody receives mail at nor a disabled account is told that an email is on its way.
      await create('feishu', 'ou_1@feishu.invalid');
      const disabled = await create('carol', 'carol@example.com');
      await users.disable(disabled.id);
      for (const username of ['feishu', 'carol']) {
        const refused = await signIn({ username });
        expect(refused.status).toBe(403);
        expect(await refused.json()).not.toHaveProperty(
          'verificationEmailSent',
        );
      }

      auth.reconfigure({
        ...fixture.settings,
        emailAndPassword: { enabled: true },
      });
      const dave = await create('dave', 'dave@example.com');
      await auth.sendVerificationEmail(dave.id);
      expect((await signIn({ username: 'dave' })).status).toBe(200);
      expect(send).toHaveBeenCalledTimes(3);
    } finally {
      await fixture.dispose();
    }
  });

  it.each([false, true])(
    'sends nothing to an account that cannot use the link, and answers the same as for any address (code callback %s)',
    async (codeCallback) => {
      const to = vi.fn((_email: string) => undefined);
      const fixture = await createAuthFixture({
        baseURL: 'https://public.example.test/api/auth',
        emailAndPassword: { enabled: true, requireEmailVerification: true },
        ...(codeCallback
          ? {
              emailVerification: {
                sendVerificationEmail: ({ user }) => {
                  to(user.email);
                  return Promise.resolve();
                },
              },
            }
          : {}),
        passwordResetServices: {
          sender: {
            send: (message: { to: string }) => {
              to(message.to);
              return Promise.resolve({ status: 'accepted', id: 'sent' });
            },
          } as never,
        },
      });
      const { auth, connection } = fixture;
      try {
        const users = createUserAdministrationService({ auth, connection });
        const create = (name: string, email: string) =>
          users.create({ name, username: name, email, password: 'password-1' });
        const disabled = await create('carol', 'carol@example.com');
        await users.disable(disabled.id);
        const deleted = await create('dan', 'dan@example.com');
        await users.remove(deleted.id, disabled.id);
        const placeholder = await create('feishu', 'ou_1@feishu.invalid');
        const service = await users.createServiceAccount({ name: 'Robot' });
        const active = await create('bob', 'bob@example.com');

        const resend = async (email: string) => {
          const response = await fixture.router.request(
            '/api/auth/send-verification-email',
            {
              method: 'POST',
              headers: { 'content-type': 'application/json' },
              body: JSON.stringify({ email, callbackURL: '/login' }),
            },
          );
          return { status: response.status, body: await response.json() };
        };
        for (const email of [
          'carol@example.com',
          'dan@example.com',
          'ou_1@feishu.invalid',
          service.email,
          'nobody@example.com',
          'bob@example.com',
        ])
          expect(await resend(email)).toEqual({
            status: 200,
            body: { status: true },
          });
        for (const { id } of [disabled, deleted, placeholder, service, active])
          await auth.sendVerificationEmail(id);
        // Bob is asked for last each time, so an email to anyone else would have come first.
        await vi.waitFor(() => expect(to).toHaveBeenCalledTimes(2));
        expect(to.mock.calls).toEqual([
          ['bob@example.com'],
          ['bob@example.com'],
        ]);
      } finally {
        await fixture.dispose();
      }
    },
  );

  it('sends no verification email without a sender, and keeps unverified people out', async () => {
    const fixture = await createAuthFixture({
      baseURL: 'https://public.example.test/api/auth',
      emailAndPassword: {
        enabled: true,
        autoSignIn: true,
        requireEmailVerification: true,
      },
      passwordResetServices: { sender: undefined },
    });
    try {
      expect((await fixture.signUp()).response.status).toBe(200);
      const signIn = await fixture.router.request('/api/auth/sign-in/email', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          email: 'alice@example.com',
          password: 'correct horse battery staple',
        }),
      });
      expect(signIn.status).toBe(403);
    } finally {
      await fixture.dispose();
    }
  });
});
