import { resolveAppUrl } from '@nocobase/app-client';

/**
 * Whether signing in without a click, inside an identity provider's own app, has to wait. It does after the person
 * signed out, who would otherwise be signed in again at once, and after an attempt, which would otherwise repeat for as
 * long as it fails. A session, however it came about, ends the wait. Kept for the tab, so it survives the provider's
 * redirects and a reload; each application of an origin has its own.
 */
const key = (): string => `nocobase.auth.inAppSignInHeld:${resolveAppUrl('/')}`;

/** For a browser that refuses the storage: the wait then lasts until the page is loaded again. */
let held = false;

export function holdInAppSignIn(): void {
  held = true;
  try {
    sessionStorage.setItem(key(), '1');
  } catch {
    // `held` stands in.
  }
}

export function releaseInAppSignIn(): void {
  held = false;
  try {
    sessionStorage.removeItem(key());
  } catch {
    // Nothing was stored.
  }
}

export function isInAppSignInHeld(): boolean {
  if (held) return true;
  try {
    return sessionStorage.getItem(key()) !== null;
  } catch {
    return false;
  }
}
