import type { MailSendView } from '@nocobase/app-server/mailers';
import { MailExecutions, type EmailMessage } from '@nocobase/mailer';
import type { BetterAuthOptions } from 'better-auth';

import { isPlaceholderEmail } from './placeholder-email.js';
import { configuredResetOrigin } from './public-origin.js';

type VerificationSender = NonNullable<
  NonNullable<BetterAuthOptions['emailVerification']>['sendVerificationEmail']
>;
type VerificationData = Parameters<VerificationSender>[0];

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
      report,
    );
  }

  /** Returns at once; the email is sent in the background. */
  public send: VerificationSender = async (data) => {
    if (isPlaceholderEmail(data.user.email)) return;
    const execution = this.executions.submit(async (signal) => {
      const result = await this.sender.send(
        defaultVerificationEmail(data, this.appName),
        { signal },
      );
      if (result.status !== 'accepted') this.report?.(result.error.category);
    });
    if (!execution) {
      this.report?.('capacity');
      return;
    }
    void execution.completion.catch(() => this.report?.('sender'));
  };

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

/** The verification email, in the same languages and form as the password reset email. */
export function defaultVerificationEmail(
  data: VerificationData,
  appName: string,
): EmailMessage {
  const escape = (value: string): string =>
    value.replace(
      /[&<>"']/gu,
      (char) =>
        ({
          '&': '&amp;',
          '<': '&lt;',
          '>': '&gt;',
          '"': '&quot;',
          "'": '&#39;',
        })[char]!,
    );
  return {
    to: data.user.email,
    subject: `${appName} — Verify your email / 验证邮箱`,
    text: `Verify your ${appName} email address using this link:\n${data.url}\n\n请通过此链接验证邮箱。若非本人注册，请忽略此邮件。\nIf you did not sign up, ignore this email.`,
    html: `<p>Verify your ${escape(appName)} email address / 验证邮箱</p><p><a href="${escape(data.url)}">Verify email / 验证邮箱</a></p><p>If you did not sign up, ignore this email. 若非本人注册，请忽略此邮件。</p>`,
  };
}
