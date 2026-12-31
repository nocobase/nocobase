import { randomUUID } from 'node:crypto';

/** A JSON write request as a browser sends it. */
export function request(
  body: unknown,
  options: { readonly method?: string; readonly locale?: string } = {},
): RequestInit {
  return {
    method: options.method ?? 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Accept-Language': options.locale ?? 'en-US',
      'Idempotency-Key': `${Date.now()}.${randomUUID()}`,
      Origin: 'http://localhost',
    },
    body: JSON.stringify(body),
  };
}

/** A synthetic account, in a role when one is given. */
export function account(username: string, role?: string) {
  return {
    name: username,
    username,
    email: `${username}@example.test`,
    password: 'Synthetic-Only-Test-123!',
    ...(role ? { roleScopes: { app: [role] } } : {}),
  };
}
