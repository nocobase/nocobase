import type { ReactElement } from 'react';

import { useSidebar } from '#components/ui/sidebar';

import { SettingsBack } from './settings-back.js';
import { SettingsSearch } from './settings-navigation.js';

/**
 * What stays above the System settings menu: the way back and the search on one row, leaving the long menu more room.
 * The collapsed sidebar has only the way back, as an icon like the menu's entries.
 */
export function SettingsTop({
  query,
  onQueryChange,
}: {
  readonly query: string;
  readonly onQueryChange: (query: string) => void;
}): ReactElement {
  const { isMobile, state } = useSidebar();
  if (state === 'collapsed' && !isMobile) return <SettingsBack />;
  return (
    <div className='flex items-center gap-1' data-slot='settings-top'>
      <SettingsBack iconOnly />
      <div className='min-w-0 flex-1'>
        <SettingsSearch value={query} onChange={onQueryChange} />
      </div>
    </div>
  );
}
