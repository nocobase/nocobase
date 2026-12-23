/**
 * Whether an address stands in for a missing one: `.invalid` is reserved (RFC 2606) and never receives mail.
 * Authenticators whose identity provider reports no email store such an address, so nothing is sent to it.
 */
export function isPlaceholderEmail(email: string): boolean {
  return email.trim().toLowerCase().endsWith('.invalid');
}
