import type { MailSendView } from '@nocobase/app-server/mailers';
import { MailExecutions } from '@nocobase/mailer';
import {
  APIError,
  type BetterAuthOptions,
  type BetterAuthPlugin,
} from 'better-auth';
import { createAuthMiddleware } from 'better-auth/api';

import { accountEmail } from './account-email.js';
import { isPlaceholderEmail } from './placeholder-email.js';
import { configuredResetOrigin } from './public-origin.js';

export type VerificationSender = NonNullable<
  NonNullable<BetterAuthOptions['emailVerification']>['sendVerificationEmail']
>;

/**
 * Sends the email verification link through the application's mailer, the sender password reset selects, when email
 * verification is required and the application's code sends none itself. Sending runs in the background within a
 * bounded number of emails at once, so sign-up answers without waiting for the mail server and a failure stays out of
 * the response.
 */
export class EmailVerificationMail {
  private readonly executions = new MailExecutions();
  private closePromise?: Promise<void>;

  private constructor(
    private readonly sender: MailSendView,
    private readonly appName: string,
    private readonly requestLocale: () => string | undefined,
    private readonly report?: (category: string) => void,
  ) {}

  /**
   * The mail for `options`, or `undefined` when it does not apply: verification is not required, the code sends its
   * own, no sender is selected, or the application has no fixed public origin to build the link from.
   */
  public static for(
    options: Pick<
      BetterAuthOptions,
      'emailAndPassword' | 'emailVerification' | 'baseURL' | 'appName'
    >,
    sender: MailSendView | undefined,
    requestLocale: () => string | undefined,
    report?: (category: string) => void,
  ): EmailVerificationMail | undefined {
    if (
      options.emailAndPassword?.requireEmailVerification !== true ||
      typeof options.emailVerification?.sendVerificationEmail === 'function' ||
      !sender ||
      !configuredResetOrigin(options.baseURL)
    )
      return undefined;
    return new EmailVerificationMail(
      sender,
      options.appName ?? 'NocoBase',
      requestLocale,
      report,
    );
  }

  /**
   * Returns at once; the email is sent in the background. Answers whether it was taken: not for an address that stands
   * in for a missing one, nor while too many emails are being sent.
   */
  public async submit(
    data: Parameters<VerificationSender>[0],
  ): Promise<boolean> {
    if (isPlaceholderEmail(data.user.email)) return false;
    const locale = this.requestLocale();
    const execution = this.executions.submit(async (signal) => {
      const result = await this.sender.send(
        await accountEmail(
          'emailVerificationEmail',
          data,
          this.appName,
          locale,
        ),
        { signal },
      );
      if (result.status !== 'accepted') this.report?.(result.error.category);
    });
    if (!execution) {
      this.report?.('capacity');
      return false;
    }
    void execution.completion.catch(() => this.report?.('sender'));
    return true;
  }

  /** Resolves once the emails already being sent have finished. */
  public idle(): Promise<void> {
    return this.executions.wait();
  }

  /** Stops sending, cancelling what is still running. */
  public close(): Promise<void> {
    this.closePromise ??= (async () => {
      this.executions.stop();
      await this.executions.wait();
    })();
    return this.closePromise;
  }
}

/** The application's sign-in page, from the path Better Auth is served under, such as `/main/login`. */
export function signInPagePath(basePath: string | undefined): string {
  const apiPath = '/api/auth';
  return basePath?.endsWith(apiPath)
    ? `${basePath.slice(0, -apiPath.length)}/login`
    : '/login';
}

/**
 * Adds `verificationEmailSent: true` to the `EMAIL_NOT_VERIFIED` refusal of a sign-in that sent the verification email
 * again, so a page promises an email only when there is one. Reached only with the right password, so it reveals
 * nothing about the account to anyone else.
 */
export function verificationEmailSentPlugin(
  sent: () => boolean,
): BetterAuthPlugin {
  return {
    id: 'nocobase-verification-email-sent',
    hooks: {
      after: [
        {
          matcher: (context) => context.path?.startsWith('/sign-in/') === true,
          handler: createAuthMiddleware(async (context) => {
            const returned: unknown = context.context.returned;
            if (
              returned instanceof APIError &&
              returned.body?.code === 'EMAIL_NOT_VERIFIED' &&
              sent()
            )
              throw new APIError('FORBIDDEN', {
                ...returned.body,
                verificationEmailSent: true,
              });
          }),
        },
      ],
    },
  };
}
