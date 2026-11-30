/**
 * "New skill" on the Skills page: its name and what it is for, written into SKILL.md's front matter so nobody writes
 * YAML, and where it starts — the template (when to use, steps, examples), opened in the editor, or a zip of an
 * existing skill directory, imported at once.
 */
import { useTranslation } from '@nocobase/i18n/client';
import { FileArchiveIcon, FileTextIcon } from 'lucide-react';
import { useState, type ReactElement } from 'react';
import { useNavigate } from 'react-router';

import { skillNameProblem } from '../../../shared/skill-markdown.js';
import type { SkillView } from '../../../shared/skills.js';
import { Button } from '../../components/ui/button.js';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../../components/ui/dialog.js';
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from '../../components/ui/field.js';
import { Input } from '../../components/ui/input.js';
import { Textarea } from '../../components/ui/textarea.js';
import { cn } from 'cn';
import { ImportSkillButton } from './import-button.js';

type Start = 'template' | 'zip';

export function NewSkillDialog({
  open,
  onOpenChange,
  onImported,
}: {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly onImported: (skill: SkillView) => void;
}): ReactElement {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [start, setStart] = useState<Start>('template');
  const [tried, setTried] = useState(false);
  const nameProblem = name.trim() ? skillNameProblem(name.trim()) : null;
  const missing = !name.trim() || !description.trim();
  const create = () => {
    setTried(true);
    if (missing || nameProblem) return;
    const search = new URLSearchParams({
      name: name.trim(),
      description: description.trim(),
    });
    onOpenChange(false);
    void navigate(`new?${search.toString()}`);
  };
  const choices: readonly (readonly [Start, typeof FileTextIcon])[] = [
    ['template', FileTextIcon],
    ['zip', FileArchiveIcon],
  ];
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='sm:max-w-lg' data-testid='new-skill-dialog'>
        <DialogHeader>
          <DialogTitle>{t('skills.newDialog.title')}</DialogTitle>
          <DialogDescription>
            {t('skills.newDialog.description')}
          </DialogDescription>
        </DialogHeader>
        <div className='flex flex-col gap-4'>
          <div
            role='radiogroup'
            aria-label={t('skills.newDialog.start')}
            className='grid grid-cols-1 gap-2 sm:grid-cols-2'
          >
            {choices.map(([value, Icon]) => (
              <button
                key={value}
                type='button'
                role='radio'
                aria-checked={start === value}
                data-testid={`new-skill-start-${value}`}
                onClick={() => setStart(value)}
                className={cn(
                  'flex flex-col items-start gap-1 rounded-lg border p-3 text-left text-sm transition-colors outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50',
                  start === value && 'border-primary bg-primary/5',
                )}
              >
                <span className='flex items-center gap-2 font-medium'>
                  <Icon className='size-4' aria-hidden='true' />
                  {t(`skills.newDialog.${value}`)}
                </span>
                <span className='text-muted-foreground'>
                  {t(`skills.newDialog.${value}Hint`)}
                </span>
              </button>
            ))}
          </div>
          {start === 'template' ? (
            <>
              <Field
                data-invalid={
                  (tried && !name.trim()) || nameProblem ? true : undefined
                }
              >
                <FieldLabel htmlFor='new-skill-name'>
                  {t('skills.newDialog.name')}
                </FieldLabel>
                <Input
                  id='new-skill-name'
                  className='font-mono'
                  value={name}
                  placeholder='customer-followup'
                  aria-invalid={
                    (tried && !name.trim()) || nameProblem ? true : undefined
                  }
                  onChange={(event) => setName(event.target.value)}
                />
                {nameProblem || (tried && !name.trim()) ? (
                  <FieldError>{t('skills.newDialog.nameInvalid')}</FieldError>
                ) : (
                  <FieldDescription>
                    {t('skills.newDialog.nameHint')}
                  </FieldDescription>
                )}
              </Field>
              <Field
                data-invalid={tried && !description.trim() ? true : undefined}
              >
                <FieldLabel htmlFor='new-skill-description'>
                  {t('skills.newDialog.what')}
                </FieldLabel>
                <Textarea
                  id='new-skill-description'
                  rows={3}
                  value={description}
                  aria-invalid={tried && !description.trim() ? true : undefined}
                  onChange={(event) => setDescription(event.target.value)}
                />
                {tried && !description.trim() ? (
                  <FieldError>{t('skills.newDialog.whatRequired')}</FieldError>
                ) : (
                  <FieldDescription>
                    {t('skills.newDialog.whatHint')}
                  </FieldDescription>
                )}
              </Field>
            </>
          ) : (
            <p className='text-sm text-muted-foreground'>
              {t('skills.newDialog.zipNote')}
            </p>
          )}
        </div>
        <DialogFooter>
          <Button variant='outline' onClick={() => onOpenChange(false)}>
            {t('actions.cancel')}
          </Button>
          {start === 'template' ? (
            <Button onClick={create} data-testid='new-skill-create'>
              {t('skills.newDialog.create')}
            </Button>
          ) : (
            <ImportSkillButton
              variant='default'
              onImported={(skill) => {
                onOpenChange(false);
                onImported(skill);
              }}
            />
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
