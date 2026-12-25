/** A server of a preset, in the form `mail.providers.*.imap` and `.smtp` take. */
export interface MailProviderPresetServer {
  readonly host: string;
  readonly port: number;
  /** `true` for implicit TLS, `false` for STARTTLS. */
  readonly secure: boolean;
}

export type MailProviderPresetKey =
  | 'gmail-imap'
  | 'yahoo-mail'
  | 'icloud-mail'
  | 'zoho-mail'
  | 'fastmail'
  | 'tencent-exmail'
  | 'aliyun-qiye'
  | 'qq-mail';

/** The settings of a common IMAP/SMTP mail service. Nothing here is enabled until it is added to `mail.providers`. */
export interface MailProviderPreset {
  /** The recommended entry name below `mail.providers`. Connected accounts refer to it, so it never changes. */
  readonly key: MailProviderPresetKey;
  /** An entry of `mail.providers`, ready to use as it is. */
  readonly config: {
    readonly type: 'imap-smtp';
    readonly imap: MailProviderPresetServer;
    readonly smtp: MailProviderPresetServer;
    /** Who saves sent messages: `server` when the service files what it accepts over SMTP, otherwise `client`. */
    readonly sentCopyMode: 'server' | 'client';
  };
}

const preset = (
  key: MailProviderPresetKey,
  imapHost: string,
  smtpHost: string,
  {
    smtp = { port: 465, secure: true },
    sentCopyMode = 'server',
  }: {
    readonly smtp?: Omit<MailProviderPresetServer, 'host'>;
    readonly sentCopyMode?: 'server' | 'client';
  } = {},
): MailProviderPreset => ({
  key,
  config: {
    type: 'imap-smtp',
    imap: { host: imapHost, port: 993, secure: true },
    smtp: { host: smtpHost, ...smtp },
    sentCopyMode,
  },
});

/** The common IMAP/SMTP mail services, in the order the settings page offers them. */
export const MAIL_PROVIDER_PRESETS: readonly MailProviderPreset[] = [
  preset('gmail-imap', 'imap.gmail.com', 'smtp.gmail.com'),
  preset('yahoo-mail', 'imap.mail.yahoo.com', 'smtp.mail.yahoo.com'),
  // iCloud offers SMTP over STARTTLS only, and does not file what it sends in Sent Messages.
  preset('icloud-mail', 'imap.mail.me.com', 'smtp.mail.me.com', {
    smtp: { port: 587, secure: false },
    sentCopyMode: 'client',
  }),
  preset('zoho-mail', 'imap.zoho.com', 'smtp.zoho.com'),
  preset('fastmail', 'imap.fastmail.com', 'smtp.fastmail.com'),
  preset('tencent-exmail', 'imap.exmail.qq.com', 'smtp.exmail.qq.com'),
  preset('aliyun-qiye', 'imap.qiye.aliyun.com', 'smtp.qiye.aliyun.com'),
  preset('qq-mail', 'imap.qq.com', 'smtp.qq.com'),
];

/** The preset an IMAP/SMTP Provider is named after, if any. */
export function findMailProviderPreset(provider: {
  readonly type: string;
  readonly name: string;
}): MailProviderPreset | undefined {
  return provider.type === 'imap-smtp'
    ? MAIL_PROVIDER_PRESETS.find(({ key }) => key === provider.name)
    : undefined;
}
