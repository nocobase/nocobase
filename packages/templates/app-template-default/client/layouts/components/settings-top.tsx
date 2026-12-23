import type { ReactElement } from 'react';

import { useSidebar } from '#components/ui/sidebar';

import { SettingsBack } from './settings-back.js';
import { SettingsSearch } from './settings-navigation.js';

/**
 * What stays above the System settings menu: the search box, optionally sharing the row with Back (`showBack`) when
 * the surrounding container does not carry back navigation in its header (such as the mobile `SettingsDirectory`).
 */
export function SettingsTop({
  query,
  onQueryChange,
  showBack = true,
}: {
  readonly query: string;
  readonly onQueryChange: (query: string) => void;
  /** Whether to place the back arrow beside the search; false when the sidebar header already carries back navigation. */
  readonly showBack?: boolean;
}): ReactElement | null {
  const { isMobile, state } = useSidebar();
  if (state === 'collapsed' && !isMobile)
    return showBack ? <SettingsBack /> : null;
  if (!showBack)
    return (
      <div className='min-w-0' data-slot='settings-top'>
        <SettingsSearch value={query} onChange={onQueryChange} />
      </div>
    );
  return (
    <div className='flex items-center gap-1' data-slot='settings-top'>
      <SettingsBack iconOnly />
      <div className='min-w-0 flex-1'>
        <SettingsSearch value={query} onChange={onQueryChange} />
      </div>
    </div>
  );
}
