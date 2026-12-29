import type { MailProviderConfig } from '../../../shared/mail.js';
import type { ImapSmtpConnectionPolicy } from './destination.js';

export interface ImapSmtpEndpointConfig {
  readonly host: string;
  readonly port: number;
  readonly secure: boolean;
  readonly rejectUnauthorized?: boolean;
  /**
   * The deployment's connection policy, set by Mail from `mail.imapSmtp` when it resolves the Provider; anything a
   * Provider entry carries here is replaced. Absent, plaintext and non-public addresses are refused.
   */
  readonly policy?: ImapSmtpConnectionPolicy;
}

export interface ImapSmtpMailProviderConfig extends MailProviderConfig {
  readonly type: 'imap-smtp';
  readonly enabled?: boolean;
  readonly imap: ImapSmtpEndpointConfig;
  readonly smtp: ImapSmtpEndpointConfig;
  /** Use client when the SMTP server does not save sent messages itself. */
  readonly sentCopyMode?: 'server' | 'client';
  readonly sentFolder?: string;
  readonly trashFolder?: string;
  readonly draftsFolder?: string;
}

/** Compare only the transport settings that determine where and how credentials are sent. */
export function mailServersChanged(before: object, after: object): boolean {
  return (['imap', 'smtp'] as const).some((protocol) => {
    const a = (before as Partial<ImapSmtpMailProviderConfig>)[protocol];
    const b = (after as Partial<ImapSmtpMailProviderConfig>)[protocol];
    return (
      a?.host !== b?.host ||
      a?.port !== b?.port ||
      a?.secure !== b?.secure ||
      (a?.rejectUnauthorized ?? true) !== (b?.rejectUnauthorized ?? true)
    );
  });
}
