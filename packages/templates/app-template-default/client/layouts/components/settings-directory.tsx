import { useState, type ReactElement } from 'react';

import { PageContainer } from '#components/page-container';
import { PageHeader } from '#components/page-header';
import { Empty, EmptyHeader, EmptyTitle } from '#components/ui/empty';
import { SidebarSeparator } from '#components/ui/sidebar';

import {
  firstSettingsMenuPage,
  type SettingsMenuNode,
} from '../../config/settings-menu.js';
import { SettingsBack } from './settings-back.js';
import { SettingsNavigation, SettingsSearch } from './settings-navigation.js';

/**
 * A settings area's home on a phone (`/settings`, `/me`), where the sidebar is a closed sheet: the area's menu as the
 * page, so a page's way back to the home lands on the list of pages rather than on the first of them. Like the sheet,
 * it starts with Back to the page the viewer left and, when `searchable`, the settings search, set off from the menu by
 * a line. A viewer who may open nothing in the area sees `empty` under Back instead.
 */
export function SettingsDirectory({
  title,
  label,
  nodes,
  selectedKey,
  searchable = false,
  empty,
}: {
  readonly title: string;
  /** The accessible name of the menu. */
  readonly label: string;
  /** The permission-filtered menu (`resolveSettingsMenu`). */
  readonly nodes: readonly SettingsMenuNode[];
  readonly selectedKey: string | undefined;
  readonly searchable?: boolean;
  /** What a viewer with no page to open reads. */
  readonly empty: string;
}): ReactElement {
  const [query, setQuery] = useState('');
  const hasPages = firstSettingsMenuPage(nodes) !== undefined;
  return (
    <PageContainer>
      <PageHeader title={title} />
      <div className='app-navigation -mx-2'>
        <div className='flex flex-col gap-2 p-2'>
          <SettingsBack />
          {hasPages && searchable ? (
            <SettingsSearch value={query} onChange={setQuery} />
          ) : null}
        </div>
        {hasPages ? (
          <>
            <SidebarSeparator className='data-horizontal:w-auto' />
            <SettingsNavigation
              nodes={nodes}
              label={label}
              selectedKey={selectedKey}
              query={query}
            />
          </>
        ) : (
          <Empty className='mx-2 border border-dashed'>
            <EmptyHeader>
              <EmptyTitle>{empty}</EmptyTitle>
            </EmptyHeader>
          </Empty>
        )}
      </div>
    </PageContainer>
  );
}
