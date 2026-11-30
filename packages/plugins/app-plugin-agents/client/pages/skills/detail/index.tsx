import { usePageBreadcrumb } from '@nocobase/app-client';
/**
 * Route `/skills/:skillId`: a skill's heading (name, version, whether every agent gets it, its description, who changed
 * it last and what uses it) and three tabs, chosen by `?tab=`: its files (SKILL.md rendered, other files shown or
 * previewed), where it is used (`usage`), and its versions (`versions`), any of which can be compared with the current
 * one and restored. Who may edit it gets "Edit", which opens the same workbench editable under `?edit=1` (saving makes
 * a new version), "Import new version" and, with deleting allowed, "Delete" under "More".
 */
import { useTranslation } from '@nocobase/i18n/client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  DownloadIcon,
  EllipsisIcon,
  FileArchiveIcon,
  PencilIcon,
  Trash2Icon,
  WandSparklesIcon,
} from 'lucide-react';
import { useContext, useRef, useState, type ReactElement } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';

import type {
  SkillListItem,
  SkillView as SkillViewData,
} from '../../../../shared/skills.js';
import { agentsKeys } from '../../../api/keys.js';
import { AgListSkeleton, AgLoadError } from '../../../components/ag-states.js';
import { AgTag } from '../../../components/ag-tag.js';
import { PageContainer } from '../../../components/page-container.js';
import { RouteChildPage } from '../../../components/route-child-page.js';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '../../../components/ui/alert-dialog.js';
import { Button } from '../../../components/ui/button.js';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../../../components/ui/dropdown-menu.js';
import { Tabs, TabsList, TabsTrigger } from '../../../components/ui/tabs.js';
import { useSetting } from '../../../hooks/use-access.js';
import { useAgentsApi } from '../../../hooks/use-agents-api.js';
import { useNotify } from '../../../hooks/use-notify.js';
import { useText } from '../../../hooks/use-vocabulary.js';
import { saveBlob } from '../../../lib/download.js';
import { useFormatters } from '../../../lib/format.js';
import { SkillSettingsContext } from '../../../lib/skill-settings-context.js';
import { SkillZipInput } from '../import-button.js';
import { useImportSkill } from '../use-import-skill.js';
import { useSkillsListPath } from '../paths.js';
import { SkillEditor, SkillFiles } from './skill-editor.js';
import { SkillUsage } from './skill-usage.js';
import { SkillVersions } from './skill-versions.js';

const DETAIL_TABS = ['content', 'usage', 'versions'] as const;

type DetailTab = (typeof DETAIL_TABS)[number];

export default function SkillDetailPage(): ReactElement {
  const { skillId = '' } = useParams();
  return (
    <RouteChildPage>
      <SkillView key={skillId} skillId={skillId} />
    </RouteChildPage>
  );
}

function SkillView({ skillId }: { readonly skillId: string }): ReactElement {
  const { t } = useTranslation();
  const api = useAgentsApi();
  const canManage = useSetting('agents.skills', 'manage');
  const listPath = useSkillsListPath();
  const [params] = useSearchParams();
  const detail = useQuery({
    queryKey: agentsKeys.skill(skillId),
    queryFn: () => api.skill(skillId),
  });
  // The library's row for it: what uses it and who changed it last.
  const listed = useQuery({
    queryKey: agentsKeys.skills,
    queryFn: () => api.skills(),
  });
  const editing = params.get('edit') === '1' && detail.data?.canEdit === true;
  const name = detail.data?.name ?? t('skills.breadcrumb');
  // The header's trail (the shell renders it): the list, this skill, and "Edit" while editing.
  usePageBreadcrumb(
    editing
      ? [
          { label: t('skills.title'), to: listPath },
          { label: name, to: `${listPath}/${encodeURIComponent(skillId)}` },
          { label: t('skills.edit') },
        ]
      : [{ label: t('skills.title'), to: listPath }, { label: name }],
  );
  if (detail.isError && !detail.data)
    return (
      <PageContainer>
        <AgLoadError
          title={t('skills.loadFailed')}
          error={detail.error}
          onRetry={() => void detail.refetch()}
        />
        <Button
          variant='outline'
          size='sm'
          nativeButton={false}
          render={<Link to={listPath} />}
        >
          {t('skills.backToList')}
        </Button>
      </PageContainer>
    );
  if (!detail.data)
    return (
      <PageContainer>
        <AgListSkeleton rows={6} />
      </PageContainer>
    );
  return (
    <SkillBody
      key={`${detail.data.id}:${detail.data.version}`}
      skill={detail.data}
      meta={listed.data?.find((item) => item.id === detail.data.id)}
      editing={editing}
      canManage={canManage}
    />
  );
}

function SkillBody({
  skill,
  meta,
  editing,
  canManage,
}: {
  readonly skill: SkillViewData;
  readonly meta: SkillListItem | undefined;
  readonly editing: boolean;
  /** Managing skills: the mounts. */
  readonly canManage: boolean;
}): ReactElement {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [params, setParams] = useSearchParams();
  const tab: DetailTab =
    DETAIL_TABS.find((item) => item === params.get('tab')) ?? 'content';
  const setSearch = (patch: Record<string, string | null>) =>
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        for (const [key, value] of Object.entries(patch))
          if (value === null) next.delete(key);
          else next.set(key, value);
        return next;
      },
      { replace: true },
    );
  if (editing)
    return (
      <PageContainer className='pb-0 sm:pb-0 md:pb-0'>
        <SkillEditor
          skill={skill}
          onDone={() => setSearch({ edit: null, tab: null })}
          onReload={() => {
            setSearch({ edit: null, tab: null });
            void queryClient.invalidateQueries({
              queryKey: agentsKeys.skill(skill.id),
            });
            void queryClient.invalidateQueries({
              queryKey: agentsKeys.skillVersions(skill.id),
            });
          }}
        />
      </PageContainer>
    );
  return (
    <PageContainer>
      <SkillHeader
        skill={skill}
        meta={meta}
        onEdit={() => setSearch({ edit: '1', tab: null })}
      />
      <Tabs
        value={tab}
        onValueChange={(value) => {
          const next = DETAIL_TABS.find((item) => item === value);
          if (next) setSearch({ tab: next === 'content' ? null : next });
        }}
        className='gap-4'
      >
        <TabsList variant='line' className='w-full justify-start border-b'>
          {DETAIL_TABS.map((value) => (
            <TabsTrigger
              key={value}
              value={value}
              className='flex-none'
              data-testid={`skill-tab-${value}`}
            >
              {t(`skillsPage.detail.tabs.${value}`, { version: skill.version })}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
      {tab === 'content' ? <SkillFiles skill={skill} /> : null}
      {tab === 'usage' ? (
        <SkillUsage skill={skill} canManage={canManage} />
      ) : null}
      {tab === 'versions' ? (
        <SkillVersions skill={skill} canEdit={skill.canEdit} />
      ) : null}
    </PageContainer>
  );
}

/** Its name, version and description, who changed it last and what uses it, and the actions on it. */
function SkillHeader({
  skill,
  meta,
  onEdit,
}: {
  readonly skill: SkillViewData;
  readonly meta: SkillListItem | undefined;
  readonly onEdit: () => void;
}): ReactElement {
  const { t } = useTranslation();
  const api = useAgentsApi();
  const notify = useNotify();
  const navigate = useNavigate();
  const format = useFormatters();
  const text = useText();
  const queryClient = useQueryClient();
  const listPath = useSkillsListPath();
  const extra = useContext(SkillSettingsContext);
  // The context is the application's for the page's whole life, so the hook is called on every render or on none.
  const note = extra?.useReadOnlyNote?.(skill);
  const zipRef = useRef<HTMLInputElement>(null);
  const importVersion = useImportSkill(skill, () => undefined);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const remove = useMutation({
    mutationFn: () => api.deleteSkill(skill.id),
    onSuccess: () => {
      notify.success(t('skills.deleted', { name: skill.name }));
      void queryClient.invalidateQueries({ queryKey: agentsKeys.skills });
      void queryClient.invalidateQueries({ queryKey: agentsKeys.agents });
      void navigate(listPath);
    },
    onError: (error) => notify.error(error),
  });
  const time = format.relative(skill.updatedAt);
  const usedBy = meta?.global
    ? t('skillsPage.detail.usedByAll')
    : [
        ...(meta?.agents ?? []).map((agent) =>
          text(agent.nameText, agent.name),
        ),
        ...(meta?.elsewhere ? [t('skillsPage.elsewhere')] : []),
      ].join('、') || null;
  const facts = [
    meta?.updatedByName
      ? t('skillsPage.detail.modified', { name: meta.updatedByName, time })
      : t('skillsPage.detail.modifiedNoName', { time }),
    usedBy ? t('skillsPage.detail.usedBy', { list: usedBy }) : null,
  ].filter(Boolean);
  const hasMore = skill.canEdit || skill.canDelete;
  return (
    <header className='flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between'>
      <div className='flex min-w-0 items-start gap-3'>
        <span
          aria-hidden='true'
          className='inline-flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted'
        >
          <WandSparklesIcon className='size-5' />
        </span>
        <div className='min-w-0'>
          <h1 className='flex flex-wrap items-center gap-2 font-heading text-2xl font-semibold tracking-tight'>
            <span className='min-w-0 font-mono text-xl break-all'>
              {skill.name}
            </span>
            <AgTag tone='grey' className='border bg-background font-mono'>
              v{skill.version}
            </AgTag>
            {meta?.global ? (
              <AgTag tone='blue'>{t('skillsPage.tabs.global')}</AgTag>
            ) : null}
          </h1>
          {skill.description ? (
            <p className='mt-1 max-w-3xl text-sm text-muted-foreground'>
              {skill.description}
            </p>
          ) : null}
          <p
            className='mt-1 text-xs text-muted-foreground'
            data-testid='skill-facts'
          >
            {facts.join(' · ')}
          </p>
          {skill.compatibility ? (
            <p className='mt-1 text-xs text-muted-foreground'>
              {t('skills.compatibility', { value: skill.compatibility })}
            </p>
          ) : null}
          {skill.canEdit ? null : (
            <p className='mt-1 text-xs text-muted-foreground'>
              {note ?? t('skills.readOnly')}
            </p>
          )}
        </div>
      </div>
      <div className='flex shrink-0 items-center gap-2'>
        <Button
          variant='outline'
          className='max-sm:flex-1'
          onClick={() =>
            void api
              .exportSkill(skill.id)
              .then((blob) =>
                saveBlob(blob, `${skill.slug}-v${skill.version}.zip`),
              )
              .catch((error: unknown) => notify.error(error))
          }
        >
          <DownloadIcon data-icon='inline-start' />
          {t('skills.export')}
        </Button>
        {skill.canEdit ? (
          <Button className='max-sm:flex-1' onClick={onEdit}>
            <PencilIcon data-icon='inline-start' />
            {t('skills.edit')}
          </Button>
        ) : null}
        {hasMore ? (
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button
                  variant='outline'
                  size='icon'
                  aria-label={t('skillsPage.detail.more')}
                  disabled={importVersion.isPending || remove.isPending}
                />
              }
            >
              <EllipsisIcon />
            </DropdownMenuTrigger>
            <DropdownMenuContent align='end'>
              {skill.canEdit ? (
                <DropdownMenuItem onClick={() => zipRef.current?.click()}>
                  <FileArchiveIcon />
                  {t('skills.importVersion')}
                </DropdownMenuItem>
              ) : null}
              {skill.canEdit && skill.canDelete ? (
                <DropdownMenuSeparator />
              ) : null}
              {skill.canDelete ? (
                <DropdownMenuItem
                  variant='destructive'
                  onClick={() => setConfirmingDelete(true)}
                >
                  <Trash2Icon />
                  {t('skills.delete')}
                </DropdownMenuItem>
              ) : null}
            </DropdownMenuContent>
          </DropdownMenu>
        ) : null}
        {skill.canEdit ? (
          <SkillZipInput
            inputRef={zipRef}
            onFile={(file) => importVersion.mutate(file)}
          />
        ) : null}
      </div>
      <AlertDialog open={confirmingDelete} onOpenChange={setConfirmingDelete}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {t('skills.deleteTitle', { name: skill.name })}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {t('skills.deleteDescription')}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('actions.cancel')}</AlertDialogCancel>
            <AlertDialogAction
              variant='destructive'
              onClick={() => {
                setConfirmingDelete(false);
                remove.mutate();
              }}
            >
              {t('skills.delete')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </header>
  );
}
