import { usePageBreadcrumb } from '@nocobase/app-client';
/**
 * Route `/skills/:skillId`: the skill as a directory (its files in a tree beside the selected one: SKILL.md rendered,
 * other files shown or previewed), what its front matter says (description, compatibility), where it is attached,
 * and its versions. Who may edit it gets "Edit" (the
 * same workbench, editable; saving makes a new version) and "Delete". Agents always get the latest version; an older
 * one can be compared with it and restored.
 */
import { useTranslation } from '@nocobase/i18n/client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { DownloadIcon, PencilIcon, Trash2Icon } from 'lucide-react';
import { useContext, useState, type ReactElement } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';

import type { SkillView as SkillViewData } from '../../../../shared/skills.js';
import { agentsKeys } from '../../../api/keys.js';
import { AgSection } from '../../../components/ag-section.js';
import { AgListSkeleton, AgLoadError } from '../../../components/ag-states.js';
import { AgTag } from '../../../components/ag-tag.js';
import { PageContainer } from '../../../components/page-container.js';
import { PageHeader } from '../../../components/page-header.js';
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
import { Badge } from '../../../components/ui/badge.js';
import { Button } from '../../../components/ui/button.js';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '../../../components/ui/tabs.js';

const SKILL_TABS = ['content', 'use', 'versions'] as const;
type SkillTab = (typeof SKILL_TABS)[number];
import { useSetting } from '../../../hooks/use-access.js';
import { useSkillsListPath } from '../paths.js';
import {
  scopeOf,
  useText,
  useVocabulary,
} from '../../../hooks/use-vocabulary.js';
import { useAgentsApi } from '../../../hooks/use-agents-api.js';
import { SkillSettingsContext } from '../../../lib/skill-settings-context.js';
import { SkillMountToggle } from '../../../lib/skill-settings.js';
import { useNotify } from '../../../hooks/use-notify.js';
import { saveBlob } from '../../../lib/download.js';
import { ImportSkillButton } from '../import-button.js';
import { SkillEditor, SkillFiles } from './skill-editor.js';
import { SkillVersions } from './skill-versions.js';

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
  const detail = useQuery({
    queryKey: agentsKeys.skill(skillId),
    queryFn: () => api.skill(skillId),
  });
  const levels = [
    { label: t('skills.title'), to: listPath },
    { label: detail.data?.name ?? t('skills.breadcrumb') },
  ];
  // The header's trail (the shell renders it): the list, then this skill.
  usePageBreadcrumb(levels);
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
      canEdit={detail.data.canEdit}
      canManage={canManage}
    />
  );
}

function SkillBody({
  skill,
  canEdit,
  canManage,
}: {
  readonly skill: SkillViewData;
  /** Its creator at the related level, or a manager, unless the application protects it: from the server. */
  readonly canEdit: boolean;
  /** Managing skills: the mounts. */
  readonly canManage: boolean;
}): ReactElement {
  // Deleting needs managing skills and a skill the application does not protect: from the server.
  const canDelete = skill.canDelete;
  const { t } = useTranslation();
  const api = useAgentsApi();
  const notify = useNotify();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const listPath = useSkillsListPath();
  const [editing, setEditing] = useState(false);
  const [params, setParams] = useSearchParams();
  const asked = params.get('tab');
  const tab: SkillTab = (SKILL_TABS as readonly string[]).includes(asked ?? '')
    ? (asked as SkillTab)
    : 'content';
  const showTab = (next: SkillTab) => {
    const search = new URLSearchParams(params);
    if (next === 'content') search.delete('tab');
    else search.set('tab', next);
    setParams(search, { replace: true });
  };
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

  return (
    <PageContainer>
      <PageHeader
        title={
          <span className='inline-flex flex-wrap items-center gap-3'>
            <span className='font-mono'>{skill.name}</span>
            <AgTag tone='neutral' className='font-mono'>
              v{skill.version}
            </AgTag>
          </span>
        }
        description={skill.description}
        actions={
          editing ? undefined : (
            <>
              <Button
                variant='outline'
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
              {canEdit ? (
                <ImportSkillButton skill={skill} onImported={() => undefined} />
              ) : null}
              {canDelete ? (
                <Button
                  variant='outline'
                  onClick={() => setConfirmingDelete(true)}
                >
                  <Trash2Icon data-icon='inline-start' />
                  {t('skills.delete')}
                </Button>
              ) : null}
              {canEdit ? (
                <Button onClick={() => setEditing(true)}>
                  <PencilIcon data-icon='inline-start' />
                  {t('skills.edit')}
                </Button>
              ) : null}
            </>
          )
        }
      />
      <SkillFacts skill={skill} canEdit={canEdit} />
      {editing ? (
        <SkillEditor
          skill={skill}
          onDone={() => setEditing(false)}
          onReload={() => {
            setEditing(false);
            void queryClient.invalidateQueries({
              queryKey: agentsKeys.skill(skill.id),
            });
            void queryClient.invalidateQueries({
              queryKey: agentsKeys.skillVersions(skill.id),
            });
          }}
        />
      ) : (
        <Tabs
          value={tab}
          onValueChange={(next: string) => showTab(next as SkillTab)}
          className='gap-4'
        >
          <TabsList variant='line' aria-label={t('skills.tabs.label')}>
            <TabsTrigger value='content' data-testid='skill-tab-content'>
              {t('skills.tabs.content')}
            </TabsTrigger>
            <TabsTrigger value='use' data-testid='skill-tab-use'>
              {t('skills.tabs.use')}
            </TabsTrigger>
            <TabsTrigger value='versions' data-testid='skill-tab-versions'>
              {t('skills.tabs.versions', { version: skill.version })}
            </TabsTrigger>
          </TabsList>
          <TabsContent value='content'>
            <SkillFiles skill={skill} />
          </TabsContent>
          <TabsContent value='use' keepMounted>
            <SkillAttachments skill={skill} canManage={canManage} />
          </TabsContent>
          <TabsContent value='versions' keepMounted>
            <SkillVersions skill={skill} canEdit={canEdit} />
          </TabsContent>
        </Tabs>
      )}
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
    </PageContainer>
  );
}

/** What the front matter says beyond the description. */
function SkillFacts({
  skill,
  canEdit,
}: {
  readonly skill: SkillViewData;
  readonly canEdit: boolean;
}): ReactElement | null {
  const { t } = useTranslation();
  const extra = useContext(SkillSettingsContext);
  // The context is the application's for the page's whole life, so the hook is called on every render or on none.
  const note = extra?.useReadOnlyNote?.(skill);
  if (!skill.compatibility && canEdit) return null;
  return (
    <div className='flex flex-wrap items-center gap-2 text-sm text-muted-foreground'>
      {skill.compatibility ? (
        <Badge variant='outline' className='max-w-full truncate'>
          {t('skills.compatibility', { value: skill.compatibility })}
        </Badge>
      ) : null}
      {canEdit ? null : <span>{note ?? t('skills.readOnly')}</span>}
    </div>
  );
}

/** Every target, with application-provided names and links respecting visibility. */
function SkillAttachments({
  skill,
  canManage,
}: {
  readonly skill: SkillViewData;
  readonly canManage: boolean;
}): ReactElement {
  const { t } = useTranslation();
  const text = useText();
  const vocabulary = useVocabulary();
  const api = useAgentsApi();
  const extra = useContext(SkillSettingsContext);
  return (
    <AgSection id='ag-skill-attachments' title={t('skills.attachments')}>
      {canManage ? (
        <div className='mb-4 flex flex-col gap-4 rounded-lg border p-4'>
          {extra?.showGlobalMount?.(skill) === false ? null : (
            <SkillMountToggle
              skillId={skill.id}
              queryKey={agentsKeys.scopeSkills('global', 'default')}
              load={() => api.scopeSkills('global', 'default')}
              save={(ids) => api.setScopeSkills('global', 'default', ids)}
              title={t('skills.globalMount')}
              description={t('skills.globalMountDescription')}
            />
          )}
          {extra ? <extra.Settings skillId={skill.id} skill={skill} /> : null}
        </div>
      ) : null}
      {skill.attachments.length > 0 ? (
        <ul className='flex flex-col gap-2 text-sm'>
          {skill.attachments.map((item) => (
            <li
              key={`${item.scope}:${item.scopeId}`}
              className='flex flex-wrap gap-2'
            >
              <span className='text-muted-foreground'>
                {item.scope === 'global'
                  ? t('skills.globalMount')
                  : text(scopeOf(vocabulary, item.scope)?.title, item.scope)}
              </span>
              {item.scope === 'global' ? null : item.href && item.name ? (
                <Link
                  className='text-primary underline underline-offset-4'
                  to={item.href}
                >
                  {item.name}
                </Link>
              ) : (
                <span>{item.name ?? t('skills.unavailableTarget')}</span>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className='text-sm text-muted-foreground'>
          {t('skills.noAttachments')}
        </p>
      )}
    </AgSection>
  );
}
