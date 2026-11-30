/**
 * A failed run's message, as people read it (`Run.failureDetail`): the one message the coding tool gave when the run
 * ended ("Reconnect OpenCode Console to continue."), a whole string. After the run's own secrets are removed
 * (`redactorOf(run.id)`), this removes what a tool may quote of a credential nobody gave the run, such as a private
 * gateway's key: `sk-…` keys, `Bearer …` credentials, the value after `key=`, `token=` or `apiKey:`, and any long,
 * random-looking string. It works on the whole message only; streamed output keeps the protocol's own redactor.
 */
import { REDACTED } from '@nocobase/agent-protocol';

const RULES: readonly (readonly [RegExp, string])[] = [
  [/\bsk-[A-Za-z0-9_-]{8,}/gu, REDACTED],
  [/\b(bearer\s+)(?!\[REDACTED\])[^\s"',;)\]]+/giu, `$1${REDACTED}`],
  // A quoted value goes whole, spaces and punctuation included, up to its closing quote or the end of the line.
  [
    /\b((?:api[_-]?key|key|access[_-]?token|token|secret|password)["']?\s*[:=]\s*(["']))(?:\\.|(?!\2)[^\\\r\n])+/giu,
    `$1${REDACTED}`,
  ],
  [
    /\b((?:api[_-]?key|key|access[_-]?token|token|secret|password)["']?\s*[:=]\s*)(?!["'])(?!\[REDACTED\])[^\s"',;})\]]+/giu,
    `$1${REDACTED}`,
  ],
];

/**
 * At least 20 characters of a key alphabet, hyphens included as URL-safe Base64 writes them, outside paths and
 * hostnames (no `/` or `.` inside it); a full stop or other punctuation that ends the sentence after it does not hide it.
 */
const CANDIDATE =
  /(?<![A-Za-z0-9+_=./-])[A-Za-z0-9+_=-]{20,}(?![A-Za-z0-9+_=/-]|\.[A-Za-z0-9])/gu;

/** Shannon entropy per character, in bits. */
function entropy(text: string): number {
  const counts = new Map<string, number>();
  for (const char of text) counts.set(char, (counts.get(char) ?? 0) + 1);
  let bits = 0;
  for (const count of counts.values()) {
    const p = count / text.length;
    bits -= p * Math.log2(p);
  }
  return bits;
}

/** `message` with the credentials it may quote replaced by `[REDACTED]`. */
export function redactFailureMessage(message: string): string {
  let out = message;
  for (const [pattern, replacement] of RULES)
    out = out.replace(pattern, replacement);
  // A standalone identifier can look like a credential. Apply the threshold to the whole match.
  return out.replace(CANDIDATE, (candidate) =>
    entropy(candidate) >= 3.5 ? REDACTED : candidate,
  );
}

/** The most a one-line failure detail holds. */
export const FAILURE_LINE_MAX = 300;

/**
 * A failure's own words as one redacted line of at most `FAILURE_LINE_MAX` characters, for a conversation to show
 * beside its generic text; null when there are none.
 */
export function failureLine(message: string | null | undefined): string | null {
  if (!message) return null;
  const line = redactFailureMessage(message).replace(/\s+/gu, ' ').trim();
  if (!line) return null;
  return line.length > FAILURE_LINE_MAX
    ? `${line.slice(0, FAILURE_LINE_MAX - 1)}…`
    : line;
}
