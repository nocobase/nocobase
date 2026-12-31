/** The digits of a typed or pasted code; authenticator apps show it as `123 456`. */
export function sixDigits(value: string): string {
  return value.replace(/\D/gu, '').slice(0, 6);
}

/** The key to enter by hand instead of scanning, from the `otpauth://` address behind the QR code. */
export function setupKeyOf(totpURI: string): string {
  return new URL(totpURI).searchParams.get('secret') ?? '';
}
