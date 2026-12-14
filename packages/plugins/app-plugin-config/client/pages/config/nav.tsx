/**
 * The section list, after shadcn's `sidebar-07`: one group of categories, each a collapsible item with its icon whose
 * sections hang below a guide line. Every category starts open and folds on its own or all at once. Collapsed to its
 * icon rail, a category's icon opens its sections in a menu beside it; on a phone the list opens in a sheet. Badges
 * show only what waits on the viewer: unsaved changes, a restart, or matches while searching.
 */
import {
  Box,
  ChevronRight,
  ChevronsDownUp,
  ChevronsUpDown,
  Cpu,
  Database,
  LayoutTemplate,
  Puzzle,
  RotateCw,
  ShieldCheck,
  type LucideIcon,
} from 'lucide-react';
import { useState, type ReactElement } from 'react';

import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '#components/ui/collapsible';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '#components/ui/dropdown-menu';
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupAction,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarRail,
  useSidebar,
} from '#components/ui/sidebar';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '#components/ui/tooltip';

import { BOOTSTRAP_CATEGORY, EXTENSIONS_CATEGORY } from '../../lib/builtin.js';
import type { CategoryInfo, SectionInfo } from './model.js';
import { useConfigShell } from './shell.js';

export interface SectionState {
  readonly pending: boolean;
  readonly drafts: number;
  readonly count: number;
  /** Settings and entries a search or state filter finds here; undefined while browsing. */
  readonly hits?: number;
}

/** The built-in categories' icons; a category a plugin adds shows the puzzle piece. */
const CATEGORY_ICONS: Readonly<Record<string, LucideIcon>> = {
  app: LayoutTemplate,
  business: Box,
  security: ShieldCheck,
  runtime: Cpu,
  [EXTENSIONS_CATEGORY]: Puzzle,
  [BOOTSTRAP_CATEGORY]: Database,
};

export const categoryIcon = (id: string): LucideIcon =>
  CATEGORY_ICONS[id] ?? Puzzle;

function SectionBadge({
  state,
}: {
  readonly state: SectionState;
}): ReactElement | null {
  const { t } = useConfigShell();
  if (state.hits !== undefined)
    return (
      <SidebarMenuBadge
        className='top-1'
        aria-label={t('workspace.hitsBadge', { count: state.hits })}
      >
        {state.hits}
      </SidebarMenuBadge>
    );
  if (state.drafts > 0)
    return (
      <SidebarMenuBadge
        className='top-1 bg-primary/10 text-primary'
        aria-label={t('workspace.unsavedBadge', { count: state.drafts })}
      >
        {state.drafts}
      </SidebarMenuBadge>
    );
  if (state.pending)
    return (
      <SidebarMenuBadge
        className='top-1 text-(--status-warning)'
        aria-label={t('workspace.pendingBadge')}
      >
        <RotateCw className='size-3' aria-hidden />
      </SidebarMenuBadge>
    );
  return null;
}

function SectionLink({
  section,
  active,
  state,
  onSelect,
}: {
  readonly section: SectionInfo;
  readonly active: boolean;
  readonly state: SectionState;
  readonly onSelect: (section: string) => void;
}): ReactElement {
  const shell = useConfigShell();
  const { t } = shell;
  const title = shell.text(section.registration?.title) ?? section.key;
  const badged =
    state.hits !== undefined || state.drafts > 0 || state.pending === true;
  return (
    <SidebarMenuSubItem>
      <Tooltip>
        <TooltipTrigger
          delay={500}
          render={
            <SidebarMenuSubButton
              render={<button type='button' />}
              isActive={active}
              aria-current={active ? 'page' : undefined}
              data-section-link={section.key}
              className={badged ? 'pr-8' : undefined}
              onClick={() => onSelect(section.key)}
            />
          }
        >
          <span>{title}</span>
        </TooltipTrigger>
        <TooltipContent side='right'>
          <span className='font-mono'>{section.key}</span>
          {' · '}
          {section.editable
            ? t('workspace.readWrite')
            : t('workspace.readOnly')}
        </TooltipContent>
      </Tooltip>
      <SectionBadge state={state} />
    </SidebarMenuSubItem>
  );
}

/** A category on the icon rail: its icon opens its sections in a menu beside it. */
function CategoryFlyout({
  category,
  selected,
  onSelect,
}: {
  readonly category: CategoryInfo;
  readonly selected: string | undefined;
  readonly onSelect: (section: string) => void;
}): ReactElement {
  const shell = useConfigShell();
  const Icon = categoryIcon(category.id);
  const title = shell.text(category.title) ?? category.id;
  return (
    <SidebarMenuItem data-category={category.id}>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <SidebarMenuButton
              tooltip={title}
              aria-label={title}
              isActive={category.sections.some(
                (section) => section.key === selected,
              )}
            />
          }
        >
          <Icon aria-hidden />
          <span>{title}</span>
        </DropdownMenuTrigger>
        <DropdownMenuContent side='right' align='start' className='min-w-48'>
          <DropdownMenuGroup>
            <DropdownMenuLabel>{title}</DropdownMenuLabel>
            {category.sections.map((section) => (
              <DropdownMenuItem
                key={section.key}
                data-section-link={section.key}
                onClick={() => onSelect(section.key)}
              >
                {shell.text(section.registration?.title) ?? section.key}
              </DropdownMenuItem>
            ))}
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </SidebarMenuItem>
  );
}

export function SectionSidebar({
  categories,
  selected,
  states,
  filtering,
  onSelect,
}: {
  readonly categories: readonly CategoryInfo[];
  /** The section shown or, while filtering, the one last scrolled to. */
  readonly selected: string | undefined;
  readonly states: ReadonlyMap<string, SectionState>;
  /** A search or state filter is applied: every category with matches stays open. */
  readonly filtering: boolean;
  readonly onSelect: (section: string) => void;
}): ReactElement {
  const shell = useConfigShell();
  const { t } = shell;
  const { state, isMobile, setOpenMobile } = useSidebar();
  // Every category starts open, the startup settings included; this holds the ones folded since.
  const [folded, setFolded] = useState<ReadonlySet<string>>(new Set());
  const allFolded =
    categories.length > 0 &&
    categories.every((category) => folded.has(category.id));
  const iconRail = state === 'collapsed' && !isMobile;
  const select = (section: string) => {
    if (isMobile) setOpenMobile(false);
    onSelect(section);
  };
  return (
    <Sidebar collapsible='icon' className='rounded-l-xl'>
      <SidebarContent>
        <nav aria-label={t('sectionNav.label')}>
          <SidebarGroup>
            <SidebarGroupLabel>{t('workspace.categories')}</SidebarGroupLabel>
            {!filtering && (
              <Tooltip>
                <TooltipTrigger
                  render={
                    <SidebarGroupAction
                      aria-label={
                        allFolded
                          ? t('workspace.expandAll')
                          : t('workspace.collapseAll')
                      }
                      onClick={() =>
                        setFolded(
                          allFolded
                            ? new Set()
                            : new Set(
                                categories.map((category) => category.id),
                              ),
                        )
                      }
                    />
                  }
                >
                  {allFolded ? (
                    <ChevronsUpDown aria-hidden />
                  ) : (
                    <ChevronsDownUp aria-hidden />
                  )}
                </TooltipTrigger>
                <TooltipContent>
                  {allFolded
                    ? t('workspace.expandAll')
                    : t('workspace.collapseAll')}
                </TooltipContent>
              </Tooltip>
            )}
            <SidebarMenu>
              {categories.map((category) => {
                if (iconRail)
                  return (
                    <CategoryFlyout
                      key={category.id}
                      category={category}
                      selected={selected}
                      onSelect={select}
                    />
                  );
                const Icon = categoryIcon(category.id);
                const title = shell.text(category.title) ?? category.id;
                const open = filtering || !folded.has(category.id);
                return (
                  <Collapsible
                    key={category.id}
                    open={open}
                    onOpenChange={(next) =>
                      setFolded((previous) => {
                        const result = new Set(previous);
                        if (next) result.delete(category.id);
                        else result.add(category.id);
                        return result;
                      })
                    }
                    render={<SidebarMenuItem data-category={category.id} />}
                  >
                    <CollapsibleTrigger
                      render={<SidebarMenuButton tooltip={title} />}
                    >
                      <Icon aria-hidden />
                      <span className='min-w-0 flex-1 truncate'>{title}</span>
                      <ChevronRight
                        aria-hidden
                        className='ml-auto transition-transform duration-200 group-data-panel-open/menu-button:rotate-90'
                      />
                    </CollapsibleTrigger>
                    <CollapsibleContent>
                      <SidebarMenuSub>
                        {category.sections.map((section) => (
                          <SectionLink
                            key={section.key}
                            section={section}
                            active={section.key === selected}
                            state={states.get(section.key)!}
                            onSelect={select}
                          />
                        ))}
                      </SidebarMenuSub>
                    </CollapsibleContent>
                  </Collapsible>
                );
              })}
            </SidebarMenu>
          </SidebarGroup>
        </nav>
      </SidebarContent>
      <SidebarRail />
    </Sidebar>
  );
}
