import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactElement } from 'react';

/** `element` with a query cache that reports a failed read at once, not after the application's retries and waits. */
export function withoutRetries(element: ReactElement): ReactElement {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return <QueryClientProvider client={client}>{element}</QueryClientProvider>;
}
