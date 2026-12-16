import { mailErrorCode as providerErrorCode } from './error.js';
import nodemailer from 'nodemailer';
import {
  MailExecutions,
  runMailExecution,
  type MailExecutionLimits,
} from './execution.js';
import { validateSmtpProviderConfig } from './config.js';
import type {
  EmailMessage,
  MailResult,
  MailTransport,
  MailSendOptions,
  SmtpProviderConfig,
} from './types.js';

/**
 * One pool of connections per transport, at most one per concurrent submission, reused across submissions. Each
 * submission passes its own signal: cancelling it removes it from the pool's queue or closes only the connection
 * delivering it, and the pool never resubmits a message after a connection breaks (`maxRequeues: 0`), because the
 * server may already have accepted it.
 */
export function createSmtpTransport(
  config: SmtpProviderConfig,
  limits?: MailExecutionLimits,
): MailTransport {
  validateSmtpProviderConfig(config);
  const executions = MailExecutions.forTransport(limits);
  let transporter: ReturnType<typeof createPool> | undefined;
  let closing: Promise<void> | undefined;
  return {
    async send(
      message: EmailMessage,
      options: MailSendOptions = {},
    ): Promise<MailResult> {
      return runMailExecution(
        executions,
        async (deadline): Promise<MailResult> => {
          const signal = options.signal
            ? AbortSignal.any([deadline, options.signal])
            : deadline;
          transporter ??= createPool(config, limits?.concurrency ?? 4);
          try {
            const info = await transporter.sendMail({
              from: message.from ?? config.from,
              to: typeof message.to === 'string' ? message.to : [...message.to],
              subject: message.subject,
              text: message.text,
              html: message.html,
              replyTo: message.replyTo ?? config.replyTo,
              signal,
            });
            return { status: 'accepted', providerMessageId: info.messageId };
          } catch (error) {
            const transportFailure = classifySmtpTransportFailure(error);
            const code = providerErrorCode(error);
            const responseCode = smtpResponseCode(error);
            const detail = {
              // Nodemailer reports a cancelled submission as `EABORT`.
              category:
                code === 'EABORT' ||
                (transportFailure === 'submission_unknown' &&
                  code === 'ETIMEDOUT')
                  ? ('timeout' as const)
                  : smtpErrorCategory(error),
              code: code ?? (signal.aborted ? 'MAIL_ABORTED' : undefined),
              ...(responseCode === undefined ? {} : { responseCode }),
              message: 'SMTP delivery failed.',
            };
            if (transportFailure === 'submission_unknown' || signal.aborted)
              return { status: 'submission_unknown', error: detail };
            return {
              status: 'failed',
              error: detail,
              disposition: smtpDisposition(error, transportFailure),
            };
          }
        },
        options,
        () => closing !== undefined,
      );
    },
    close() {
      closing ??= (async () => {
        const failures: unknown[] = [];
        try {
          executions.stop();
        } catch (error) {
          failures.push(error);
        }
        try {
          await executions.wait();
        } catch (error) {
          failures.push(error);
        }
        // Every submission has ended: only idle connections remain.
        try {
          transporter?.close();
        } catch (error) {
          failures.push(error);
        }
        if (failures.length)
          throw new AggregateError(failures, 'SMTP transport shutdown failed.');
      })();
      return closing;
    },
  };
}

function createPool(config: SmtpProviderConfig, maxConnections: number) {
  return nodemailer.createTransport({
    pool: true,
    maxConnections,
    maxRequeues: 0,
    host: config.host,
    port: config.port,
    secure: config.secure,
    auth: config.auth,
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 20_000,
    logger: false,
    debug: false,
  });
}

function smtpDisposition(
  error: unknown,
  transportFailure: SmtpTransportFailure | undefined,
): 'never' | 'same_provider' {
  const responseCode = smtpResponseCode(error);
  if (responseCode !== undefined) {
    if (responseCode >= 400 && responseCode < 500) return 'same_provider';
    if (responseCode >= 500 && responseCode < 600) return 'never';
  }
  const code = providerErrorCode(error);
  if (code === 'EAUTH' || code === 'EENVELOPE' || code === 'EMESSAGE')
    return 'never';
  if (transportFailure === 'pre_submission') return 'same_provider';
  return 'never';
}

function smtpErrorCategory(
  error: unknown,
): 'authentication' | 'content' | 'network' | 'provider' | 'recipient' {
  const code = providerErrorCode(error);
  if (code === 'EAUTH') return 'authentication';
  if (code === 'EENVELOPE') return 'recipient';
  if (code === 'EMESSAGE') return 'content';
  if (
    code === 'ETIMEDOUT' ||
    code === 'ECONNRESET' ||
    code === 'EPIPE' ||
    code === 'ECONNREFUSED' ||
    code === 'ENOTFOUND' ||
    code === 'EAI_AGAIN' ||
    code === 'ESOCKET' ||
    code === 'ECONNECTION' ||
    code === 'ETLS' ||
    code === 'EDNS'
  )
    return 'network';
  return 'provider';
}

function smtpResponseCode(error: unknown): number | undefined {
  if (!error || typeof error !== 'object' || !('responseCode' in error))
    return undefined;
  return typeof error.responseCode === 'number'
    ? error.responseCode
    : undefined;
}

type SmtpTransportFailure = 'pre_submission' | 'submission_unknown';

const SMTP_TRANSPORT_ERROR_CODES = new Set([
  'ETIMEDOUT',
  'ECONNRESET',
  'EPIPE',
  'ECONNREFUSED',
  'ENOTFOUND',
  'EAI_AGAIN',
  'ESOCKET',
  'ECONNECTION',
  'EDNS',
  'ETLS',
]);

/**
 * Failures that can only happen while a connection is being set up, before any message data is sent, so the same
 * message can safely be sent again. Nodemailer reports a DNS failure as `EDNS` and a failed implicit TLS or STARTTLS
 * upgrade as `ETLS`; a socket failure is `ESOCKET`, with the system error, such as `ECONNREFUSED`, kept as
 * `originalCode`.
 */
const SMTP_SAFE_RETRY_CODES = new Set([
  'EDNS',
  'ETLS',
  'ECONNREFUSED',
  'EHOSTUNREACH',
  'ENETUNREACH',
  'ENOTFOUND',
  'EAI_AGAIN',
  // A certificate is checked during the TLS handshake, before any message data.
  'CERT_HAS_EXPIRED',
  'DEPTH_ZERO_SELF_SIGNED_CERT',
  'SELF_SIGNED_CERT_IN_CHAIN',
  'UNABLE_TO_GET_ISSUER_CERT_LOCALLY',
  'UNABLE_TO_VERIFY_LEAF_SIGNATURE',
  'ERR_TLS_CERT_ALTNAME_INVALID',
]);

/** The system error Nodemailer moved aside when it replaced `code` with its own, such as `ESOCKET`. */
function smtpOriginalCode(error: unknown): string | undefined {
  if (!error || typeof error !== 'object') return undefined;
  const code: unknown = Reflect.get(error, 'originalCode');
  return typeof code === 'string' ? code : undefined;
}

function classifySmtpTransportFailure(
  error: unknown,
): SmtpTransportFailure | undefined {
  if (smtpResponseCode(error) !== undefined) return undefined;
  const code = providerErrorCode(error);
  if (!code || !SMTP_TRANSPORT_ERROR_CODES.has(code)) return undefined;
  if (SMTP_SAFE_RETRY_CODES.has(code)) return 'pre_submission';
  if (code !== 'ESOCKET') return 'submission_unknown';
  const originalCode = smtpOriginalCode(error);
  if (originalCode !== undefined && SMTP_SAFE_RETRY_CODES.has(originalCode))
    return 'pre_submission';
  // Any other failure, such as a corrupted TLS record, can also end the reply to DATA after the server accepted the
  // message: Nodemailer names every socket failure `CONN`, whatever stage it happened in, so its stage is unknown.
  return 'submission_unknown';
}
