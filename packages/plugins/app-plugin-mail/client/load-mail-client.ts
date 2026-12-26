/** Dispatched on `window` when `mail-client.js` arrives after a download of it failed. */
export const MAIL_CLIENT_RECOVERED_EVENT = 'nocobase:mail-client-recovered';

let failed = false;

/**
 * Downloads `mail-client.js`. Mail's navigation lives outside the pages, so a page's retry does not reach it: once a
 * download succeeds after a failed one, `MAIL_CLIENT_RECOVERED_EVENT` tells it to load again.
 */
export async function loadMailClient(): Promise<
  typeof import('./mail-client.js')
> {
  try {
    const module = await import('./mail-client.js');
    if (failed) {
      failed = false;
      window.dispatchEvent(new Event(MAIL_CLIENT_RECOVERED_EVENT));
    }
    return module;
  } catch (cause) {
    failed = true;
    throw cause;
  }
}
