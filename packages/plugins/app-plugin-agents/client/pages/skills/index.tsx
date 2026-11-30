/**
 * Route `/skills`: the skill library, reusable SKILL.md instructions with supporting files that agents read when a
 * task matches, each named and described by its front matter, with its compatibility. A row opens `/skills/:skillId`, "New skill" opens `new`, "Import" takes a zip
 * in the Agent Skills layout.
 *
 * Mirrors NocoProject's skills page (`nocoproject/client/pages/np/skills/index.tsx`), with each skill's version.
 */
import { PHONE_CARD_TABLE } from '../../lib/table-cards.js';
import { useState } from 'react';
import { Badge } from '../../components/ui/badge.js';
import { Input } from '../../components/ui/input.js';
import { Tabs, TabsList, TabsTrigger } from '../../components/ui/tabs.js';
import { useTranslation } from '@nocobase/i18n/client';
import { useQuery } from '@tanstack/react-query';
import { PlusIcon, PuzzleIcon } from 'lucide-react';
import type { ReactElement } from 'react';
import { Link, Outlet, useNavigate } from 'react-router';
import { NewSkillDialog } from './new-skill-dialog.js';

import { agentsKeys } from '../../api/keys.js';
import {
  AgEmpty,
  AgListSkeleton,
  AgLoadError,
} from '../../components/ag-states.js';
import { PageContainer } from '../../components/page-container.js';
import { PageHeader } from '../../components/page-header.js';
import { Button } from '../../components/ui/button.js';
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

export default function SkillsPage(): ReactElement {
  const { t } = useTranslation();
  const api = useAgentsApi();
  const navigate = useNavigate();
  const format = useFormatters();
  const canManage = useSetting('agents.skills', 'manage');
  const skills = useQuery({
    queryKey: agentsKeys.skills,
    queryFn: () => api.skills(),
  });
  const [filter, setFilter] = useState<'all' | 'global' | 'unused'>('all');
  const [search, setSearch] = useState('');
  const [creating, setCreating] = useState(false);
  const shown = (skills.data ?? []).filter((skill) => {
    const query = search.trim().toLowerCase();
    if (
      query &&
      !skill.name.toLowerCase().includes(query) &&
      !skill.description.toLowerCase().includes(query)
    )
      return false;
    if (filter === 'global') return skill.usage?.global === true;
    if (filter === 'unused')
      return (
        skill.usage !== undefined &&
        !skill.usage.global &&
        skill.usage.targets === 0
      );
    return true;
  });

  // The page header ends with its primary action; an empty state leads with it.
  const newButton = (primaryFirst = false) => {
    if (!canManage) return null;
    const importButton = (
      <ImportSkillButton
        onImported={(skill) => void navigate(encodeURIComponent(skill.id))}
      />
    );
    const createButton = (
      <Button onClick={() => setCreating(true)} data-testid='skills-new'>
        <PlusIcon data-icon='inline-start' />
        {t('skills.new')}
      </Button>
    );
    return primaryFirst ? (
      <>
        {createButton}
        {importButton}
      </>
    ) : (
      <>
        {importButton}
        {createButton}
      </>
    );
  };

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
        action={newButton(true)}
      />
    );
  else
    content = (
      <div className='space-y-3'>
        <div className='flex flex-wrap items-center gap-2'>
          <Tabs
            value={filter}
            onValueChange={(value) =>
              setFilter(value as 'all' | 'global' | 'unused')
            }
          >
            <TabsList>
              <TabsTrigger value='all'>{t('skills.filter.all')}</TabsTrigger>
              <TabsTrigger value='global'>
                {t('skills.filter.global')}
              </TabsTrigger>
              <TabsTrigger value='unused'>
                {t('skills.filter.unused')}
              </TabsTrigger>
            </TabsList>
          </Tabs>
          <Input
            type='search'
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={t('skills.filter.search')}
            aria-label={t('skills.filter.search')}
            className='w-full sm:ml-auto sm:w-64'
          />
        </div>
        <div className='rounded-lg border'>
          <Table className={PHONE_CARD_TABLE}>
            <TableHeader>
              <TableRow>
                <TableHead>{t('skills.columns.name')}</TableHead>
                <TableHead>{t('skills.columns.description')}</TableHead>
                <TableHead>{t('skills.usedBy.column')}</TableHead>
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
              {shown.map((skill) => (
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
                    </div>
                  </TableCell>
                  <TableCell className='max-w-md'>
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
                  <TableCell>
                    {skill.usage === undefined ? (
                      '—'
                    ) : skill.usage.global ? (
                      <Badge variant='secondary'>
                        {t('skills.usedBy.global')}
                      </Badge>
                    ) : skill.usage.targets > 0 ? (
                      <span className='text-sm'>
                        {t('skills.usedBy.targets', {
                          count: skill.usage.targets,
                        })}
                      </span>
                    ) : (
                      <span className='text-sm text-muted-foreground'>
                        {t('skills.usedBy.unused')}
                      </span>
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
          {shown.length === 0 ? (
            <p className='p-6 text-center text-sm text-muted-foreground'>
              {t('skills.filter.none')}
            </p>
          ) : null}
        </div>
      </div>
    );

  return (
    <PageContainer>
      <PageHeader
        title={t('skills.title')}
        description={t('skills.description')}
        actions={skills.data && skills.data.length > 0 ? newButton() : null}
      />
      {content}
      {canManage ? (
        <NewSkillDialog
          open={creating}
          onOpenChange={setCreating}
          onImported={(skill) => void navigate(encodeURIComponent(skill.id))}
        />
      ) : null}
      <Outlet />
    </PageContainer>
  );
}
