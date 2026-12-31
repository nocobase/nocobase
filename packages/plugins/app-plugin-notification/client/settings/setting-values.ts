import type {
  NotificationSettingFieldView,
  NotificationSettingValue,
} from '../../shared/settings.js';

/** What a form holds for one setting while it is edited: text as typed, a switch's state, or a rate limit's parts. */
export type SettingDraft =
  string | boolean | { readonly max: string; readonly windowSeconds: string };

/** The form value of a saved setting; a secret starts empty, which keeps the saved one. */
export function settingDraft(
  field: NotificationSettingFieldView,
  value: unknown,
): SettingDraft {
  switch (field.input) {
    case 'switch':
      return value === true;
    case 'secret':
      return '';
    case 'rateLimit': {
      const limit =
        value && typeof value === 'object'
          ? (value as { readonly max?: unknown; readonly windowMs?: unknown })
          : {};
      return {
        max: typeof limit.max === 'number' ? String(limit.max) : '',
        windowSeconds:
          typeof limit.windowMs === 'number'
            ? String(limit.windowMs / 1000)
            : '',
      };
    }
    case 'number':
      return typeof value === 'number'
        ? String(value / (field.scale ?? 1))
        : '';
    default:
      return typeof value === 'string' || typeof value === 'number'
        ? String(value)
        : '';
  }
}

const WHOLE = /^\s*\d+\s*$/u;
/** A negative whole number is out of range rather than not whole. */
const INTEGER = /^\s*-?\d+\s*$/u;

/**
 * The value a setting is saved as, or `'invalid'` with what is wrong. A number is typed in the unit it is shown in and
 * sent in the configuration's unit; an empty field is `null`, which removes a saved value.
 */
export function settingValue(
  field: NotificationSettingFieldView,
  draft: SettingDraft,
):
  | { readonly value: NotificationSettingValue }
  | { readonly error: 'range' | 'whole' | 'rateLimit' } {
  if (typeof draft === 'boolean') return { value: draft };
  if (typeof draft === 'object') {
    if (!WHOLE.test(draft.max) || !WHOLE.test(draft.windowSeconds))
      return { error: 'rateLimit' };
    const max = Number(draft.max);
    const windowMs = Number(draft.windowSeconds) * 1000;
    return max >= 1 &&
      max <= 100_000 &&
      windowMs >= 1000 &&
      windowMs <= 86_400_000
      ? { value: { max, windowMs } }
      : { error: 'rateLimit' };
  }
  if (field.input === 'number') {
    if (!draft.trim()) return { value: null };
    if (!INTEGER.test(draft)) return { error: 'whole' };
    const value = Number(draft);
    if (
      (field.min !== undefined && value < field.min) ||
      (field.max !== undefined && value > field.max)
    )
      return { error: 'range' };
    return { value: value * (field.scale ?? 1) };
  }
  return { value: draft.trim() ? draft.trim() : null };
}

/** Whether the form would save `draft` as something other than `initial`. */
export function settingChanged(
  initial: SettingDraft,
  draft: SettingDraft,
): boolean {
  return JSON.stringify(initial) !== JSON.stringify(draft);
}

/** A new VAPID private key: a P-256 key's private scalar, base64url-encoded as push services expect it. */
export async function generateP256PrivateKey(): Promise<string> {
  const pair = await crypto.subtle.generateKey(
    { name: 'ECDSA', namedCurve: 'P-256' },
    true,
    ['sign'],
  );
  const jwk = await crypto.subtle.exportKey('jwk', pair.privateKey);
  if (!jwk.d) throw new Error('The browser did not export the private key.');
  return jwk.d;
}
