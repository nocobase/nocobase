import { promises as dns, type LookupAddress } from 'node:dns';
import {
  BlockList,
  connect,
  isIP,
  type LookupFunction,
  type Socket,
} from 'node:net';

import { MailHostNotAllowedError } from './errors.js';

/**
 * How the deployment lets IMAP and SMTP connections leave the server. It comes from the deployment's own `mail.imapSmtp`
 * configuration, never from the runtime-writable Provider settings, and replaces whatever a Provider entry carries.
 */
export interface ImapSmtpConnectionPolicy {
  /** Let a `secure: false` endpoint continue without STARTTLS when the server offers none. Off: STARTTLS is required. */
  readonly allowPlaintext?: boolean;
  /** Host names, IP addresses and CIDR ranges that may be loopback, private or link-local, such as an internal relay. */
  readonly allowedPrivateHosts?: readonly string[];
  /** Resolves a host name to every address it has; the system resolver when absent. */
  readonly resolve?: (hostname: string) => Promise<readonly LookupAddress[]>;
}

/** Addresses no mail server may have unless the deployment allows them: everything that is not the public Internet. */
const DISALLOWED_ADDRESSES = new BlockList();
for (const [address, prefix] of [
  ['0.0.0.0', 8], // "this" network, including 0.0.0.0
  ['10.0.0.0', 8],
  ['100.64.0.0', 10], // carrier-grade NAT
  ['127.0.0.0', 8],
  ['169.254.0.0', 16], // link-local, including cloud metadata 169.254.169.254
  ['172.16.0.0', 12],
  ['192.0.0.0', 24],
  ['192.0.2.0', 24],
  ['192.88.99.0', 24],
  ['192.168.0.0', 16],
  ['198.18.0.0', 15],
  ['198.51.100.0', 24],
  ['203.0.113.0', 24],
  ['224.0.0.0', 4], // multicast
  ['240.0.0.0', 4], // reserved, including 255.255.255.255
] as const)
  DISALLOWED_ADDRESSES.addSubnet(address, prefix, 'ipv4');
for (const [address, prefix] of [
  ['::', 96], // unspecified, loopback and IPv4-compatible addresses
  ['64:ff9b:1::', 48], // local-use NAT64
  ['100::', 64], // discard
  ['2001::', 23], // IETF protocol assignments, including Teredo
  ['2001:db8::', 32],
  ['2002::', 16], // 6to4, which embeds any IPv4 address
  ['fc00::', 7], // unique local
  ['fe80::', 10], // link-local
  ['fec0::', 10], // site-local
  ['ff00::', 8], // multicast
] as const)
  DISALLOWED_ADDRESSES.addSubnet(address, prefix, 'ipv6');

/** `[::1]`, `Mail.Example.COM.` and `fe80::1%eth0` as the address or name they stand for. */
function normalizeHost(host: string): string {
  const bare = host
    .trim()
    .replace(/^\[(.*)\]$/u, '$1')
    .replace(/\.$/u, '')
    .toLowerCase();
  return isIP(bare) === 6 ? bare.replace(/%.*$/u, '') : bare;
}

/** IPv4-mapped (`::ffff:127.0.0.1`) and NAT64 (`64:ff9b::7f00:1`) addresses as the IPv4 address they carry. */
function embeddedIpv4(address: string): string | undefined {
  if (isIP(address) !== 6) return undefined;
  const compressed = new URL(`http://[${address}]`).hostname.slice(1, -1);
  const match = /^(?:::ffff:|64:ff9b::)([0-9a-f]{1,4}):([0-9a-f]{1,4})$/u.exec(
    compressed,
  );
  if (!match) return undefined;
  const high = Number.parseInt(match[1], 16);
  const low = Number.parseInt(match[2], 16);
  return [high >> 8, high & 255, low >> 8, low & 255].join('.');
}

function family(address: string): 'ipv4' | 'ipv6' {
  return isIP(address) === 6 ? 'ipv6' : 'ipv4';
}

function inList(list: BlockList, address: string): boolean {
  const ipv4 = embeddedIpv4(address);
  return (
    list.check(address, family(address)) ||
    (ipv4 !== undefined && list.check(ipv4, 'ipv4'))
  );
}

/** Whether an IP address is outside the public Internet. */
export function isDisallowedAddress(address: string): boolean {
  return inList(DISALLOWED_ADDRESSES, normalizeHost(address));
}

/** Whether an allow-list entry is a host name, an IP address or a CIDR range. */
export function isAllowedPrivateHostEntry(entry: string): boolean {
  const [address, prefix, extra] = normalizeHost(entry).split('/');
  if (extra !== undefined) return false;
  if (prefix === undefined)
    return (
      isIP(address) !== 0 ||
      /^(?=.{1,253}$)(?:[a-z0-9_](?:[a-z0-9_-]{0,61}[a-z0-9])?\.)*[a-z0-9_](?:[a-z0-9_-]{0,61}[a-z0-9])?$/u.test(
        address,
      )
    );
  const max = isIP(address) === 4 ? 32 : isIP(address) === 6 ? 128 : 0;
  return max > 0 && /^\d{1,3}$/u.test(prefix) && Number(prefix) <= max;
}

interface AllowList {
  readonly names: ReadonlySet<string>;
  readonly addresses: BlockList;
}

function allowList(entries: readonly string[] = []): AllowList {
  const names = new Set<string>();
  const addresses = new BlockList();
  for (const entry of entries) {
    if (typeof entry !== 'string' || !isAllowedPrivateHostEntry(entry))
      continue;
    const [address, prefix] = normalizeHost(entry).split('/');
    if (prefix !== undefined)
      addresses.addSubnet(address, Number(prefix), family(address));
    else if (isIP(address)) addresses.addAddress(address, family(address));
    else names.add(address);
  }
  return { names, addresses };
}

function allowed(address: string, list: AllowList): boolean {
  return !isDisallowedAddress(address) || inList(list.addresses, address);
}

/**
 * Whether a host can be accepted before anything is resolved: false only for an IP address, or `localhost`, outside the
 * public Internet that the allow-list does not name. Connecting checks every resolved address again.
 */
export function isAllowedLiteralHost(
  host: string,
  allowedPrivateHosts?: readonly string[],
): boolean {
  const name = normalizeHost(host);
  const list = allowList(allowedPrivateHosts);
  if (list.names.has(name)) return true;
  if (name === 'localhost' || name.endsWith('.localhost')) return false;
  return isIP(name) === 0 || allowed(name, list);
}

/** Throws the generic refusal for an IP address the policy does not allow; host names wait for their resolution. */
export function assertAllowedLiteralHost(
  host: string,
  policy: ImapSmtpConnectionPolicy | undefined,
): void {
  if (!isAllowedLiteralHost(host, policy?.allowedPrivateHosts))
    throw new MailHostNotAllowedError();
}

async function systemResolve(
  hostname: string,
): Promise<readonly LookupAddress[]> {
  return dns.lookup(hostname, { all: true, order: 'verbatim' });
}

/**
 * Resolves a host once and returns every address only when each of them is allowed. A name with a single private
 * address among public ones is refused as a whole, so a connection can never land on the private one.
 */
export async function resolveAllowedAddresses(
  host: string,
  policy: ImapSmtpConnectionPolicy | undefined,
): Promise<readonly LookupAddress[]> {
  const name = normalizeHost(host);
  const list = allowList(policy?.allowedPrivateHosts);
  if (isIP(name)) {
    if (!allowed(name, list)) throw new MailHostNotAllowedError();
    return [{ address: name, family: isIP(name) }];
  }
  const addresses = await (policy?.resolve ?? systemResolve)(name);
  if (!addresses.length)
    throw Object.assign(new Error(`No address found for ${name}.`), {
      code: 'ENOTFOUND',
    });
  if (
    !list.names.has(name) &&
    addresses.some(({ address }) => !allowed(address, list))
  )
    throw new MailHostNotAllowedError();
  return addresses;
}

/**
 * A `lookup` for `net.connect` and `tls.connect` that resolves the host itself, refuses it unless every address is
 * allowed, and hands the socket exactly the addresses it checked. The socket keeps the host name, so TLS presents and
 * verifies it as the server name, and no second resolution can point the connection elsewhere.
 */
export function allowedAddressLookup(
  policy: ImapSmtpConnectionPolicy | undefined,
): LookupFunction {
  return (hostname, options, callback) => {
    resolveAllowedAddresses(hostname, policy).then(
      (addresses) => {
        const wanted =
          options.family === 4 || options.family === 'IPv4'
            ? 4
            : options.family === 6 || options.family === 'IPv6'
              ? 6
              : 0;
        const matching = wanted
          ? addresses.filter((address) => address.family === wanted)
          : addresses;
        if (!matching.length) {
          callback(
            Object.assign(new Error(`No address found for ${hostname}.`), {
              code: 'ENOTFOUND',
            }),
            '',
          );
          return;
        }
        if (options.all) callback(null, [...matching]);
        else callback(null, matching[0].address, matching[0].family);
      },
      (error: NodeJS.ErrnoException) => callback(error, ''),
    );
  };
}

/** Opens a plain TCP connection to an allowed address of the endpoint, within the connection timeout. */
export function connectAllowedSocket(
  endpoint: { readonly host: string; readonly port: number },
  policy: ImapSmtpConnectionPolicy | undefined,
  timeoutMs: number,
): Promise<Socket> {
  return new Promise((resolve, reject) => {
    // Throwing in the executor rejects the promise with the refusal.
    assertAllowedLiteralHost(endpoint.host, policy);
    const socket = connect({
      host: endpoint.host,
      port: endpoint.port,
      lookup: allowedAddressLookup(policy),
    });
    const timer = setTimeout(() => {
      socket.destroy();
      reject(
        Object.assign(new Error('Connection timeout.'), { code: 'ETIMEDOUT' }),
      );
    }, timeoutMs);
    socket.once('connect', () => {
      clearTimeout(timer);
      socket.removeListener('error', onError);
      resolve(socket);
    });
    const onError = (error: Error): void => {
      clearTimeout(timer);
      socket.destroy();
      reject(error);
    };
    socket.once('error', onError);
  });
}
