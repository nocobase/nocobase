import { useState } from 'react';

import {
  useDepartmentApi,
  useLoad,
  type Loaded,
  type DirectorySearch,
} from '../lib/api.js';

type SearchSection = 'departments' | 'people';

/** The results of a directory search, read by the page so the list beside them knows when they have taken their place. */
export interface DirectorySearchState extends Loaded<DirectorySearch> {
  /** The applied search. */
  readonly query: string;
  /** The section that shows all its matches instead of the first five. */
  readonly expanded: SearchSection | null;
  readonly expand: (section: SearchSection) => void;
}

export function useDirectorySearch(
  query: string,
  { enabled, revision }: { enabled: boolean; revision?: string | number },
): DirectorySearchState {
  const api = useDepartmentApi();
  // Showing all of one section belongs to the query it was asked for; a new query starts collapsed.
  const [expandedFor, setExpandedFor] = useState<{
    readonly query: string;
    readonly section: SearchSection;
  } | null>(null);
  const expanded = expandedFor?.query === query ? expandedFor.section : null;
  const limit = expanded ? 50 : 5;
  const result = useLoad(() => api.search(query, limit), `${query}#${limit}`, {
    enabled: enabled && query.length > 0,
    revision,
  });
  return {
    ...result,
    query,
    expanded,
    expand: (section) => setExpandedFor({ query, section }),
  };
}
