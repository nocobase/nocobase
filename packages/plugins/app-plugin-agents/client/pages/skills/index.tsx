/**
 * Route `/skills`: the skill library, reusable SKILL.md instructions with supporting files that agents read when a
 * task matches. Tabs split the global skills and those nothing uses, a search finds a name or description, and each
 * row says what uses the skill, how many files it has, its version and who changed it last. A row opens
 * `/skills/:skillId`; "New skill" opens the `new` dialog and "Import zip" the `import` dialog.
 */
import { useTranslation } from '@nocobase/i18n/client';
import { useQuery } from '@tanstack/react-query';
import {
  EllipsisIcon,
  PlusIcon,
  SearchIcon,
  UploadIcon,
  WandSparklesIcon,
} from 'lucide-react';
import { useState, type ReactElement } from 'react';
import { Link, Outlet, useNavigate } from 'react-router';

import type { SkillListItem } from '../../../shared/skills.js';
import { agentsKeys } from '../../api/keys.js';
import { AgTag } from '../../components/ag-tag.js';
import {
  AgEmpty,
  AgListSkeleton,
  AgLoadError,
} from '../../components/ag-states.js';
import { PageContainer } from '../../components/page-container.js';
import { PageHeader } from '../../components/page-header.js';
import { Button } from '../../components/ui/button.js';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../../components/ui/dropdown-menu.js';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from '../../components/ui/input-group.js';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../../components/ui/table.js';
import { Tabs, TabsList, TabsTrigger } from '../../components/ui/tabs.js';
import { useSetting } from '../../hooks/use-access.js';
import { useAgentsApi } from '../../hooks/use-agents-api.js';
import { useNotify } from '../../hooks/use-notify.js';
import { useText } from '../../hooks/use-vocabulary.js';
import { saveBlob } from '../../lib/download.js';
import { useFormatters } from '../../lib/format.js';
import {
  inSkillTab,
  isUnused,
  matchesSkill,
  SKILL_TABS,
  type SkillTab,
} from './model.js';

export default function SkillsPage(): ReactElement {
  const { t } = useTranslation();
  const api = useAgentsApi();
  const canManage = useSetting('agents.skills', 'manage');
  const [tab, setTab] = useState<SkillTab>('all');
  const [q, setQ] = useState('');
  const skills = useQuery({
    queryKey: agentsKeys.skills,
    queryFn: () => api.skills(),
  });

  const actions = (primaryFirst: boolean) =>
    canManage ? (
      <div className='flex flex-wrap gap-2 max-sm:w-full'>
        {primaryFirst ? <NewButton /> : null}
        <Button
          variant='outline'
          nativeButton={false}
          className='max-sm:flex-1'
          render={<Link to='import' />}
        >
          <UploadIcon data-icon='inline-start' />
          {t('skillsPage.importZip')}
        </Button>
        {primaryFirst ? null : <NewButton />}
      </div>
    ) : null;

  let content: ReactElement;
  if (skills.isError && !skills.data)
    content = (
      <AgLoadError
        title={t('skills.loadFailed')}
        error={skills.error}
        onRetry={() => void skills.refetch()}
      />
    );
  else if (!skills.data) content = <AgListSkeleton rows={3} />;
  else if (skills.data.length === 0)
    content = (
      <AgEmpty
        icon={<WandSparklesIcon />}
        title={t('skillsPage.empty.title')}
        description={
          canManage
            ? t('skillsPage.empty.description')
            : t('skills.emptyReadOnly')
        }
        action={actions(true)}
      />
    );
  else {
    const all = skills.data;
    const shown = all.filter(
      (skill) => inSkillTab(skill, tab) && matchesSkill(skill, q),
    );
    content = (
      <div className='space-y-4'>
        <div className='flex flex-wrap items-center gap-2'>
          <Tabs
            value={tab}
            onValueChange={(value) => {
              const next = SKILL_TABS.find((item) => item === value);
              if (next) setTab(next);
            }}
            className='max-sm:w-full'
          >
            <TabsList
              aria-label={t('skillsPage.tabs.label')}
              className='max-sm:w-full'
            >
              {SKILL_TABS.map((value) => (
                <TabsTrigger
                  key={value}
                  value={value}
                  data-testid={`skills-tab-${value}`}
                >
                  {t(`skillsPage.tabs.${value}`)}
                  <span className='text-xs text-muted-foreground tabular-nums'>
                    {all.filter((skill) => inSkillTab(skill, value)).length}
                  </span>
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
          <InputGroup className='w-full sm:w-60'>
            <InputGroupAddon>
              <SearchIcon />
            </InputGroupAddon>
            <InputGroupInput
              value={q}
              onChange={(event) => setQ(event.target.value)}
              placeholder={t('skillsPage.search')}
              aria-label={t('skillsPage.search')}
            />
          </InputGroup>
        </div>
        {shown.length === 0 ? (
          <div className='rounded-lg border bg-card'>
            <AgEmpty
              icon={<WandSparklesIcon />}
              title={t('skillsPage.noMatch')}
            />
          </div>
        ) : (
          <SkillTable skills={shown} />
        )}
      </div>
    );
  }

  return (
    <PageContainer>
      <PageHeader
        title={t('skills.title')}
        description={t('skillsPage.description')}
        actions={skills.data && skills.data.length > 0 ? actions(false) : null}
      />
      {content}
      <Outlet />
    </PageContainer>
  );
}

function NewButton(): ReactElement {
  const { t } = useTranslation();
  return (
    <Button
      nativeButton={false}
      className='max-sm:flex-1'
      render={<Link to='new' />}
    >
      <PlusIcon data-icon='inline-start' />
      {t('skillsPage.newSkill')}
    </Button>
  );
}

function SkillTable({
  skills,
}: {
  readonly skills: readonly SkillListItem[];
}): ReactElement {
  const { t } = useTranslation();
  return (
    <div className='overflow-hidden rounded-lg border bg-card'>
      <Table aria-label={t('skills.title')}>
        <TableHeader className='max-sm:hidden'>
          <TableRow>
            <TableHead>{t('skillsPage.columns.skill')}</TableHead>
            <TableHead>{t('skillsPage.columns.usedBy')}</TableHead>
            <TableHead className='max-lg:hidden'>
              {t('skillsPage.columns.files')}
            </TableHead>
            <TableHead>{t('skillsPage.columns.version')}</TableHead>
            <TableHead className='max-lg:hidden'>
              {t('skillsPage.columns.updated')}
            </TableHead>
            <TableHead className='w-12' />
          </TableRow>
        </TableHeader>
        <TableBody>
          {skills.map((skill) => (
            <SkillRow key={skill.id} skill={skill} />
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

function SkillRow({ skill }: { readonly skill: SkillListItem }): ReactElement {
  const { t } = useTranslation();
  const api = useAgentsApi();
  const notify = useNotify();
  const navigate = useNavigate();
  const format = useFormatters();
  const text = useText();
  const to = encodeURIComponent(skill.id);
  const unused = isUnused(skill);
  return (
    <TableRow
      data-testid={`skill-${skill.id}`}
      className='cursor-pointer max-sm:grid max-sm:grid-cols-[minmax(0,1fr)_auto] max-sm:items-start max-sm:py-1'
      onClick={() => void navigate(to)}
    >
      <TableCell className='max-sm:col-span-1 max-sm:pb-0'>
        <div className='flex min-w-0 items-start gap-3'>
          <span
            aria-hidden='true'
            className='inline-flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted'
          >
            <WandSparklesIcon className='size-4' />
          </span>
          <div className='min-w-0'>
            <Link
              to={to}
              onClick={(event) => event.stopPropagation()}
              className='block max-w-full truncate font-mono text-sm font-medium hover:underline'
            >
              {skill.name}
            </Link>
            <p
              className='line-clamp-1 max-w-md text-xs whitespace-normal text-muted-foreground'
              title={skill.description}
            >
              {skill.description || '—'}
            </p>
            {skill.compatibility ? (
              <p
                className='truncate text-xs text-muted-foreground'
                title={skill.compatibility}
              >
                {t('skills.compatibility', { value: skill.compatibility })}
              </p>
            ) : null}
          </div>
        </div>
      </TableCell>
      <TableCell className='max-sm:order-3 max-sm:col-span-2 max-sm:pt-1 max-sm:pl-[3.25rem]'>
        {skill.global ? (
          <AgTag tone='blue'>{t('skillsPage.globalAll')}</AgTag>
        ) : unused ? (
          <span className='text-sm text-muted-foreground'>
            {t('skillsPage.unused')}
          </span>
        ) : skill.agents && (skill.agents.length > 0 || skill.elsewhere) ? (
          <span className='text-sm whitespace-normal'>
            {[
              ...skill.agents.map((agent) => text(agent.nameText, agent.name)),
              ...(skill.elsewhere ? [t('skillsPage.elsewhere')] : []),
            ].join('、')}
          </span>
        ) : (
          <span className='text-sm text-muted-foreground'>—</span>
        )}
      </TableCell>
      <TableCell className='text-sm text-muted-foreground max-lg:hidden'>
        {t('skillsPage.fileCount', { count: skill.fileCount })}
      </TableCell>
      <TableCell className='max-sm:hidden'>
        <AgTag tone='grey' className='border bg-background font-mono'>
          v{skill.version}
        </AgTag>
      </TableCell>
      <TableCell className='text-xs text-muted-foreground max-lg:hidden'>
        {[skill.updatedByName, format.relative(skill.updatedAt)]
          .filter(Boolean)
          .join(' · ')}
      </TableCell>
      <TableCell
        className='text-right max-sm:order-2'
        onClick={(event) => event.stopPropagation()}
      >
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                variant='ghost'
                size='icon-sm'
                aria-label={t('skillsPage.actionsFor', { name: skill.name })}
              />
            }
          >
            <EllipsisIcon />
          </DropdownMenuTrigger>
          <DropdownMenuContent align='end'>
            <DropdownMenuItem onClick={() => void navigate(to)}>
              {t('skillsPage.menu.open')}
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() =>
                void api
                  .exportSkill(skill.id)
                  .then((blob) =>
                    saveBlob(blob, `${skill.slug}-v${skill.version}.zip`),
                  )
                  .catch((error: unknown) => notify.error(error))
              }
            >
              {t('skillsPage.menu.export')}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </TableCell>
    </TableRow>
  );
}
