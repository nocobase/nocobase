import {
  firstSettingsMenuPage,
  type SettingsMenuNode,
} from '@nocobase/app-client';
import { useState, type ReactElement } from 'react';

import { PageContainer } from '#components/page-container';
import { PageHeader } from '#components/page-header';
import { Empty, EmptyHeader, EmptyTitle } from '#components/ui/empty';
import { SidebarSeparator } from '#components/ui/sidebar';

import { SettingsBack } from './settings-back.js';
import { SettingsNavigation } from './settings-navigation.js';
import { SettingsTop } from './settings-top.js';

/**
 * A settings area's home on a phone (`/settings`, `/me`), where the sidebar is a closed sheet: the area's menu as the
 * page, so a page's way back to the home lands on the list of pages rather than on the first of them. Back sits to
 * the left of the page title; when `searchable` and pages are available, a full-width search box stays above the menu,
 * set off by a line. A viewer who may open nothing in the area sees `empty` under the header instead.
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
      <div className='flex items-center' data-slot='settings-directory-header'>
        <SettingsBack
          iconOnly
          className='-ms-3 -me-1 -my-1.5'
          iconClassName='size-5'
        />
        <div className='min-w-0 flex-1'>
          <PageHeader title={title} />
        </div>
      </div>
      <div className='app-navigation -mx-2'>
        {hasPages && searchable ? (
          <>
            <div className='flex flex-col gap-2 p-2'>
              <SettingsTop
                query={query}
                onQueryChange={setQuery}
                showBack={false}
              />
            </div>
            <SidebarSeparator className='data-horizontal:w-auto' />
          </>
        ) : null}
        {hasPages ? (
          <SettingsNavigation
            nodes={nodes}
            label={label}
            selectedKey={selectedKey}
            query={query}
          />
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
