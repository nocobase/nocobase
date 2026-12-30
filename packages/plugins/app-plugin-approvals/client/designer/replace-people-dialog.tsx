/**
 * Replaces one person with another in every step that names them (ui.md 5.4): people filling a placeholder and people
 * in the conditions this environment put in place of the defaults alike.
 */
import { cn } from 'cn';
import { useState, type ReactElement } from 'react';

import { Badge } from '#components/ui/badge';
import { Button } from '#components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '#components/ui/dialog';
import { Avatar } from '../components/flow-diagram/node-visuals.js';
import { PersonPicker } from '../components/person-picker.js';
import type { PersonRef } from '../lib/api.js';
import { useApprovalFlowsTranslation } from '../lib/i18n.js';
import type { ApprovalUserRef, EnvPatch } from '../../shared/definition.js';
import {
  namedPeople,
  replacePatch,
  stepsWith,
  type PeopleStep,
} from './people-steps.js';

export interface ReplacePeopleDialogProps {
  readonly steps: readonly PeopleStep[];
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  /** Saves the change; false keeps the dialog open. */
  readonly onReplace: (
    patch: EnvPatch,
    from: ApprovalUserRef,
    to: ApprovalUserRef,
  ) => Promise<boolean>;
}

export function ReplacePeopleDialog({
  open,
  onOpenChange,
  ...props
}: ReplacePeopleDialogProps): ReactElement {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='sm:max-w-xl'>
        {open ? (
          <ReplaceForm {...props} onClose={() => onOpenChange(false)} />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function ReplaceForm({
  steps,
  onReplace,
  onClose,
}: Pick<ReplacePeopleDialogProps, 'steps' | 'onReplace'> & {
  readonly onClose: () => void;
}): ReactElement {
  const { t } = useApprovalFlowsTranslation();
  const named = namedPeople(steps);
  const [fromId, setFromId] = useState<string>();
  const [to, setTo] = useState<PersonRef>();
  const [busy, setBusy] = useState(false);
  const from = named.find((person) => person.id === fromId);
  const replace = async (): Promise<void> => {
    if (!from || !to) return;
    setBusy(true);
    const done = await onReplace(replacePatch(steps, from.id, to), from, to);
    setBusy(false);
    if (done) onClose();
  };
  return (
    <>
      <DialogHeader>
        <DialogTitle>{t('admin.environmentPeople.replaceTitle')}</DialogTitle>
        <DialogDescription>
          {t('admin.environmentPeople.replaceDescription')}
        </DialogDescription>
      </DialogHeader>
      <div className='grid min-w-0 gap-4 sm:grid-cols-2'>
        <div className='grid min-w-0 content-start gap-2'>
          <p className='text-sm font-medium'>
            {t('admin.environmentPeople.replaceFrom')}
          </p>
          <div
            role='group'
            aria-label={t('admin.environmentPeople.replaceFrom')}
            className='max-h-60 overflow-y-auto rounded-md border'
          >
            {named.map((person) => (
              <Button
                key={person.id}
                type='button'
                variant='ghost'
                aria-pressed={person.id === fromId}
                disabled={busy}
                onClick={() => {
                  setFromId(person.id);
                  if (to?.id === person.id) setTo(undefined);
                }}
                className={cn(
                  'h-auto w-full justify-start rounded-none px-3 py-2 font-normal',
                  person.id === fromId && 'bg-muted',
                )}
              >
                <Avatar person={person} />
                <span className='min-w-0 flex-1 truncate text-left'>
                  {person.nickname}
                </span>
                <Badge variant='secondary'>
                  {stepsWith(steps, person.id).length}
                </Badge>
              </Button>
            ))}
          </div>
        </div>
        <div className='grid min-w-0 content-start gap-2'>
          <label htmlFor='replace-people-to' className='text-sm font-medium'>
            {t('admin.environmentPeople.replaceTo')}
          </label>
          <PersonPicker
            id='replace-people-to'
            value={to ? [to] : []}
            onChange={(people) => setTo(people[0])}
            {...(fromId ? { exclude: [fromId] } : {})}
          />
        </div>
      </div>
      {from ? (
        <p className='text-sm'>
          {t('admin.environmentPeople.replaceSteps', {
            name: from.nickname,
            steps: stepsWith(steps, from.id)
              .map((step) => step.name)
              .join(t('center.people.separator')),
          })}
        </p>
      ) : null}
      <DialogFooter>
        <Button variant='outline' disabled={busy} onClick={onClose}>
          {t('center.dialog.cancel')}
        </Button>
        <Button disabled={busy || !from || !to} onClick={() => void replace()}>
          {t('admin.environmentPeople.replaceAction')}
        </Button>
      </DialogFooter>
    </>
  );
}
