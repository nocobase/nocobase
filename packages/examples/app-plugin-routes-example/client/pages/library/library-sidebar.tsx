import type { AppClientRouteSidebarContentProps } from '@nocobase/app-client/plugins';
import { useTranslation } from '@nocobase/i18n/client';
import { cn } from 'cn';
import { Folder, FolderOpen, Tag } from 'lucide-react';
import type { ReactElement } from 'react';
import { NavLink } from 'react-router';

import {
  documentsInFolder,
  documentsWithLabel,
  LIBRARY_FOLDERS,
  LIBRARY_LABELS,
  type LibraryFolder,
} from './data.js';

const NS = '@nocobase/app-plugin-routes-example';

interface EntryProps {
  readonly to: string;
  readonly label: string;
  readonly count: number;
  readonly depth: number;
  readonly collapsed: boolean;
  readonly onPick: () => void;
  readonly renderIcon: (active: boolean) => ReactElement;
}

function Entry({
  to,
  label,
  count,
  depth,
  collapsed,
  onPick,
  renderIcon,
}: EntryProps): ReactElement {
  return (
    <li>
      <NavLink
        to={to}
        title={collapsed ? label : undefined}
        aria-label={collapsed ? label : undefined}
        onClick={onPick}
        className={({ isActive }) =>
          cn(
            'flex h-8 items-center gap-2 rounded-md px-2 text-sm text-sidebar-foreground outline-none hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2 focus-visible:ring-sidebar-ring',
            isActive &&
              'bg-sidebar-accent font-medium text-sidebar-accent-foreground',
            collapsed && 'justify-center px-0',
          )
        }
        style={collapsed ? undefined : { paddingLeft: `${0.5 + depth}rem` }}
      >
        {({ isActive }) => (
          <>
            {renderIcon(isActive)}
            {collapsed ? null : (
              <>
                <span className='min-w-0 flex-1 truncate'>{label}</span>
                <span className='text-xs text-muted-foreground tabular-nums'>
                  {count}
                </span>
              </>
            )}
          </>
        )}
      </NavLink>
    </li>
  );
}

function folderIcon(active: boolean): ReactElement {
  return active ? (
    <FolderOpen className='size-4 shrink-0' />
  ) : (
    <Folder className='size-4 shrink-0' />
  );
}

/**
 * The document library's sidebar content, loaded through `sidebar.contentLoader`: a folder tree and colored labels
 * drawn from the library's data instead of from routes. In the desktop icon mode it shows icons with their names as
 * tooltips, and on a phone picking an entry closes the drawer.
 */
export default function LibrarySidebar({
  collapsed,
  closeMobile,
}: AppClientRouteSidebarContentProps): ReactElement {
  const { t } = useTranslation(NS);
  const folderEntries = (
    folders: readonly LibraryFolder[],
    depth: number,
  ): ReactElement[] =>
    folders.flatMap((folder) => [
      <Entry
        key={folder.id}
        to={`/routes-library/folders/${folder.id}`}
        label={t(folder.title)}
        count={documentsInFolder(folder).length}
        depth={depth}
        collapsed={collapsed}
        onPick={closeMobile}
        renderIcon={folderIcon}
      />,
      // The icon mode keeps the top-level folders only, like a collapsed tree.
      ...(collapsed ? [] : folderEntries(folder.children ?? [], depth + 1)),
    ]);
  return (
    <nav
      aria-label={t('libraryNavigation')}
      className='flex flex-col gap-4 p-2'
    >
      <section className='flex flex-col gap-1'>
        {collapsed ? null : (
          <h2 className='px-2 text-xs font-medium text-sidebar-foreground/70'>
            {t('libraryFolders')}
          </h2>
        )}
        <ul className='flex flex-col gap-0.5'>
          {folderEntries(LIBRARY_FOLDERS, 0)}
        </ul>
      </section>
      <section className='flex flex-col gap-1'>
        {collapsed ? null : (
          <h2 className='px-2 text-xs font-medium text-sidebar-foreground/70'>
            {t('libraryLabels')}
          </h2>
        )}
        <ul className='flex flex-col gap-0.5'>
          {LIBRARY_LABELS.map((label) => (
            <Entry
              key={label.id}
              to={`/routes-library/labels/${label.id}`}
              label={t(label.title)}
              count={documentsWithLabel(label.id).length}
              depth={0}
              collapsed={collapsed}
              onPick={closeMobile}
              renderIcon={() =>
                collapsed ? (
                  <Tag className={cn('size-4 shrink-0', label.textClass)} />
                ) : (
                  <span
                    aria-hidden
                    className={cn(
                      'size-2.5 shrink-0 rounded-full',
                      label.colorClass,
                    )}
                  />
                )
              }
            />
          ))}
        </ul>
      </section>
    </nav>
  );
}
