/**
 * Route `/skills`: the skill library, reusable SKILL.md instructions with supporting files that agents read when a
 * task matches, each named and described by its front matter, with its compatibility. A row opens `/skills/:skillId`, "New skill" opens `new`, "Import" takes a zip
 * in the Agent Skills layout. The library is read whole, then searched (name, description), filtered by whether a skill
 * is attached globally (every run gets it; `GET skillAttachments/global/default`, which reading skills allows) and paged
 * in the browser.
 *
 * Mirrors NocoProject's skills page (`nocoproject/client/pages/np/skills/index.tsx`), with each skill's version.
 */
import { useTranslation } from '@nocobase/i18n/client';
import { useQuery } from '@tanstack/react-query';
import { PlusIcon, PuzzleIcon, SearchIcon } from 'lucide-react';
import { useState, type ReactElement } from 'react';
import { Link, Outlet, useNavigate } from 'react-router';

import { agentsKeys } from '../../api/keys.js';
import {
  AgEmpty,
  AgListSkeleton,
  AgLoadError,
} from '../../components/ag-states.js';
import { AgTag } from '../../components/ag-tag.js';
import {
  MobileFilterField,
  MobileFilterSheet,
} from '../../components/mobile-filter-sheet.js';
import { RefreshButton } from '../../components/refresh-button.js';
import { ListPagination } from '../../components/list-pagination.js';
import { useClientPage } from '../../hooks/use-client-page.js';
import { useIsPhone } from '../../hooks/use-is-phone.js';
import { Button } from '../../components/ui/button.js';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from '../../components/ui/input-group.js';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../components/ui/select.js';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../../components/ui/table.js';
import { useSetting } from '../../hooks/use-access.js';
import { useAgentsApi } from '../../hooks/use-agents-api.js';
import { useFormatters } from '../../lib/format.js';
import { ImportSkillButton } from './import-button.js';

import type { PageLayoutComponent } from '../page-layout.js';

const MOUNT_FILTERS = ['all', 'global', 'notGlobal'] as const;
type MountFilter = (typeof MOUNT_FILTERS)[number];

/** Load and manage the skills displayed in the route layout. */
export function SkillsContent({
  layout: Layout,
}: {
  readonly layout: PageLayoutComponent;
}): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-agents');
  const api = useAgentsApi();
  const navigate = useNavigate();
  const format = useFormatters();
  const canManage = useSetting('agents.skills', 'manage');
  const skills = useQuery({
    queryKey: agentsKeys.skills,
    queryFn: () => api.skills(),
  });
  // The same read as a skill's own "Global attachment" switch, so changing it there shows here.
  const globalMounts = useQuery({
    queryKey: agentsKeys.scopeSkills('global', 'default'),
    queryFn: () => api.scopeSkills('global', 'default'),
  });
  const global = new Set(globalMounts.data ?? []);
  // Not read yet, or unreadable: the column and the filter say nothing rather than "not attached".
  const mountsKnown = globalMounts.data !== undefined;
  const [search, setSearch] = useState('');
  const [chosenMount, setChosenMount] = useState<MountFilter>('all');
  const mount: MountFilter = mountsKnown ? chosenMount : 'all';
  const needle = search.trim().toLowerCase();
  const filtered = needle !== '' || mount !== 'all';
  const matching = (skills.data ?? []).filter(
    (skill) =>
      (mount === 'all' || (mount === 'global') === global.has(skill.id)) &&
      (!needle ||
        `${skill.name}\n${skill.description}`.toLowerCase().includes(needle)),
  );
  const page = useClientPage(matching, `${needle}\u0000${mount}`);
  const mountItems = MOUNT_FILTERS.map((value) => ({
    value,
    label: t(`skills.filters.${value}`),
  }));

  const newButton = (compact = false) =>
    canManage ? (
      <>
        <ImportSkillButton
          compactOnPhone={compact}
          onImported={(skill) => void navigate(encodeURIComponent(skill.id))}
        />
        <Button
          className={
            compact
              ? 'max-sm:size-8 max-sm:px-0 max-sm:has-data-[icon=inline-start]:pl-0 max-sm:has-data-[icon=inline-end]:pr-0'
              : undefined
          }
          aria-label={compact ? t('skills.new') : undefined}
          nativeButton={false}
          render={<Link to='new' />}
        >
          <PlusIcon data-icon='inline-start' />
          <span className={compact ? 'max-sm:sr-only' : undefined}>
            {t('skills.new')}
          </span>
        </Button>
      </>
    ) : null;

  const isPhone = useIsPhone();
  const filterCount = mount !== 'all' ? 1 : 0;
  let content: ReactElement;
  if (skills.isError && !skills.data)
    content = (
      <AgLoadError
        title={t('skills.loadFailed')}
        error={skills.error}
        onRetry={() => void skills.refetch()}
      />
    );
  else if (!skills.data) content = <AgListSkeleton rows={2} />;
  else if (skills.data.length === 0)
    content = (
      <AgEmpty
        icon={<PuzzleIcon />}
        title={t('skills.emptyTitle')}
        description={
          canManage ? t('skills.emptyDescription') : t('skills.emptyReadOnly')
        }
        action={newButton()}
      />
    );
  else
    content = (
      <div className='flex min-w-0 flex-col gap-3'>
        {isPhone ? (
          <div className='flex items-center gap-2'>
            <InputGroup className='h-9 min-w-0 flex-1'>
              <InputGroupAddon>
                <SearchIcon />
              </InputGroupAddon>
              <InputGroupInput
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={t('skills.search')}
                aria-label={t('skills.search')}
                data-testid='skills-search'
              />
            </InputGroup>
            <MobileFilterSheet
              title={t('common.filters')}
              count={filterCount}
              clearLabel={t('skills.filters.clear')}
              onClear={() => setChosenMount('all')}
            >
              <MobileFilterField label={t('skills.filters.label')}>
                <Select
                  items={mountItems}
                  value={mount}
                  disabled={!mountsKnown}
                  onValueChange={(value: MountFilter | null) =>
                    setChosenMount(value ?? 'all')
                  }
                >
                  <SelectTrigger
                    className='h-9 w-full'
                    aria-label={t('skills.filters.label')}
                    data-testid='skills-mount-filter'
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {mountItems.map((item) => (
                      <SelectItem key={item.value} value={item.value}>
                        {item.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </MobileFilterField>
            </MobileFilterSheet>
          </div>
        ) : (
          <div className='flex flex-wrap items-center gap-2'>
            <InputGroup className='h-9 w-full sm:w-64'>
              <InputGroupAddon>
                <SearchIcon />
              </InputGroupAddon>
              <InputGroupInput
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={t('skills.search')}
                aria-label={t('skills.search')}
                data-testid='skills-search'
              />
            </InputGroup>
            <Select
              items={mountItems}
              value={mount}
              disabled={!mountsKnown}
              onValueChange={(value: MountFilter | null) =>
                setChosenMount(value ?? 'all')
              }
            >
              <SelectTrigger
                className='h-9 min-w-0 flex-1 sm:w-fit sm:max-w-64 sm:min-w-48 sm:flex-none'
                aria-label={t('skills.filters.label')}
                data-testid='skills-mount-filter'
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {mountItems.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}
        {globalMounts.isError && !mountsKnown ? (
          <div
            role='alert'
            className='flex flex-wrap items-center gap-2 text-sm text-destructive'
            data-testid='skills-global-error'
          >
            <span>{t('skills.globalLoadFailed')}</span>
            <Button
              variant='outline'
              size='sm'
              onClick={() => void globalMounts.refetch()}
            >
              {t('common.retry')}
            </Button>
          </div>
        ) : null}
        {matching.length === 0 ? (
          <div
            className='flex flex-col items-center gap-3 rounded-lg border px-4 py-8 text-center text-sm text-muted-foreground'
            data-testid='skills-no-match'
          >
            <p>{t('skills.noMatch')}</p>
            {filtered ? (
              <Button
                variant='outline'
                size='sm'
                onClick={() => {
                  setSearch('');
                  setChosenMount('all');
                }}
              >
                {t('skills.filters.clear')}
              </Button>
            ) : null}
          </div>
        ) : (
          <div className='min-w-0 overflow-x-auto rounded-lg border'>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t('skills.columns.name')}</TableHead>
                  <TableHead className='hidden md:table-cell'>
                    {t('skills.columns.description')}
                  </TableHead>
                  <TableHead>{t('skills.columns.global')}</TableHead>
                  <TableHead className='text-right'>
                    {t('skills.columns.files')}
                  </TableHead>
                  <TableHead className='text-right'>
                    {t('skills.columns.version')}
                  </TableHead>
                  <TableHead>{t('skills.columns.updated')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {page.rows.map((skill) => (
                  <TableRow
                    key={skill.id}
                    data-testid={`skill-${skill.id}`}
                    className='cursor-pointer'
                    onClick={() => void navigate(encodeURIComponent(skill.id))}
                  >
                    <TableCell>
                      <div className='flex min-w-0 flex-col items-start gap-1'>
                        <Link
                          to={encodeURIComponent(skill.id)}
                          onClick={(event) => event.stopPropagation()}
                          className='block max-w-full truncate font-mono font-medium hover:underline'
                        >
                          {skill.name}
                        </Link>
                        {skill.shipped ? (
                          <span className='flex flex-wrap gap-1'>
                            <AgTag tone='blue' title={skill.shipped.app.name}>
                              {t('skills.shipped.tag')}
                            </AgTag>
                            {skill.shipped.update ? (
                              <AgTag tone='amber'>
                                {t('skills.shipped.available')}
                              </AgTag>
                            ) : null}
                          </span>
                        ) : null}
                      </div>
                    </TableCell>
                    <TableCell className='hidden max-w-md md:table-cell'>
                      <span
                        className='line-clamp-2 whitespace-normal text-muted-foreground'
                        title={skill.description}
                      >
                        {skill.description || '—'}
                      </span>
                      {skill.compatibility ? (
                        <span
                          className='mt-1 block truncate text-xs text-muted-foreground'
                          title={skill.compatibility}
                        >
                          {t('skills.compatibility', {
                            value: skill.compatibility,
                          })}
                        </span>
                      ) : null}
                    </TableCell>
                    <TableCell data-testid='skill-global'>
                      {!mountsKnown ? (
                        <span
                          className='text-muted-foreground'
                          title={t('skills.globalUnknown')}
                          aria-label={t('skills.globalUnknown')}
                        >
                          ?
                        </span>
                      ) : global.has(skill.id) ? (
                        <AgTag tone='violet' dot>
                          {t('skills.globalMounted')}
                        </AgTag>
                      ) : (
                        <span className='text-muted-foreground'>—</span>
                      )}
                    </TableCell>
                    <TableCell className='text-right tabular-nums'>
                      {skill.fileCount}
                    </TableCell>
                    <TableCell className='text-right font-mono text-xs'>
                      v{skill.version}
                    </TableCell>
                    <TableCell className='text-muted-foreground'>
                      {format.relative(skill.updatedAt)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
        <ListPagination page={page} label={t('skills.title')} />
      </div>
    );

  return (
    <Layout
      actions={
        <>
          {skills.data && skills.data.length > 0 ? newButton(true) : null}
          <RefreshButton
            refreshing={skills.isFetching || globalMounts.isFetching}
            onRefresh={() =>
              Promise.all([skills.refetch(), globalMounts.refetch()])
            }
          />
        </>
      }
    >
      {content}
      <Outlet />
    </Layout>
  );
}
