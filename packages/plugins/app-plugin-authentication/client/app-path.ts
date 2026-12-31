const BASE = 'http://n.invalid';

/**
 * Whether `target` is a path in this application, such as `/device?user_code=WDJB-MJHT`, that the router can navigate
 * to. A control character is refused before parsing: URL parsing drops tabs and newlines, so `/\t/evil.example` would
 * otherwise become `//evil.example`, another site, which the browser refuses to put in the history and throws for.
 */
export function isAppPath(target: string | null | undefined): target is string {
  if (
    !target?.startsWith('/') ||
    // eslint-disable-next-line no-control-regex
    /[\u0000-\u001f\u007f]/u.test(target)
  )
    return false;
  try {
    return new URL(target, BASE).origin === BASE;
  } catch {
    return false;
  }
}
