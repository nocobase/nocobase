import { connect, isIP } from 'node:net';
import { lookup as dnsLookup } from 'node:dns/promises';
import { BlockList } from 'node:net';

/** Addresses Main never connects to on a user's or a Daemon's behalf: unspecified, link-local and cloud metadata services. */
const forbidden = new BlockList();
forbidden.addSubnet('0.0.0.0', 8, 'ipv4');
forbidden.addSubnet('169.254.0.0', 16, 'ipv4');
// Alibaba Cloud's metadata service sits outside the link-local range.
forbidden.addAddress('100.100.100.200', 'ipv4');
forbidden.addAddress('::', 'ipv6');
forbidden.addSubnet('fe80::', 10, 'ipv6');
// AWS's IPv6 metadata service.
forbidden.addAddress('fd00:ec2::254', 'ipv6');
const loopback = new BlockList();
loopback.addSubnet('127.0.0.0', 8, 'ipv4');
loopback.addAddress('::1', 'ipv6');

/** How Main treats one IP address given by a user or a Daemon; anything that is not an IP address is forbidden. */
export function classifyAddress(
  address: string,
): 'forbidden' | 'loopback' | 'allowed' {
  const family = isIP(address);
  if (!family) return 'forbidden';
  // An IPv4 address written as IPv6 (`::ffff:127.0.0.1`) is judged as the IPv4 address it reaches.
  const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(address)?.[1];
  const [ip, type] = mapped
    ? [mapped, 'ipv4' as const]
    : [address, family === 6 ? ('ipv6' as const) : ('ipv4' as const)];
  if (forbidden.check(ip, type)) return 'forbidden';
  if (loopback.check(ip, type)) return 'loopback';
  return 'allowed';
}

/** Whether a host name names this machine whatever it resolves to. */
export function isLocalHostName(host: string): boolean {
  const name = host.toLowerCase().replace(/\.$/u, '');
  return name === 'localhost' || name.endsWith('.localhost');
}

export interface DatabaseCheckView {
  reachable: boolean;
  /** Time to connect, in milliseconds; null when it did not connect. */
  latencyMs: number | null;
  errorCode:
    | 'TIMEOUT'
    | 'CONNECTION_REFUSED'
    | 'HOST_NOT_FOUND'
    | 'HOST_UNREACHABLE'
    | 'CONNECTION_FAILED'
    /** The address is a metadata service, link-local, unspecified, or a loopback the caller may not check. */
    | 'TARGET_NOT_ALLOWED'
    /** The node cannot check connections itself, and a check from Main would not answer for it. */
    | 'UNSUPPORTED'
    | null;
}
const CODES: Readonly<Record<string, DatabaseCheckView['errorCode']>> = {
  ECONNREFUSED: 'CONNECTION_REFUSED',
  ENOTFOUND: 'HOST_NOT_FOUND',
  EAI_AGAIN: 'HOST_NOT_FOUND',
  ENODATA: 'HOST_NOT_FOUND',
  EHOSTUNREACH: 'HOST_UNREACHABLE',
  ENETUNREACH: 'HOST_UNREACHABLE',
};

export interface DatabaseCheckOptions {
  /** Whether the loopback interface of this machine may be checked. */
  allowLoopback?: boolean;
  timeoutMs?: number;
  /** Resolves a host name; replaced in tests. */
  lookup?: (host: string) => Promise<{ address: string }[]>;
}

/**
 * Whether a database server accepts connections at an address, measured from where the instance will run. It opens and
 * closes a TCP connection and sends nothing, so it needs no driver and no credentials; signing in is still checked when
 * the instance first starts.
 *
 * The check runs from the selected node, so it refuses addresses that would turn it into a probe of that machine's
 * surroundings: metadata services and link-local or unspecified addresses always, the loopback interface unless allowed.
 * Every address a name resolves to is judged, and the connection goes to the judged address, never to a second lookup.
 */
export async function checkDatabaseReachable(
  target: { host: string; port: number },
  options: DatabaseCheckOptions = {},
): Promise<DatabaseCheckView> {
  const {
    allowLoopback = false,
    timeoutMs = 5000,
    lookup = (host) => dnsLookup(host, { all: true, verbatim: true }),
  } = options;
  const host = target.host.replace(/^\[(.*)\]$/, '$1');
  let addresses: string[];
  try {
    addresses = isIP(host)
      ? [host]
      : (await lookup(host)).map((entry) => entry.address);
  } catch (error) {
    return {
      reachable: false,
      latencyMs: null,
      errorCode:
        CODES[(error as NodeJS.ErrnoException).code ?? ''] ?? 'HOST_NOT_FOUND',
    };
  }
  if (!addresses.length)
    return { reachable: false, latencyMs: null, errorCode: 'HOST_NOT_FOUND' };
  if (
    addresses.some((address) => {
      const kind = classifyAddress(address);
      return kind === 'forbidden' || (kind === 'loopback' && !allowLoopback);
    })
  )
    return {
      reachable: false,
      latencyMs: null,
      errorCode: 'TARGET_NOT_ALLOWED',
    };
  const started = Date.now();
  return new Promise((resolve) => {
    const socket = connect({ host: addresses[0], port: target.port });
    const finish = (view: DatabaseCheckView) => {
      socket.destroy();
      resolve(view);
    };
    socket.setTimeout(timeoutMs, () =>
      finish({ reachable: false, latencyMs: null, errorCode: 'TIMEOUT' }),
    );
    socket.once('connect', () =>
      finish({
        reachable: true,
        latencyMs: Date.now() - started,
        errorCode: null,
      }),
    );
    socket.once('error', (error: NodeJS.ErrnoException) =>
      finish({
        reachable: false,
        latencyMs: null,
        errorCode: CODES[error.code ?? ''] ?? 'CONNECTION_FAILED',
      }),
    );
  });
}
