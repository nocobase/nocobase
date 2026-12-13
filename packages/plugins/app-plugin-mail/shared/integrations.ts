/**
 * The card under System settings › Integrations each built-in kind of mail service is set up on, by its `type`: the
 * service its credentials come from, or IMAP / SMTP, which no vendor owns.
 */
export const MAIL_INTEGRATION_CARDS: {
  readonly gmail: 'google';
  readonly microsoft: 'microsoft';
  readonly 'imap-smtp': 'imap-smtp';
} = {
  gmail: 'google',
  microsoft: 'microsoft',
  'imap-smtp': 'imap-smtp',
};

/** The purpose the Integrations page tags mail services with, and narrows its cards to with `?purpose=`. */
export const MAIL_INTEGRATION_PURPOSE = 'mail';
