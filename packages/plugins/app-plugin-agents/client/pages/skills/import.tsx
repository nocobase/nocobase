/**
 * Route `/skills/import`, a dialog over the library: choose a zip in the Agent Skills layout, see its name and size,
 * and import it as a new skill (`POST /skills/uploads`, then `POST /skills/import`), which then opens. A front matter
 * the server refuses is named under the file; a skill of the same name is updated from its own page instead.
 */
import { useTranslation } from '@nocobase/i18n/client';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { FileArchiveIcon, UploadIcon } from 'lucide-react';
import { useRef, useState, type ReactElement } from 'react';
import { useNavigate } from 'react-router';

import { formatBytes, SKILL_UPLOAD_MAX_BYTES } from '../../../shared/skills.js';
import { agentsKeys } from '../../api/keys.js';
import { RouteDialog } from '../../components/route-dialog.js';
import { Button } from '../../components/ui/button.js';
import { Spinner } from '../../components/ui/spinner.js';
import { useRouteOverlay } from '../../components/use-route-overlay.js';
import { useAgentsApi } from '../../hooks/use-agents-api.js';
import { useNotify } from '../../hooks/use-notify.js';
import { useSkillsListPath } from './paths.js';
import { frontMatterProblemsOf } from './workbench/state.js';

export default function ImportSkillPage(): ReactElement {
  const { t } = useTranslation();
  return (
    <RouteDialog
      title={t('skillsPage.import.title')}
      description={t('skillsPage.import.description')}
      className='sm:max-w-lg'
    >
      <ImportSkillForm />
    </RouteDialog>
  );
}

function ImportSkillForm(): ReactElement {
  const { t } = useTranslation();
  const api = useAgentsApi();
  const notify = useNotify();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { close } = useRouteOverlay();
  const listPath = useSkillsListPath();
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const tooLarge = file !== null && file.size > SKILL_UPLOAD_MAX_BYTES;
  const run = useMutation({
    mutationFn: async (chosen: File) => {
      const stored = await api.uploadSkillFile(chosen);
      return api.importSkill({ archive: stored.id });
    },
    onSuccess: (imported) => {
      notify.success(t('skills.imported', { name: imported.name }));
      queryClient.setQueryData(agentsKeys.skill(imported.id), imported);
      void queryClient.invalidateQueries({ queryKey: agentsKeys.skills });
      void navigate(`${listPath}/${encodeURIComponent(imported.id)}`, {
        replace: true,
      });
    },
    onError: (error) => {
      const [refused] = frontMatterProblemsOf(error);
      if (refused) {
        setProblem(
          t('skills.importInvalid', {
            problem: t(`skills.frontMatter.reasons.${refused.reason}`, {
              field: refused.field,
              ...(refused.max === undefined ? {} : { max: refused.max }),
            }),
          }),
        );
        return;
      }
      notify.error(error);
    },
  });
  const error = tooLarge
    ? t('skills.uploadTooLarge', {
        name: file.name,
        max: formatBytes(SKILL_UPLOAD_MAX_BYTES),
      })
    : problem;
  return (
    <div className='space-y-5'>
      <div
        className='flex flex-col items-center gap-3 rounded-lg border border-dashed p-6 text-center'
        data-testid='skill-import-drop'
      >
        <span
          aria-hidden='true'
          className='inline-flex size-10 items-center justify-center rounded-lg bg-muted'
        >
          <FileArchiveIcon className='size-5' />
        </span>
        {file ? (
          <div className='min-w-0 space-y-0.5'>
            <p className='truncate font-mono text-sm font-medium'>
              {file.name}
            </p>
            <p className='text-xs text-muted-foreground'>
              {t('skillsPage.import.chosen', { size: formatBytes(file.size) })}
            </p>
          </div>
        ) : null}
        <Button
          type='button'
          variant='outline'
          size='sm'
          onClick={() => inputRef.current?.click()}
        >
          <UploadIcon data-icon='inline-start' />
          {file ? t('skillsPage.import.change') : t('skillsPage.import.choose')}
        </Button>
        <input
          ref={inputRef}
          type='file'
          accept='.zip,application/zip'
          hidden
          data-testid='skill-import'
          onChange={(event) => {
            const next = event.target.files?.[0];
            event.target.value = '';
            if (next) {
              setFile(next);
              setProblem(null);
            }
          }}
        />
      </div>
      {error ? (
        <p className='text-sm text-destructive' role='alert'>
          {error}
        </p>
      ) : (
        <p className='text-xs text-muted-foreground'>
          {t('skillsPage.import.hint')}
        </p>
      )}
      <div className='flex flex-col-reverse gap-2 sm:flex-row sm:justify-end'>
        <Button type='button' variant='outline' onClick={() => void close()}>
          {t('actions.cancel')}
        </Button>
        <Button
          type='button'
          disabled={!file || tooLarge || run.isPending}
          onClick={() => {
            if (file) run.mutate(file);
          }}
        >
          {run.isPending ? <Spinner data-icon='inline-start' /> : null}
          {t('skillsPage.import.import')}
        </Button>
      </div>
    </div>
  );
}
