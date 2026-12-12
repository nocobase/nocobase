import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { createServer, type Socket } from 'node:net';
import { tmpdir } from 'node:os';
import path from 'node:path';
import {
  getCACertificates,
  setDefaultCACertificates,
  TLSSocket,
} from 'node:tls';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createSmtpTransport } from '../src/index.js';

const cleanups: Array<() => Promise<void>> = [];
afterEach(async () => {
  await Promise.all(cleanups.splice(0).map((close) => close()));
});

async function receiver(
  stall: boolean | ((message: string) => boolean) = false,
  rejectRecipient = false,
  dropAfterData = false,
) {
  const sockets = new Set<Socket>();
  const messages: string[] = [];
  /** Replies the server holds back for stalled messages, sent when a test calls them. */
  const held: Array<{ readonly message: string; readonly reply: () => void }> =
    [];
  let connections = 0;
  const server = createServer((socket) => {
    connections += 1;
    sockets.add(socket);
    socket.on('close', () => sockets.delete(socket));
    socket.write('220 local.test ESMTP\r\n');
    let input = '';
    let data = false;
    let message = '';
    socket.on('data', (chunk) => {
      input += chunk.toString();
      while (input.includes('\r\n')) {
        const end = input.indexOf('\r\n');
        const line = input.slice(0, end);
        input = input.slice(end + 2);
        if (data && line !== '.') {
          message += `${line}\r\n`;
          continue;
        }
        if (data) {
          data = false;
          messages.push(message);
          if (dropAfterData) socket.destroy();
          else if (typeof stall === 'function' ? stall(message) : stall)
            held.push({
              message,
              reply: () => socket.write('250 queued\r\n'),
            });
          else socket.write('250 queued\r\n');
        } else if (line.startsWith('EHLO'))
          socket.write('250-local.test\r\n250 PIPELINING\r\n');
        // Nodemailer can pipeline DATA after RCPT; a rejected envelope must not accept message data.
        else if (line === 'DATA' && rejectRecipient)
          socket.write('503 no accepted recipients\r\n');
        else if (line === 'DATA') {
          data = true;
          message = '';
          socket.write('354 send data\r\n');
        } else if (rejectRecipient && line.startsWith('RCPT TO:'))
          socket.write('550 synthetic refusal\r\n');
        else if (line === 'QUIT') socket.end('221 bye\r\n');
        else socket.write('250 ok\r\n');
      }
    });
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('No SMTP port.');
  cleanups.push(async () => {
    for (const socket of sockets) socket.destroy();
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });
  return {
    port: address.port,
    messages,
    held,
    sockets,
    connections: () => connections,
  };
}

it('submits a real local SMTP message and closes its socket', async () => {
  const smtp = await receiver();
  const transport = createSmtpTransport({
    provider: 'smtp',
    host: '127.0.0.1',
    port: smtp.port,
    from: 'sender@example.test',
  });
  const result = await transport.send({
    to: 'recipient@example.test',
    subject: 'Synthetic message',
    text: 'Synthetic text',
  });
  expect(result.status).toBe('accepted');
  expect(smtp.messages).toHaveLength(1);
  expect(smtp.messages[0]).toContain('Synthetic text');
  await transport.close();
});

const config = (port: number) =>
  ({
    provider: 'smtp',
    host: '127.0.0.1',
    port,
    from: 'sender@example.test',
  }) as const;

it('ends a stalled DATA operation after cancellation and reports an unknown submission', async () => {
  const smtp = await receiver(true);
  const transport = createSmtpTransport(config(smtp.port));
  const cancel = new AbortController();
  const completion = transport.send(
    {
      to: 'recipient@example.test',
      subject: 'Synthetic message',
      text: 'Synthetic text',
    },
    { signal: cancel.signal },
  );
  await vi.waitFor(() => expect(smtp.messages).toHaveLength(1));
  cancel.abort();
  expect(await completion).toMatchObject({
    status: 'submission_unknown',
    error: { category: 'timeout', code: 'EABORT' },
  });
  await vi.waitFor(() => expect(smtp.sockets.size).toBe(0));
  expect(smtp.connections()).toBe(1);
  expect(smtp.messages).toHaveLength(1);
  await transport.close();
});

it('reuses one connection for consecutive submissions and releases it on close', async () => {
  const smtp = await receiver();
  const transport = createSmtpTransport(config(smtp.port));
  for (let i = 0; i < 3; i++)
    expect(
      (
        await transport.send({
          to: 'recipient@example.test',
          subject: `Message ${i}`,
          text: 'Synthetic',
        })
      ).status,
    ).toBe('accepted');
  expect(smtp.messages).toHaveLength(3);
  expect(smtp.connections()).toBe(1);
  expect(smtp.sockets.size).toBe(1);
  await transport.close();
  await vi.waitFor(() => expect(smtp.sockets.size).toBe(0));
  expect(
    (await transport.send({ to: 'recipient@example.test', subject: 'Closed' }))
      .status,
  ).toBe('failed');
  expect(smtp.connections()).toBe(1);
});

it('cancels one stalled submission while a parallel one on another connection is accepted', async () => {
  // The server holds back the reply to every message until the test releases it.
  const smtp = await receiver(() => true);
  const transport = createSmtpTransport(config(smtp.port));
  try {
    const cancel = new AbortController();
    const stalled = transport.send(
      { to: 'recipient@example.test', subject: 'Stalled', text: 'Synthetic' },
      { signal: cancel.signal },
    );
    const other = transport.send({
      to: 'recipient@example.test',
      subject: 'Other',
      text: 'Synthetic',
    });
    // Both messages are being delivered, each over its own connection, before one is cancelled.
    await vi.waitFor(() => expect(smtp.held).toHaveLength(2));
    expect(smtp.sockets.size).toBe(2);
    cancel.abort();
    expect((await stalled).status).toBe('submission_unknown');
    await vi.waitFor(() => expect(smtp.sockets.size).toBe(1));
    smtp.held.find(({ message }) => message.includes('Other'))!.reply();
    expect((await other).status).toBe('accepted');
    smtp.held.length = 0;
    // The next submission reuses the surviving connection; the cancelled one is never resubmitted.
    const after = transport.send({
      to: 'recipient@example.test',
      subject: 'After',
      text: 'Synthetic',
    });
    await vi.waitFor(() => expect(smtp.held).toHaveLength(1));
    smtp.held[0]!.reply();
    expect((await after).status).toBe('accepted');
    expect(smtp.messages.filter((m) => m.includes('Stalled'))).toHaveLength(1);
    expect(smtp.connections()).toBe(2);
  } finally {
    await transport.close();
  }
  await vi.waitFor(() => expect(smtp.sockets.size).toBe(0));
});

it('does not resubmit a message when the connection breaks after its data', async () => {
  const smtp = await receiver(false, false, true);
  const transport = createSmtpTransport(config(smtp.port));
  try {
    expect(
      (
        await transport.send({
          to: 'recipient@example.test',
          subject: 'Dropped',
          text: 'Synthetic',
        })
      ).status,
    ).toBe('submission_unknown');
    expect(smtp.messages).toHaveLength(1);
    expect(smtp.connections()).toBe(1);
  } finally {
    await transport.close();
  }
});

it('retries a refused connection, which Nodemailer reports as ESOCKET with the system error kept aside', async () => {
  const closed = createServer();
  await new Promise<void>((resolve) => closed.listen(0, '127.0.0.1', resolve));
  const address = closed.address();
  if (!address || typeof address === 'string') throw new Error('No port.');
  await new Promise<void>((resolve) => closed.close(() => resolve()));
  const transport = createSmtpTransport(config(address.port));
  try {
    expect(
      await transport.send({ to: 'recipient@example.test', subject: 'S' }),
    ).toMatchObject({
      status: 'failed',
      disposition: 'same_provider',
      error: { category: 'network', code: 'ESOCKET' },
    });
  } finally {
    await transport.close();
  }
});

it('retries a host name that does not resolve', async () => {
  const transport = createSmtpTransport({
    ...config(25),
    host: 'smtp.nonexistent.invalid',
  });
  try {
    expect(
      await transport.send({ to: 'recipient@example.test', subject: 'S' }),
    ).toMatchObject({
      status: 'failed',
      disposition: 'same_provider',
      error: { category: 'network', code: 'EDNS' },
    });
  } finally {
    await transport.close();
  }
});

/**
 * A self-signed certificate for `127.0.0.1`, made in a temporary directory for this file's TLS tests, so no key is kept
 * in the repository.
 */
let tlsCredentials: { readonly key: string; readonly cert: string } | undefined;
function tlsFixture(): { readonly key: string; readonly cert: string } {
  if (tlsCredentials) return tlsCredentials;
  const directory = mkdtempSync(path.join(tmpdir(), 'mailer-tls-'));
  try {
    const key = path.join(directory, 'key.pem');
    const cert = path.join(directory, 'cert.pem');
    execFileSync(
      'openssl',
      [
        'req',
        '-x509',
        '-newkey',
        'ec',
        '-pkeyopt',
        'ec_paramgen_curve:prime256v1',
        '-nodes',
        '-keyout',
        key,
        '-out',
        cert,
        '-days',
        '1',
        '-subj',
        '/CN=127.0.0.1',
        '-addext',
        'subjectAltName=IP:127.0.0.1',
      ],
      { stdio: 'ignore' },
    );
    tlsCredentials = {
      key: readFileSync(key, 'utf8'),
      cert: readFileSync(cert, 'utf8'),
    };
    return tlsCredentials;
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

/**
 * An implicit TLS receiver. With `corruptReply`, it accepts the whole message and then sends its `250` reply as a TLS
 * record the client cannot decrypt.
 */
async function tlsReceiver(corruptReply: boolean) {
  const messages: string[] = [];
  const raws = new Set<Socket>();
  const server = createServer((raw) => {
    raws.add(raw);
    raw.on('close', () => raws.delete(raw));
    raw.on('error', () => undefined);
    const socket = new TLSSocket(raw, {
      isServer: true,
      key: tlsFixture().key,
      cert: tlsFixture().cert,
    });
    socket.on('error', () => undefined);
    socket.write('220 local.test ESMTP\r\n');
    let input = '';
    let data = false;
    let message = '';
    socket.on('data', (chunk) => {
      input += chunk.toString();
      while (input.includes('\r\n')) {
        const end = input.indexOf('\r\n');
        const line = input.slice(0, end);
        input = input.slice(end + 2);
        if (data && line !== '.') message += `${line}\r\n`;
        else if (data) {
          data = false;
          messages.push(message);
          // An application data record of the right shape whose content does not decrypt.
          if (corruptReply)
            raw.write(
              Buffer.concat([
                Buffer.from([0x17, 0x03, 0x03, 0x00, 0x20]),
                Buffer.alloc(32, 7),
              ]),
            );
          else socket.write('250 queued\r\n');
        } else if (line.startsWith('EHLO')) socket.write('250 local.test\r\n');
        else if (line === 'DATA') {
          data = true;
          message = '';
          socket.write('354 send data\r\n');
        } else if (line === 'QUIT') socket.end('221 bye\r\n');
        else socket.write('250 ok\r\n');
      }
    });
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('No port.');
  cleanups.push(async () => {
    for (const raw of raws) raw.destroy();
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });
  return { port: address.port, messages };
}

describe('SMTP over TLS', () => {
  const trusted = getCACertificates('default');
  afterEach(() => setDefaultCACertificates(trusted));

  it('retries a certificate the client does not trust, which fails before any message data', async () => {
    const smtp = await tlsReceiver(false);
    const transport = createSmtpTransport({
      ...config(smtp.port),
      secure: true,
    });
    try {
      expect(
        await transport.send({ to: 'recipient@example.test', subject: 'S' }),
      ).toMatchObject({
        status: 'failed',
        disposition: 'same_provider',
        error: { category: 'network', code: 'ESOCKET' },
      });
      expect(smtp.messages).toHaveLength(0);
    } finally {
      await transport.close();
    }
  });

  it('accepts a message over TLS', async () => {
    setDefaultCACertificates([...trusted, tlsFixture().cert]);
    const smtp = await tlsReceiver(false);
    const transport = createSmtpTransport({
      ...config(smtp.port),
      secure: true,
    });
    try {
      expect(
        (await transport.send({ to: 'recipient@example.test', subject: 'S' }))
          .status,
      ).toBe('accepted');
    } finally {
      await transport.close();
    }
  });

  it('never retries a message whose 250 reply arrives in a broken TLS record after the server took it', async () => {
    setDefaultCACertificates([...trusted, tlsFixture().cert]);
    const smtp = await tlsReceiver(true);
    const transport = createSmtpTransport({
      ...config(smtp.port),
      secure: true,
    });
    try {
      const result = await transport.send({
        to: 'recipient@example.test',
        subject: 'S',
        text: 'Synthetic text',
      });
      expect(result).toMatchObject({
        status: 'submission_unknown',
        error: { code: 'ESOCKET' },
      });
      expect(result).not.toHaveProperty('disposition');
      expect(smtp.messages).toHaveLength(1);
      expect(smtp.messages[0]).toContain('Synthetic text');
    } finally {
      await transport.close();
    }
  });
});

it('does not retry an SMTP provider refusal', async () => {
  const smtp = await receiver(false, true);
  const transport = createSmtpTransport(config(smtp.port));
  try {
    expect(
      await transport.send({
        to: 'recipient@example.test',
        subject: 'Synthetic',
      }),
    ).toMatchObject({
      status: 'failed',
      disposition: 'never',
      error: { category: 'recipient', code: 'EENVELOPE', responseCode: 550 },
    });
    expect(smtp.messages).toHaveLength(0);
    expect(smtp.connections()).toBe(1);
  } finally {
    await transport.close();
  }
});

it('cancels a stalled SMTP submission on close and never resubmits it', async () => {
  const smtp = await receiver(true);
  const transport = createSmtpTransport(config(smtp.port));
  const sending = transport.send({
    to: 'recipient@example.test',
    subject: 'Synthetic',
  });
  await vi.waitFor(() => expect(smtp.messages).toHaveLength(1));
  const closing = transport.close();
  expect(transport.close()).toBe(closing);
  await closing;
  expect((await sending).status).toBe('submission_unknown');
  await vi.waitFor(() => expect(smtp.sockets.size).toBe(0));
  expect(smtp.messages).toHaveLength(1);
  expect(smtp.connections()).toBe(1);
  expect(
    (
      await transport.send({
        to: 'recipient@example.test',
        subject: 'After close',
      })
    ).status,
  ).toBe('failed');
  expect(smtp.connections()).toBe(1);
});

it('delivers more than four concurrent submissions by queueing them', async () => {
  const smtp = await receiver();
  const transport = createSmtpTransport(config(smtp.port));
  try {
    const results = await Promise.all(
      Array.from({ length: 9 }, (_, i) =>
        transport.send({
          to: 'recipient@example.test',
          subject: `Message ${i}`,
          text: 'Synthetic',
        }),
      ),
    );
    expect(results.map((result) => result.status)).toEqual(
      Array.from({ length: 9 }, () => 'accepted'),
    );
    expect(smtp.messages).toHaveLength(9);
    // The pool keeps one connection per concurrent submission and reuses them.
    expect(smtp.connections()).toBe(4);
  } finally {
    await transport.close();
  }
});
