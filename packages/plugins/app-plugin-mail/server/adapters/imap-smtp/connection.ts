import { MailConnectionError } from '../../connection-diagnostics.js';
import { ImapFlow, type ImapFlowOptions } from 'imapflow';
import nodemailer, { type Transporter } from 'nodemailer';

import type {
  ImapSmtpEndpointConfig,
  ImapSmtpMailProviderConfig,
} from './config.js';
import type { ImapSmtpCredential } from './types.js';
import {
  CONNECTION_TIMEOUT_MS,
  SOCKET_TIMEOUT_MS,
  MAX_IMAP_BODY_BYTES,
} from './constants.js';
import {
  allowedAddressLookup,
  assertAllowedLiteralHost,
  connectAllowedSocket,
  type ImapSmtpConnectionPolicy,
} from './destination.js';

export function validateConfig(config: ImapSmtpMailProviderConfig): void {
  validateEndpoint(config.imap, 'IMAP');
  validateEndpoint(config.smtp, 'SMTP');
  if (
    config.sentCopyMode !== undefined &&
    !['server', 'client'].includes(config.sentCopyMode)
  ) {
    throw new Error('SMTP sentCopyMode must be server or client.');
  }
}

function validateEndpoint(
  endpoint: ImapSmtpEndpointConfig,
  label: string,
): void {
  if (!endpoint.host.trim()) throw new Error(`${label} host is required.`);
  if (
    !Number.isInteger(endpoint.port) ||
    endpoint.port < 1 ||
    endpoint.port > 65_535
  ) {
    throw new Error(`${label} port must be an integer between 1 and 65535.`);
  }
}

export async function verifyConnections(
  config: ImapSmtpMailProviderConfig,
  credential: ImapSmtpCredential,
): Promise<void> {
  const imap = createImapClient(config.imap, credential);
  const smtp = createSmtpTransport(config.smtp, credential);
  try {
    let startedAt = Date.now();
    try {
      await imap.connect();
    } catch (cause) {
      throw new MailConnectionError('imap', cause, Date.now() - startedAt);
    }
    startedAt = Date.now();
    try {
      await smtp.verify();
    } catch (cause) {
      throw new MailConnectionError('smtp', cause, Date.now() - startedAt);
    }
  } finally {
    try {
      await imap.logout();
    } catch {
      imap.close();
    }
    smtp.close();
  }
}

/**
 * Whether a `secure: false` endpoint must upgrade with STARTTLS. Only the deployment can let it continue in plaintext;
 * otherwise an attacker who strips STARTTLS from the server's capabilities would receive the password in the clear.
 */
export function requiresStartTls(endpoint: ImapSmtpEndpointConfig): boolean {
  return !endpoint.secure && endpoint.policy?.allowPlaintext !== true;
}

/**
 * Refuses a disallowed IP address when connecting. A host name is resolved and checked by the socket's own lookup,
 * which connects to exactly the addresses it checked.
 */
class AllowedHostImapFlow extends ImapFlow {
  public constructor(
    options: ImapFlowOptions,
    private readonly endpointHost: string,
    private readonly connectionPolicy: ImapSmtpConnectionPolicy | undefined,
  ) {
    super(options);
  }

  public override async connect(): Promise<void> {
    assertAllowedLiteralHost(this.endpointHost, this.connectionPolicy);
    return super.connect();
  }
}

export function createImapClient(
  endpoint: ImapSmtpEndpointConfig,
  credential: ImapSmtpCredential,
  idle = false,
): ImapFlow {
  const client = new AllowedHostImapFlow(
    {
      host: endpoint.host,
      port: endpoint.port,
      secure: endpoint.secure,
      ...(requiresStartTls(endpoint) ? { doSTARTTLS: true } : {}),
      auth: { user: credential.username, pass: credential.password },
      logger: false,
      // Reject oversized server literals before the IMAP parser allocates them.
      maxLiteralSize: MAX_IMAP_BODY_BYTES + 1,
      maxLineLength: 256 * 1024,
      maxResponseSize: 2 * MAX_IMAP_BODY_BYTES,
      connectionTimeout: CONNECTION_TIMEOUT_MS,
      greetingTimeout: CONNECTION_TIMEOUT_MS,
      // IDLE must stay quiet for 25 minutes without the normal one-minute NOOP.
      socketTimeout: idle ? 26 * 60_000 : SOCKET_TIMEOUT_MS,
      ...(idle ? { maxIdleTime: 25 * 60_000, disableAutoIdle: true } : {}),
      tls: {
        rejectUnauthorized: endpoint.rejectUnauthorized ?? true,
        // The socket keeps the host name, so TLS presents and verifies it as the server name.
        lookup: allowedAddressLookup(endpoint.policy),
      },
    },
    endpoint.host,
    endpoint.policy,
  );
  // Protocol limit failures emit an error after connect. Closing rejects pending
  // commands; consuming the event prevents an unhandled EventEmitter exception.
  client.on('error', () => client.close());
  return client;
}

export function createSmtpTransport(
  endpoint: ImapSmtpEndpointConfig,
  credential: ImapSmtpCredential,
): Transporter {
  return nodemailer.createTransport({
    host: endpoint.host,
    port: endpoint.port,
    secure: endpoint.secure,
    ...(requiresStartTls(endpoint) ? { requireTLS: true } : {}),
    // Nodemailer resolves host names itself; this socket goes only to addresses the policy allows. The transport
    // keeps the host name, which TLS presents and verifies as the server name.
    getSocket(_options, callback) {
      connectAllowedSocket(
        endpoint,
        endpoint.policy,
        CONNECTION_TIMEOUT_MS,
      ).then(
        (connection) => callback(null, { connection }),
        (error: Error) => callback(error),
      );
    },
    auth: { user: credential.username, pass: credential.password },
    connectionTimeout: CONNECTION_TIMEOUT_MS,
    greetingTimeout: CONNECTION_TIMEOUT_MS,
    socketTimeout: SOCKET_TIMEOUT_MS,
    dnsTimeout: CONNECTION_TIMEOUT_MS,
    tls: { rejectUnauthorized: endpoint.rejectUnauthorized ?? true },
  });
}
