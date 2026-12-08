import { useEffect, useState } from 'react';

/** The editable search input and the keyword used by the workspace message list. */
export interface MailWorkspaceSearch {
  readonly query: string;
  readonly setQuery: (query: string) => void;
  readonly debouncedQuery: string;
}

/** Keeps the workspace search input and debounced API keyword in sync. */
export function useMailWorkspaceSearch(
  initialQuery: string = '',
): MailWorkspaceSearch {
  const [query, setQuery] = useState(initialQuery);
  const [debouncedQuery, setDebouncedQuery] = useState(initialQuery);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedQuery(query), 300);
    return () => window.clearTimeout(timer);
  }, [query]);

  return { query, setQuery, debouncedQuery };
}
