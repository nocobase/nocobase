/**
 * The callback URL to register with the identity provider. Better Auth registers every OAuth provider as a social
 * provider, so all of them return to `<auth base>/callback/<id>`, the `redirect_uri` its authorization request sends.
 */
export function providerCallbackUrl(authBase: string, id: string): string {
  return `${authBase.replace(/\/+$/u, '')}/callback/${id}`;
}
