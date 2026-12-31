import { usePageBreadcrumb } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import { useMemo } from 'react';
import { useLocation, useSearchParams } from 'react-router';

import type { FileStorageView } from './data.js';

type Translate = (key: string, options?: Record<string, unknown>) => string;

/** Load the namespaces contributed by usages in the current storage inventory. */
export function useStorageUsageTranslations(
  view: FileStorageView | undefined,
): void {
  const namespaces = useMemo(() => {
    const extra = new Set<string>();
    for (const usage of view?.usages ?? [])
      if (typeof usage.title === 'object' && usage.title.ns)
        extra.add(usage.title.ns);
    return [...extra].sort();
  }, [view]);
  useTranslation(namespaces);
}

export type FileStorageTab = 'disks' | 'usages';

/** Read the storage navigation state and keep the disk breadcrumb in sync. */
export function useFileStorageNavigation(t: Translate): {
  readonly disk: string | null;
  readonly tab: FileStorageTab;
  readonly selectTab: (tab: FileStorageTab) => void;
} {
  const [params, setParams] = useSearchParams();
  const { pathname } = useLocation();
  // An empty `?disk=` names no disk: it shows the list instead of a detail page with no way back.
  const disk = params.get('disk') || null;
  usePageBreadcrumb(
    disk
      ? [{ label: t('storage.backToList'), to: pathname }, { label: disk }]
      : null,
  );
  return {
    disk,
    tab: params.get('tab') === 'usages' ? 'usages' : 'disks',
    selectTab: (tab) =>
      setParams(tab === 'usages' ? { tab: 'usages' } : {}, { replace: true }),
  };
}
