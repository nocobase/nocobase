/**
 * Route `/skills/new`, a dialog over the library: a new skill's name and description, written into its SKILL.md front
 * matter, and where it starts. From the template it is created at once (version 1, with "When to use", "Steps" and
 * "Examples") and opens in the editor; "Import zip" goes to the `import` dialog instead. A name the server refuses (one
 * another skill has) shows under the name, and closing with a name or description typed asks first.
 */
import {
  useUnsavedChanges,
  useUnsavedChangesGuard,
} from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { cn } from 'cn';
import { FileTextIcon, UploadIcon } from 'lucide-react';
import { useState, type ReactElement } from 'react';
import { useNavigate } from 'react-router';

import { skillNameProblem } from '../../../shared/skill-markdown.js';
import type { SkillFrontMatterProblem } from '../../../shared/skills.js';
import { agentsKeys } from '../../api/keys.js';
import { RouteDialog } from '../../components/route-dialog.js';
import { UnsavedChangesBoundary } from '../../components/unsaved-changes.js';
import { Button } from '../../components/ui/button.js';
import { Input } from '../../components/ui/input.js';
import { RadioGroup, RadioGroupItem } from '../../components/ui/radio-group.js';
import { Spinner } from '../../components/ui/spinner.js';
import { Textarea } from '../../components/ui/textarea.js';
import { useRouteOverlay } from '../../components/use-route-overlay.js';
import { useAgentsApi } from '../../hooks/use-agents-api.js';
import { useNotify } from '../../hooks/use-notify.js';
import { useSkillsListPath } from './paths.js';
import { skillTemplate } from './workbench/model.js';
import { frontMatterProblemsOf } from './workbench/state.js';

const STARTS = ['template', 'zip'] as const;

type Start = (typeof STARTS)[number];

export default function NewSkillPage(): ReactElement {
  const { t } = useTranslation();
  // Closing with a name or description typed asks first.
  const guard = useUnsavedChangesGuard();
  return (
    <RouteDialog
      title={t('skillsPage.new.title')}
      description={t('skillsPage.new.description')}
      className='sm:max-w-lg'
      beforeClose={guard.confirmDiscard}
    >
      <UnsavedChangesBoundary guard={guard}>
        <NewSkillForm />
      </UnsavedChangesBoundary>
    </RouteDialog>
  );
}

function NewSkillForm(): ReactElement {
  const { t } = useTranslation();
  const api = useAgentsApi();
  const notify = useNotify();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { close } = useRouteOverlay();
  const listPath = useSkillsListPath();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  useUnsavedChanges(name.trim() !== '' || description.trim() !== '');
  const [start, setStart] = useState<Start>('template');
  const [touched, setTouched] = useState(false);
  const [refused, setRefused] = useState<{
    readonly name: string;
    readonly problems: readonly SkillFrontMatterProblem[];
  } | null>(null);
  const nameProblem = skillNameProblem(name.trim());
  const descriptionMissing = description.trim() === '';
  const serverProblem =
    refused && refused.name === name.trim() ? refused.problems[0] : undefined;
  const create = useMutation({
    mutationFn: () =>
      api.createSkill({
        content: skillTemplate({
          name: name.trim(),
          description: description.trim(),
          title: t('skills.template.title'),
          whenToUse: t('skills.template.whenToUse'),
          whenToUseHint: t('skills.template.whenToUseHint'),
          steps: t('skills.template.steps'),
          stepsHint: t('skills.template.stepsHint'),
          examples: t('skills.template.examples'),
          examplesHint: t('skills.template.examplesHint'),
        }),
        files: [],
      }),
    onSuccess: (skill) => {
      notify.success(t('skills.created', { name: skill.name }));
      void queryClient.invalidateQueries({ queryKey: agentsKeys.skills });
      void navigate(`${listPath}/${encodeURIComponent(skill.id)}?edit=1`, {
        replace: true,
      });
    },
    onError: (error) => {
      const problems = frontMatterProblemsOf(error);
      if (problems.length > 0) {
        setRefused({ name: name.trim(), problems });
        return;
      }
      notify.error(error);
    },
  });
  const submit = () => {
    if (start === 'zip') {
      void navigate(`${listPath}/import`, { replace: true });
      return;
    }
    setTouched(true);
    if (nameProblem || descriptionMissing) return;
    create.mutate();
  };
  const showName = touched && nameProblem;
  return (
    <form
      className='space-y-5'
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      {start === 'template' ? (
        <>
          <div className='space-y-1.5'>
            <label htmlFor='ag-skill-new-name' className='text-sm font-medium'>
              {t('skillsPage.new.name')}
            </label>
            <Input
              id='ag-skill-new-name'
              value={name}
              autoFocus
              maxLength={64}
              placeholder='customer-followup'
              className='font-mono'
              aria-invalid={showName || serverProblem ? true : undefined}
              onChange={(event) => setName(event.target.value)}
            />
            {serverProblem ? (
              <p className='text-xs text-destructive' role='alert'>
                {t(`skills.frontMatter.reasons.${serverProblem.reason}`, {
                  field: serverProblem.field,
                  ...(serverProblem.max === undefined
                    ? {}
                    : { max: serverProblem.max }),
                })}
              </p>
            ) : showName ? (
              <p className='text-xs text-destructive' role='alert'>
                {t('skillsPage.new.nameInvalid')}
              </p>
            ) : (
              <p className='text-xs text-muted-foreground'>
                {t('skillsPage.new.nameHint')}
              </p>
            )}
          </div>
          <div className='space-y-1.5'>
            <label
              htmlFor='ag-skill-new-description'
              className='text-sm font-medium'
            >
              {t('skillsPage.new.descriptionLabel')}
            </label>
            <Textarea
              id='ag-skill-new-description'
              value={description}
              maxLength={1024}
              className='min-h-[72px]'
              aria-invalid={touched && descriptionMissing ? true : undefined}
              onChange={(event) => setDescription(event.target.value)}
            />
            {touched && descriptionMissing ? (
              <p className='text-xs text-destructive' role='alert'>
                {t('skillsPage.new.descriptionRequired')}
              </p>
            ) : (
              <p className='text-xs text-muted-foreground'>
                {t('skillsPage.new.descriptionHint')}
              </p>
            )}
          </div>
        </>
      ) : null}
      <fieldset className='space-y-1.5'>
        <legend className='mb-1.5 text-sm font-medium'>
          {t('skillsPage.new.start')}
        </legend>
        <RadioGroup
          value={start}
          className='grid grid-cols-1 gap-2 sm:grid-cols-2'
          onValueChange={(value: unknown) => {
            const next = STARTS.find((item) => item === value);
            if (next) setStart(next);
          }}
        >
          {STARTS.map((item) => (
            <label
              key={item}
              htmlFor={`ag-skill-new-start-${item}`}
              className={cn(
                'flex cursor-pointer items-start gap-3 rounded-lg border p-3',
                start === item && 'border-primary bg-primary/5',
              )}
            >
              <RadioGroupItem
                value={item}
                id={`ag-skill-new-start-${item}`}
                className='mt-0.5'
              />
              <span className='min-w-0'>
                <span className='flex items-center gap-1.5 text-sm font-medium'>
                  {item === 'template' ? (
                    <FileTextIcon aria-hidden='true' className='size-4' />
                  ) : (
                    <UploadIcon aria-hidden='true' className='size-4' />
                  )}
                  {t(`skillsPage.new.${item}`)}
                </span>
                <span className='block text-xs text-muted-foreground'>
                  {t(`skillsPage.new.${item}Hint`)}
                </span>
              </span>
            </label>
          ))}
        </RadioGroup>
      </fieldset>
      <div className='flex flex-col-reverse gap-2 sm:flex-row sm:justify-end'>
        <Button type='button' variant='outline' onClick={() => void close()}>
          {t('actions.cancel')}
        </Button>
        <Button type='submit' disabled={create.isPending}>
          {create.isPending ? <Spinner data-icon='inline-start' /> : null}
          {start === 'zip'
            ? t('skillsPage.new.chooseZip')
            : t('skillsPage.new.create')}
        </Button>
      </div>
    </form>
  );
}
