import { actionAccess } from '@nocobase/authorization/core';
import { usePageBreadcrumb } from '@nocobase/app-client';
import { useCan } from '@nocobase/app-plugin-authorization/client';
/**
 * Route `/skills/new`: a new skill, written in the same workbench as an existing one, over the library. It starts from
 * a template: front matter naming (`name`, the skill's directory) and describing it, and the sections a skill usually
 * has. Files and folders can be added before it is created. "Create" saves version 1 and opens the skill's page; the
 * front matter's problems, the browser's and the server's (a name another skill has), are listed above the source.
 * Creating needs managing skills, which this page checks itself rather than its route: who only reads skills is told so,
 * with the way back, instead of a workbench whose "Create" would be refused. Leaving with a draft asks first (`leave-guard.tsx`).
 */
import { useTranslation } from '@nocobase/i18n/client';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { CircleAlertIcon, LockIcon } from 'lucide-react';
import { useState, type ReactElement } from 'react';
import { Link, useNavigate } from 'react-router';

import type { SkillFrontMatterProblem } from '../../../shared/skills.js';
import { agentsKeys } from '../../api/keys.js';
import { PageContainer } from '../../components/page-container.js';
import { PageHeader } from '../../components/page-header.js';
import { AgListSkeleton } from '../../components/ag-states.js';
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from '../../components/ui/alert.js';
import { useLeaveGuard } from './leave-guard.js';
import { Button } from '../../components/ui/button.js';
import { Spinner } from '../../components/ui/spinner.js';
import { useAgentsApi } from '../../hooks/use-agents-api.js';
import { errorText, useNotify } from '../../hooks/use-notify.js';
import { useSkillsListPath } from './paths.js';
import { filesInput, SKILL_MD, skillTemplate } from './workbench/model.js';
import { SkillWorkbench } from './workbench/skill-workbench.js';
import {
  checkDraft,
  frontMatterProblemsOf,
  useWorkbench,
} from './workbench/state.js';

/** Create a skill from its workbench draft and open the saved skill. */
export function NewSkill(): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-agents');
  const access = useCan(actionAccess('agents.skills', 'manage'));
  const listPath = useSkillsListPath();
  usePageBreadcrumb([
    { label: t('skills.title'), to: listPath },
    { label: t('skills.newTitle') },
  ]);
  if (access.isPending)
    return (
      <PageContainer>
        <AgListSkeleton rows={4} />
      </PageContainer>
    );
  if (!access.can)
    return (
      <PageContainer>
        <Alert data-testid='skill-new-forbidden'>
          <LockIcon />
          <AlertTitle>{t('skills.newForbidden')}</AlertTitle>
          <AlertDescription>{t('skills.newForbiddenHint')}</AlertDescription>
        </Alert>
        <Button
          variant='outline'
          size='sm'
          className='w-fit'
          nativeButton={false}
          render={<Link to={listPath} />}
        >
          {t('skills.backToList')}
        </Button>
      </PageContainer>
    );
  return <NewSkillWorkbench />;
}

function NewSkillWorkbench(): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-agents');
  const api = useAgentsApi();
  const notify = useNotify();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const state = useWorkbench({
    content: skillTemplate({
      description: t('skills.template.description'),
      title: t('skills.template.title'),
      whenToUse: t('skills.template.whenToUse'),
      whenToUseHint: t('skills.template.whenToUseHint'),
      steps: t('skills.template.steps'),
      stepsHint: t('skills.template.stepsHint'),
      examples: t('skills.template.examples'),
      examplesHint: t('skills.template.examplesHint'),
    }),
    files: [],
    folders: [],
  });
  const [refused, setRefused] = useState<{
    readonly content: string;
    readonly problems: readonly SkillFrontMatterProblem[];
  } | null>(null);
  // Why creating failed stays above the draft until it is tried again, so it can be read while fixing the draft.
  const [failure, setFailure] = useState<string>();
  const listPath = useSkillsListPath();
  const guard = useLeaveGuard(state.dirty);
  const leave = () => void navigate(listPath);
  const check = checkDraft(state.draft, state.uploading);
  const serverProblems =
    refused && refused.content === state.draft.content ? refused.problems : [];
  const create = useMutation({
    mutationFn: () =>
      api.createSkill({
        content: state.draft.content,
        files: filesInput(state.draft),
      }),
    onMutate: () => setFailure(undefined),
    onSuccess: (skill) => {
      guard.release();
      notify.success(t('skills.created', { name: skill.name }));
      void queryClient.invalidateQueries({ queryKey: agentsKeys.skills });
      void navigate(`${listPath}/${encodeURIComponent(skill.id)}`, {
        replace: true,
      });
    },
    onError: (error) => {
      const problems = frontMatterProblemsOf(error);
      if (problems.length > 0) {
        setRefused({ content: state.draft.content, problems });
        state.setSelected(SKILL_MD);
        return;
      }
      setFailure(errorText(t, error, t('common.requestFailed')));
    },
  });
  return (
    <PageContainer>
      <PageHeader
        title={t('skills.newTitle')}
        description={t('skills.newDescription')}
        actions={
          <>
            <Button
              variant='outline'
              disabled={create.isPending}
              onClick={leave}
            >
              {t('actions.cancel')}
            </Button>
            <Button
              disabled={
                check.blocked || serverProblems.length > 0 || create.isPending
              }
              onClick={() => create.mutate()}
            >
              {create.isPending ? <Spinner data-icon='inline-start' /> : null}
              {create.isPending ? t('common.creating') : t('common.create')}
            </Button>
          </>
        }
      />
      {failure ? (
        <Alert variant='destructive' data-testid='skill-create-failed'>
          <CircleAlertIcon />
          <AlertDescription>{failure}</AlertDescription>
        </Alert>
      ) : null}
      <SkillWorkbench
        state={state}
        editable
        saved={null}
        serverProblems={serverProblems}
      />
      {guard.dialog}
    </PageContainer>
  );
}
