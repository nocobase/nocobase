/**
 * The newer content an application ships for a skill that was changed here: compare it with the current version, then
 * take it (a new version; the changed one stays in the history) or keep the skill, which stops offering this content.
 */
import { useTranslation } from '@nocobase/i18n/client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { GitCompareIcon, PackageIcon, TriangleAlertIcon } from 'lucide-react';
import { useState, type ReactElement } from 'react';

import type { SkillView } from '../../../../shared/skills.js';
import { agentsKeys } from '../../../api/keys.js';
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from '../../../components/ui/alert.js';
import { Button } from '../../../components/ui/button.js';
import { Spinner } from '../../../components/ui/spinner.js';
import { useAgentsApi } from '../../../hooks/use-agents-api.js';
import { useNotify } from '../../../hooks/use-notify.js';
import { isRevisionConflict } from '../../../lib/revision.js';
import { frontMatterProblemsOf } from '../workbench/state.js';
import { SkillCompareDialog } from './skill-compare.js';

/** The update restores the skill's shipped name, which another skill has by now. */
const isNameTaken = (error: unknown): boolean =>
  frontMatterProblemsOf(error).some(({ reason }) => reason === 'taken');

export function ShippedUpdate({
  skill,
}: {
  readonly skill: SkillView;
}): ReactElement | null {
  const { t } = useTranslation('@nocobase/app-plugin-agents');
  const api = useAgentsApi();
  const notify = useNotify();
  const queryClient = useQueryClient();
  const [comparing, setComparing] = useState(false);
  const update = skill.shipped?.update;
  const shipped = useQuery({
    queryKey: [...agentsKeys.skill(skill.id), 'shipped-update', update?.hash],
    queryFn: () => api.skillShippedUpdate(skill.id),
    enabled: comparing && Boolean(update),
  });
  // While comparing, what is on screen: a release that starts meanwhile may have changed the offer.
  const shown = (comparing ? shipped.data : undefined) ?? update;
  const names = {
    app: skill.shipped?.app.name ?? '',
    version: shown?.version ?? '',
  };
  const decide = useMutation({
    mutationFn: (choice: 'update' | 'keep') =>
      choice === 'update'
        ? // What was compared, so a release that starts meanwhile is not taken unseen.
          api.applySkillShippedUpdate(
            skill.id,
            shown?.hash ?? '',
            skill.version,
          )
        : api.dismissSkillShippedUpdate(skill.id, shown?.hash ?? ''),
    onSuccess: (saved, choice) => {
      setComparing(false);
      notify.success(
        t(
          choice === 'update'
            ? 'skills.shipped.updated'
            : 'skills.shipped.kept',
          names,
        ),
      );
      queryClient.setQueryData(agentsKeys.skill(skill.id), saved);
      void queryClient.invalidateQueries({ queryKey: agentsKeys.skills });
      void queryClient.invalidateQueries({
        queryKey: agentsKeys.skillVersions(skill.id),
      });
    },
    onError: (error) => {
      // Said in the dialog, with what to do about it.
      if (isNameTaken(error)) return;
      if (!isRevisionConflict(error)) {
        notify.error(error);
        return;
      }
      setComparing(false);
      notify.error(error, t('skills.shipped.stale'));
      void queryClient.invalidateQueries({
        queryKey: agentsKeys.skill(skill.id),
      });
      void queryClient.invalidateQueries({
        queryKey: agentsKeys.skillVersions(skill.id),
      });
    },
  });
  if (!update) return null;
  const close = () => {
    setComparing(false);
    decide.reset();
  };
  // Back at what the application shipped, it updates by itself: there is no version of one's own to keep.
  const keep = skill.shipped?.modified ? (
    <Button
      variant='outline'
      size={comparing ? 'default' : 'sm'}
      disabled={decide.isPending}
      onClick={() => decide.mutate('keep')}
    >
      {t('skills.shipped.keep')}
    </Button>
  ) : null;
  return (
    <>
      <Alert data-testid='skill-shipped-update'>
        <PackageIcon />
        <AlertTitle>{t('skills.shipped.offerTitle', names)}</AlertTitle>
        <AlertDescription>
          {skill.shipped?.modified
            ? t('skills.shipped.offerDescription')
            : t('skills.shipped.offerRestored', names)}
          <span className='mt-2 flex flex-wrap gap-2'>
            <Button size='sm' onClick={() => setComparing(true)}>
              <GitCompareIcon data-icon='inline-start' />
              {t('skills.shipped.compare')}
            </Button>
            {comparing ? null : keep}
          </span>
        </AlertDescription>
      </Alert>
      <SkillCompareDialog
        open={comparing}
        onClose={() => {
          // The question stays until the answer arrives.
          if (!decide.isPending) close();
        }}
        title={t('skills.shipped.compareTitle', names)}
        description={t('skills.shipped.compareDescription')}
        before={skill}
        after={shipped.data}
        error={shipped.isError && !shipped.data ? shipped.error : null}
        onRetry={() => void shipped.refetch()}
        notice={
          isNameTaken(decide.error) ? (
            <Alert variant='destructive'>
              <TriangleAlertIcon />
              <AlertDescription>
                {t('skills.shipped.nameTaken', { name: shipped.data?.name })}
              </AlertDescription>
            </Alert>
          ) : null
        }
        footer={
          <>
            {keep}
            <Button
              disabled={!shipped.data || decide.isPending}
              onClick={() => decide.mutate('update')}
            >
              {decide.isPending ? <Spinner data-icon='inline-start' /> : null}
              {t('skills.shipped.update', names)}
            </Button>
          </>
        }
      />
    </>
  );
}
