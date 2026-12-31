import type { AuthenticatorEntry } from './types.js';

/**
 * The secrets of `next` that whoever changes an authenticator did not enter, and that would reach a server they were
 * not entered for. Such a secret has to be entered again: otherwise somebody who may change an address, but not read
 * the secret, could have it sent to a server of their own.
 *
 * A secret is kept only as `known` has it: an entry with the same secret that already names every server `next` does.
 */
export function secretsToEnterAgain({
  next,
  entered,
  known,
  testing = false,
  secrets,
}: {
  /** The entry as it would be in effect, the environment included. */
  readonly next: AuthenticatorEntry;
  readonly testing?: boolean;
  /** What the request itself brings; an environment variable may still win over it. */
  readonly entered: Readonly<Record<string, unknown>>;
  /** The entry as it is saved, and as the deployment defines it. */
  readonly known: readonly (AuthenticatorEntry | undefined)[];
  /** The paths of the type's secrets. */
  readonly secrets: readonly string[];
}): readonly string[] {
  const servers = [...serversOf(next, secrets)];
  return secrets.filter((path) => {
    const secret = valueAt(next, path);
    if (secret === undefined || secret === null || secret === '') return false;
    if (valueAt(entered, path) === secret) return false;
    return !known.some(
      (entry) =>
        entry &&
        valueAt(entry, path) === secret &&
        // Saving a different discovery document would make its token origin trusted on the next test.
        (testing ||
          next.type !== 'oidc' ||
          !next.discoveryUrl ||
          next.discoveryUrl === entry.discoveryUrl) &&
        servers.every((server) => serversOf(entry, secrets).has(server)),
    );
  });
}

/** The scheme, host and port of every address in an entry, whatever its field is called. */
function serversOf(
  entry: AuthenticatorEntry,
  secrets: readonly string[],
): Set<string> {
  const servers = new Set<string>();
  const visit = (value: unknown, path: string): void => {
    if (secrets.includes(path)) return;
    if (typeof value === 'string') {
      // Parsed as a request would, so a spelling such as `https:host` counts as well.
      const url = URL.canParse(value) ? new URL(value) : undefined;
      if (url?.host) {
        const origin = `${url.protocol}//${url.host}`;
        servers.add(origin);
        // A label, scope or browser-facing URL cannot authorize a destination for the client secret.
        if (
          entry.type === 'oidc' &&
          (path === 'tokenUrl' || path === 'discoveryUrl')
        )
          servers.add('oidc:' + origin);
      }
    } else if (typeof value === 'object' && value !== null)
      for (const [key, child] of Object.entries(value))
        visit(child, path ? `${path}.${key}` : key);
  };
  visit(entry, '');
  return servers;
}

export function valueAt(value: unknown, path: string): unknown {
  return path
    .split('.')
    .reduce<unknown>(
      (level, key) =>
        typeof level === 'object' && level !== null && Object.hasOwn(level, key)
          ? Reflect.get(level, key)
          : undefined,
      value,
    );
}
