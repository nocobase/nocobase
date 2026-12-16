import { sensitiveParameterName } from '@nocobase/secrets';

export interface AuditRedactRules {
  /** Field names matched at any depth, ignoring case. */
  readonly fields?: readonly string[];
  /** Dotted paths relative to the object being redacted, ignoring case. */
  readonly paths?: readonly string[];
}

export function validateAuditRedactRules(
  value: unknown,
  error: (path: string, message: string) => void,
): void {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    error('', 'must be a mapping.');
    return;
  }
  for (const [key, rules] of Object.entries(value)) {
    if (key !== 'fields' && key !== 'paths') {
      error(key, 'is not an audit redaction setting.');
      continue;
    }
    if (rules === undefined) continue;
    if (
      !Array.isArray(rules) ||
      Array.from(rules).some(
        (rule: unknown) => typeof rule !== 'string' || !rule.trim(),
      )
    )
      error(key, 'must be an array of non-blank strings.');
  }
}

export function copyAuditRedactRules(
  rules: AuditRedactRules,
): AuditRedactRules {
  validateAuditRedactRules(rules, (path, message) => {
    throw new TypeError(`redact${path ? `.${path}` : ''} ${message}`);
  });
  return Object.freeze({
    fields: rules.fields && Object.freeze([...rules.fields]),
    paths: rules.paths && Object.freeze([...rules.paths]),
  });
}

/** Combine rules from several levels; every listed field and path stays redacted. */
export function mergeAuditRedactRules(
  ...levels: readonly (AuditRedactRules | undefined)[]
): AuditRedactRules | undefined {
  const present = levels.filter((rules) => rules !== undefined);
  if (present.length <= 1) return present[0];
  const union = (values: readonly (readonly string[] | undefined)[]) => {
    const merged = [...new Set(values.flatMap((value) => value ?? []))];
    return merged.length ? merged : undefined;
  };
  return {
    fields: union(present.map(({ fields }) => fields)),
    paths: union(present.map(({ paths }) => paths)),
  };
}

const rawLimit = 256 * 1024;
const snapshotLimit = 16 * 1024;
// A JSON stream may never finish. Collection must not hold the HTTP response open indefinitely.
const snapshotReadTimeout = 1000;
const masked = '******';
const arrayIndexSegment = /^(?:0|[1-9]\d*)(?:\.|$)/u;
/** A dedicated marker, so a business object's own `truncated` field is never mistaken for it. */
const truncated = Object.freeze({ $auditTruncated: true });
// Unlike query parameters, snapshot fields often name a permission set's key or an order's state.
const auditedBusinessNames = new Set(['key', 'state']);
const credentialKey = /(?:access|signing)[-_ ]?key/iu;
// Any value after the bearer or basic scheme name; the whole string is masked, never cut at a guessed boundary.
const credentialPrefix = /\b(?:bearer|basic)\s+\S/iu;
const jsonWebToken = /eyJ[\w-]+\.eyJ[\w-]+\.[\w-]+/u;
const urlPattern = /\bhttps?:\/\/[^\s"'`<>()[\]{}]+/giu;
const webhookSegment = /\/(hooks?|webhooks?)\/[^/?#]+/giu;

function redactUrl(url: string): string {
  const withoutUser = url.replace(/^(https?:\/\/)[^/?#]*@/iu, '$1');
  const path = withoutUser.replace(webhookSegment, '/$1/[redacted]');
  const query = path.search(/[?#]/u);
  return query < 0 ? path : `${path.slice(0, query)}?[redacted]`;
}

/**
 * Mask credentials only in formats that leave no doubt about their extent: a whole value carrying an authorization
 * scheme or a JSON Web Token, and the user information, query, fragment and webhook token of each URL.
 */
export function redactAuditString(value: string): string {
  if (credentialPrefix.test(value) || jsonWebToken.test(value)) return masked;
  return value.replace(urlPattern, redactUrl);
}

/** Capture a bounded JSON copy without consuming or changing the handler's body. */
export async function readAuditBody(
  message: Request | Response,
  signal?: AbortSignal,
): Promise<unknown> {
  if (
    !message.body ||
    !/^application\/(?:json|[^; ]+\+json)(?:\s*;|$)/iu.test(
      message.headers.get('content-type') ?? '',
    )
  )
    return undefined;
  const length = Number(message.headers.get('content-length'));
  if (length > rawLimit) return { ...truncated, size: length };
  try {
    const stream: ReadableStream<Uint8Array> | null = message.clone().body;
    if (!stream) return undefined;
    const reader = stream.getReader();
    const chunks: Uint8Array[] = [];
    let size = 0;
    let timedOut = false;
    const cancel = () => {
      void reader.cancel().catch(() => undefined);
    };
    const timer = setTimeout(() => {
      timedOut = true;
      cancel();
    }, snapshotReadTimeout);
    timer.unref();
    // The caller stops waiting for a body nobody else is reading.
    let abandoned = false;
    const abandon = () => {
      abandoned = true;
      cancel();
    };
    signal?.addEventListener('abort', abandon, { once: true });
    try {
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        size += value.byteLength;
        if (size > rawLimit) return truncated;
        chunks.push(value);
      }
      if (abandoned) return undefined;
      if (timedOut) return truncated;
      const parsed: unknown = JSON.parse(
        Buffer.concat(chunks).toString('utf8'),
      );
      return parsed && typeof parsed === 'object' ? parsed : undefined;
    } finally {
      // A tee's cancel promise waits for the other branch. The route still owns that branch.
      clearTimeout(timer);
      signal?.removeEventListener('abort', abandon);
      cancel();
    }
  } catch {
    return undefined;
  }
}

function pathsBelow(
  paths: readonly string[],
  segment: string,
): readonly string[] {
  if (paths.length === 0) return paths;
  const prefix = `${segment}.`;
  return paths
    .filter((path) => path.startsWith(prefix))
    .map((path) => path.slice(prefix.length));
}

/**
 * Replace sensitive values before applying the serialized size limit. `trusted` lists dotted paths from the root whose
 * names the built-in credential rule skips, for a value the caller already validated; custom rules still apply.
 */
export function auditSnapshot(
  value: unknown,
  rules?: AuditRedactRules,
  trusted: ReadonlySet<string> = new Set(),
): unknown {
  if (value === undefined) return undefined;
  const fields = new Set(rules?.fields?.map((field) => field.toLowerCase()));
  const paths = rules?.paths?.map((path) => path.toLowerCase()) ?? [];
  let budget = snapshotLimit;
  const seen = new Set<object>();
  const visit = (
    node: unknown,
    paths: readonly string[],
    depth: number,
    at: string,
  ): unknown => {
    if (depth > 32 || budget <= 0) return truncated;
    if (node === null || typeof node !== 'object') {
      if (typeof node === 'function' || typeof node === 'symbol')
        return undefined;
      if (typeof node === 'bigint') node = String(node);
      if (typeof node === 'string') {
        node = redactAuditString(node);
        budget -= (node as string).length;
      }
      return node;
    }
    if (seen.has(node)) return truncated;
    seen.add(node);
    try {
      if (node instanceof Date) return node.toJSON();
      if (Array.isArray(node)) {
        const values: unknown[] = [];
        // A named segment crosses an array; a numeric segment selects its position here.
        const unindexed = paths.length
          ? paths.filter((path) => !arrayIndexSegment.test(path))
          : paths;
        for (const [index, item] of (node as unknown[]).entries()) {
          budget -= 1;
          if (budget <= 0) break;
          const position = String(index);
          const indexed = pathsBelow(paths, position);
          values.push(
            paths.includes(position)
              ? masked
              : visit(
                  item,
                  indexed.length
                    ? [...new Set([...unindexed, ...indexed])]
                    : unindexed,
                  depth + 1,
                  trusted.size ? `${at}${position}.` : at,
                ),
          );
        }
        return values;
      }
      const result = Object.create(null) as Record<string, unknown>;
      for (const [name, entry] of Object.entries(
        node as Record<string, unknown>,
      )) {
        budget -= name.length + 1;
        if (budget <= 0) break;
        const lower = name.toLowerCase();
        const location = trusted.size ? `${at}${lower}` : '';
        result[name] =
          ((sensitiveParameterName.test(name) || credentialKey.test(name)) &&
            !auditedBusinessNames.has(lower) &&
            !trusted.has(location)) ||
          fields.has(lower) ||
          paths.includes(lower)
            ? masked
            : visit(
                entry,
                pathsBelow(paths, lower),
                depth + 1,
                location && `${location}.`,
              );
      }
      return result;
    } finally {
      seen.delete(node);
    }
  };
  try {
    const copy = visit(value, paths, 0, '');
    const json = JSON.stringify(copy);
    const size = json ? Buffer.byteLength(json) : 0;
    if (budget > 0 && size <= snapshotLimit) return copy;
    return size > snapshotLimit ? { ...truncated, size } : truncated;
  } catch {
    return truncated;
  }
}
