/**
 * The newer content an application ships for a skill that was changed here: compare it with the current version, then
 * take it (a new version; the changed one stays in the history) or keep the skill, which stops offering this content.
 */
import { useTranslation } from '@nocobase/i18n/client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { GitCompareIcon, PackageIcon } from 'lucide-react';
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
import { SkillCompareDialog } from './skill-compare.js';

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
  const names = {
    app: skill.shipped?.app.name ?? '',
    version: update?.version ?? '',
  };
  const shipped = useQuery({
    queryKey: [...agentsKeys.skill(skill.id), 'shipped-update', update?.hash],
    queryFn: () => api.skillShippedUpdate(skill.id),
    enabled: comparing && Boolean(update),
  });
  const decide = useMutation({
    mutationFn: (choice: 'update' | 'keep') =>
      choice === 'update'
        ? // What was compared, so a release that starts meanwhile is not taken unseen.
          api.applySkillShippedUpdate(
            skill.id,
            shipped.data?.hash ?? '',
            skill.version,
          )
        : api.dismissSkillShippedUpdate(skill.id, update?.hash ?? ''),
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
  const keep = (
    <Button
      variant='outline'
      size={comparing ? 'default' : 'sm'}
      disabled={decide.isPending}
      onClick={() => decide.mutate('keep')}
    >
      {t('skills.shipped.keep')}
    </Button>
  );
  return (
    <>
      <Alert data-testid='skill-shipped-update'>
        <PackageIcon />
        <AlertTitle>{t('skills.shipped.offerTitle', names)}</AlertTitle>
        <AlertDescription>
          {t('skills.shipped.offerDescription')}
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
          if (!decide.isPending) setComparing(false);
        }}
        title={t('skills.shipped.compareTitle', names)}
        description={t('skills.shipped.compareDescription')}
        before={skill}
        after={shipped.data}
        error={shipped.isError && !shipped.data ? shipped.error : null}
        onRetry={() => void shipped.refetch()}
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
