/**
 * A skill's versions, newest first: who saved each and why. Any older version can be compared with the current one
 * (SKILL.md and each file, line by line) and restored, which saves it again as the newest version.
 */
import { useTranslation } from '@nocobase/i18n/client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { DownloadIcon, GitCompareIcon, HistoryIcon } from 'lucide-react';
import { useState, type ReactElement } from 'react';

import type { SkillDetail, SkillVersion } from '../../../../shared/skills.js';
import { agentsKeys } from '../../../api/keys.js';
import { AgSection } from '../../../components/ag-section.js';
import { AgLoadError } from '../../../components/ag-states.js';
import { AgTag } from '../../../components/ag-tag.js';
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
import { Skeleton } from '../../../components/ui/skeleton.js';
import { Spinner } from '../../../components/ui/spinner.js';
import { useAgentsApi } from '../../../hooks/use-agents-api.js';
import { useNotify } from '../../../hooks/use-notify.js';
import { saveBlob } from '../../../lib/download.js';
import { useFormatters } from '../../../lib/format.js';
import { isRevisionConflict } from '../../../lib/revision.js';
import { SkillCompareDialog } from './skill-compare.js';

export function SkillVersions({
  skill,
  canEdit,
}: {
  readonly skill: SkillDetail;
  readonly canEdit: boolean;
}): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-agents');
  const api = useAgentsApi();
  const notify = useNotify();
  const format = useFormatters();
  const queryClient = useQueryClient();
  /** What the version came with, when an application release brought it. */
  const appNote = ({ app, version }: SkillVersion): string | null =>
    app
      ? t(
          version === 1 ? 'skills.shipped.added' : 'skills.shipped.updatedNote',
          {
            app: app.name,
            version: app.version,
          },
        )
      : null;
  const [comparing, setComparing] = useState<number | null>(null);
  const [restoring, setRestoring] = useState<SkillVersion | null>(null);
  const versions = useQuery({
    queryKey: agentsKeys.skillVersions(skill.id),
    queryFn: () => api.skillVersions(skill.id),
  });
  const restore = useMutation({
    mutationFn: (version: number) =>
      api.restoreSkillVersion(skill.id, version, skill.version),
    onSuccess: (saved, version) => {
      setRestoring(null);
      notify.success(
        t('skills.versions.restored', { version, current: saved.version }),
      );
      queryClient.setQueryData(agentsKeys.skill(skill.id), saved);
      void queryClient.invalidateQueries({ queryKey: agentsKeys.skills });
      void queryClient.invalidateQueries({
        queryKey: agentsKeys.skillVersions(skill.id),
      });
    },
    onError: (error) => {
      setRestoring(null);
      if (!isRevisionConflict(error)) {
        notify.error(error);
        return;
      }
      // Someone saved meanwhile: show the skill as it is now, and restore from there if still wanted.
      notify.error(error, t('skills.conflict'));
      void queryClient.invalidateQueries({
        queryKey: agentsKeys.skill(skill.id),
      });
      void queryClient.invalidateQueries({
        queryKey: agentsKeys.skillVersions(skill.id),
      });
    },
  });

  return (
    <AgSection
      id='ag-skill-versions'
      title={t('skills.versions.title')}
      description={t('skills.versions.description')}
    >
      {versions.isError && !versions.data ? (
        <AgLoadError
          title={t('skills.versions.loadFailed')}
          error={versions.error}
          onRetry={() => void versions.refetch()}
        />
      ) : !versions.data ? (
        <Skeleton className='h-16 w-full' />
      ) : (
        <ol className='divide-y rounded-lg border'>
          {versions.data.map((version) => (
            <li
              key={version.version}
              data-testid={`skill-version-${version.version}`}
              className='flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2 text-sm'
            >
              <span className='font-mono text-xs'>v{version.version}</span>
              {version.version === skill.version ? (
                <AgTag tone='green'>{t('skills.versions.current')}</AgTag>
              ) : null}
              <span className='min-w-0 flex-1 truncate text-muted-foreground'>
                {version.note || appNote(version) || '—'}
              </span>
              <span className='text-xs text-muted-foreground'>
                {[version.createdByName, format.relative(version.createdAt)]
                  .filter(Boolean)
                  .join(' · ')}
              </span>
              <Button
                variant='ghost'
                size='xs'
                aria-label={t('skills.exportVersion', {
                  version: version.version,
                })}
                onClick={() =>
                  void api
                    .exportSkill(skill.id, version.version)
                    .then((blob) =>
                      saveBlob(blob, `${skill.slug}-v${version.version}.zip`),
                    )
                    .catch((error: unknown) => notify.error(error))
                }
              >
                <DownloadIcon data-icon='inline-start' />
                {t('skills.export')}
              </Button>
              {version.version === skill.version ? null : (
                <>
                  <Button
                    variant='ghost'
                    size='xs'
                    onClick={() => setComparing(version.version)}
                  >
                    <GitCompareIcon data-icon='inline-start' />
                    {t('skills.versions.compare')}
                  </Button>
                  {canEdit ? (
                    <Button
                      variant='ghost'
                      size='xs'
                      disabled={restore.isPending}
                      onClick={() => setRestoring(version)}
                    >
                      <HistoryIcon data-icon='inline-start' />
                      {t('skills.versions.restore')}
                    </Button>
                  ) : null}
                </>
              )}
            </li>
          ))}
        </ol>
      )}
      <CompareDialog
        skill={skill}
        version={comparing}
        onClose={() => setComparing(null)}
      />
      <AlertDialog
        open={restoring !== null}
        onOpenChange={(open) => {
          // The question stays until the answer arrives.
          if (!open && !restore.isPending) setRestoring(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {t('skills.versions.restoreTitle', {
                version: restoring?.version ?? '',
              })}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {t('skills.versions.restoreDescription')}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={restore.isPending}>
              {t('actions.cancel')}
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={restore.isPending}
              onClick={() => {
                if (restoring) restore.mutate(restoring.version);
              }}
            >
              {restore.isPending ? <Spinner data-icon='inline-start' /> : null}
              {t('skills.versions.restore')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AgSection>
  );
}

function CompareDialog({
  skill,
  version,
  onClose,
}: {
  readonly skill: SkillDetail;
  readonly version: number | null;
  readonly onClose: () => void;
}): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-agents');
  const api = useAgentsApi();
  const older = useQuery({
    queryKey: [...agentsKeys.skillVersions(skill.id), version],
    queryFn: () => api.skillVersion(skill.id, version ?? 0),
    enabled: version !== null,
  });
  return (
    <SkillCompareDialog
      open={version !== null}
      onClose={onClose}
      title={t('skills.versions.compareTitle', {
        version: version ?? '',
        current: skill.version,
      })}
      description={t('skills.versions.compareDescription')}
      before={older.data}
      after={skill}
      error={older.isError && !older.data ? older.error : null}
      onRetry={() => void older.refetch()}
    />
  );
}
