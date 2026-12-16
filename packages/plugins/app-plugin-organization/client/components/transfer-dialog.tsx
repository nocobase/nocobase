/**
 * "Change departments in bulk": the selected people's primary department moves to one department. Their
 * previous primary department is removed by default or kept as another department; their other departments stay.
 * Once a department is chosen, the server previews the save (`dryRun`): one line per person, skipped people included,
 * and the departments left without a department manager. When everyone would be skipped there is nothing to save.
 */
import { useId, useState, type ReactElement } from 'react';

import {
  useLoad,
  useOrganizationApi,
  type TransferResult,
} from '../lib/api.js';
import { useOrganizationTranslation } from '../lib/i18n.js';
import type { DepartmentNode } from '../lib/tree.js';
import { ChangeError, ChangePreview } from './change-preview.js';
import { DepartmentSelect } from './department-options.js';
import { Button } from './ui/button.js';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from './ui/dialog.js';
import { Label } from './ui/label.js';
import { RadioGroup, RadioGroupItem } from './ui/radio-group.js';
import { Spinner } from './ui/spinner.js';

export interface TransferDialogProps {
  readonly open: boolean;
  readonly userIds: readonly string[];
  readonly roots: readonly DepartmentNode[];
  readonly onSaved: (result: TransferResult) => void;
  readonly onClose: () => void;
}

export function TransferDialog({
  open,
  userIds,
  roots,
  onSaved,
  onClose,
}: TransferDialogProps): ReactElement {
  const { t } = useOrganizationTranslation();
  const api = useOrganizationApi();
  const id = useId();
  const [departmentId, setDepartmentId] = useState('');
  const [previousMain, setPreviousMain] = useState<'end' | 'keep'>('end');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<unknown>();
  const [opened, setOpened] = useState(open);
  if (open !== opened) {
    setOpened(open);
    if (open) {
      setDepartmentId('');
      setPreviousMain('end');
      setError(undefined);
    }
  }
  const input = { userIds, departmentId, previousMain };
  const preview = useLoad(
    () => api.transferMembers({ ...input, dryRun: true }),
    JSON.stringify(input),
    { enabled: open && departmentId !== '' && userIds.length > 0 },
  );
  const result = departmentId ? preview.data : undefined;
  const save = async () => {
    if (!result?.done.length || pending) return;
    setPending(true);
    setError(undefined);
    try {
      onSaved(await api.transferMembers({ ...input, dryRun: false }));
      onClose();
    } catch (reason) {
      setError(reason);
    } finally {
      setPending(false);
    }
  };
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next && !pending) onClose();
      }}
    >
      <DialogContent className='sm:max-w-xl'>
        <DialogHeader>
          <DialogTitle>{t('changes.batchTitle')}</DialogTitle>
          <DialogDescription>
            {t('changes.batchDescription', { count: userIds.length })}
          </DialogDescription>
        </DialogHeader>
        <div className='grid min-w-0 gap-4'>
          <div className='grid gap-2'>
            <span className='text-sm font-medium'>{t('changes.newMain')}</span>
            <DepartmentSelect
              roots={roots}
              value={departmentId}
              label={t('changes.newMain')}
              onChange={setDepartmentId}
            />
          </div>
          <div className='grid gap-2'>
            <span id={`${id}-previous`} className='text-sm font-medium'>
              {t('changes.previousMain')}
            </span>
            <RadioGroup
              aria-labelledby={`${id}-previous`}
              value={previousMain}
              onValueChange={(value) =>
                setPreviousMain(value === 'keep' ? 'keep' : 'end')
              }
              className='flex flex-wrap gap-x-6 gap-y-2'
            >
              {(['end', 'keep'] as const).map((value) => (
                <div key={value} className='flex items-center gap-2'>
                  <RadioGroupItem id={`${id}-${value}`} value={value} />
                  <Label htmlFor={`${id}-${value}`} className='font-normal'>
                    {t(`changes.previous.${value}`)}
                  </Label>
                </div>
              ))}
            </RadioGroup>
          </div>
          {preview.error && !preview.loading && departmentId ? (
            <ChangeError error={preview.error} />
          ) : result ? (
            <ChangePreview
              changes={result.changes}
              warnings={result.warnings}
            />
          ) : null}
          {error ? <ChangeError error={error} /> : null}
        </div>
        <DialogFooter>
          <Button variant='outline' disabled={pending} onClick={onClose}>
            {t('actions.cancel')}
          </Button>
          <Button
            disabled={pending || preview.loading || !result?.done.length}
            onClick={() => void save()}
          >
            {pending ? <Spinner /> : null}
            {t('actions.save')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
