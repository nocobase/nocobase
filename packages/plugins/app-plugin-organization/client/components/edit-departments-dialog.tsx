/**
 * "Change departments": one person's whole list of departments, one row each with the department, whether
 * they are its department manager and whether it is their primary department. Rows are added with "Add department"
 * and removed with "Remove"; a lone row is the primary one. A row without a department or a list without a primary
 * department is explained and cannot be saved. While the rows are complete, the server previews the save (`dryRun`)
 * and the dialog lists what it changes and what it warns about; nothing changed means nothing to save. While a new
 * preview loads, the previous one stays in place, dimmed, and the dialog hangs from a fixed top edge rather than
 * being centred, so a preview that grows or shrinks never moves the rows the pointer is on.
 */
import { cn } from 'cn';
import { PlusIcon } from 'lucide-react';
import { useId, useMemo, useRef, useState, type ReactElement } from 'react';

import {
  useLoad,
  useOrganizationApi,
  type DepartmentRow,
  type MemberView,
  type UserDepartmentsResult,
} from '../lib/api.js';
import { useOrganizationTranslation } from '../lib/i18n.js';
import type { DepartmentNode } from '../lib/tree.js';
import { ChangeError, ChangePreview } from './change-preview.js';
import {
  DepartmentCombobox,
  departmentChoices,
} from './department-combobox.js';
import { Button } from './ui/button.js';
import { Checkbox } from './ui/checkbox.js';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from './ui/dialog.js';
import { Label } from './ui/label.js';
import { Spinner } from './ui/spinner.js';

interface Row extends DepartmentRow {
  /** Stable across edits, so focus and the radio selection follow the row. */
  readonly key: number;
}

export interface EditDepartmentsDialogProps {
  /** The person whose departments are edited; the dialog is open while set. */
  readonly member?: MemberView;
  readonly roots: readonly DepartmentNode[];
  readonly onSaved: (result: UserDepartmentsResult) => void;
  readonly onClose: () => void;
}

function initialRows(member: MemberView | undefined): Row[] {
  if (!member?.departments.length)
    return [{ key: 0, departmentId: '', isMain: true, isHead: false }];
  return member.departments.map((row, key) => ({
    key,
    departmentId: row.id,
    isMain: row.isMain,
    isHead: row.isHead,
  }));
}

export function EditDepartmentsDialog({
  member,
  roots,
  onSaved,
  onClose,
}: EditDepartmentsDialogProps): ReactElement {
  const { t } = useOrganizationTranslation();
  const api = useOrganizationApi();
  const id = useId();
  const choices = useMemo(() => departmentChoices(roots), [roots]);
  const [rows, setRows] = useState<readonly Row[]>(() => initialRows(member));
  // Added rows count down from -1, so their keys never meet the 0, 1, 2… of the person's existing rows.
  const [next, setNext] = useState(-1);
  const addButton = useRef<HTMLButtonElement>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<unknown>();
  // The last person stays shown while the dialog closes, so its content does not change during the exit animation.
  const [shown, setShown] = useState(member);
  const [opened, setOpened] = useState(member !== undefined);
  // The last settled preview of this opening, kept on screen while the next one loads.
  const [settled, setSettled] = useState<{
    readonly data?: UserDepartmentsResult;
    readonly error?: unknown;
  }>();
  if (member && (!opened || member !== shown)) {
    // Start from the person's current departments each time the dialog opens.
    setShown(member);
    setOpened(true);
    setRows(initialRows(member));
    setError(undefined);
    setSettled(undefined);
  } else if (!member && opened) setOpened(false);
  const person = member ?? shown;
  const account = person?.user.username ?? person?.user.email ?? '';

  const problem = rows.some((row) => !row.departmentId)
    ? t('changes.missingDepartment')
    : rows.length && !rows.some((row) => row.isMain)
      ? t('changes.missingMain')
      : undefined;
  const payload = rows.map(({ departmentId, isMain, isHead }) => ({
    departmentId,
    isMain,
    isHead,
  }));
  const preview = useLoad(
    () => api.updateUserDepartments(member?.user.id ?? '', payload, true),
    `${member?.user.id ?? ''}:${JSON.stringify(payload)}`,
    { enabled: member !== undefined && !problem },
  );
  if (
    member &&
    !problem &&
    !preview.loading &&
    (preview.data !== settled?.data || preview.error !== settled?.error)
  ) {
    setSettled({ data: preview.data, error: preview.error });
  }
  const result = problem || preview.loading ? undefined : preview.data;
  const used = new Set(rows.map((row) => row.departmentId).filter(Boolean));

  const update = (key: number, change: Partial<DepartmentRow>) =>
    setRows((current) =>
      current.map((row) => (row.key === key ? { ...row, ...change } : row)),
    );
  const remove = (key: number) => {
    setRows((current) => {
      const left = current.filter((row) => row.key !== key);
      return left.length === 1 ? [{ ...left[0], isMain: true }] : left;
    });
    // The removed row takes its focused button with it.
    addButton.current?.focus();
  };
  const add = () => {
    setRows((current) => [
      ...current,
      { key: next, departmentId: '', isMain: !current.length, isHead: false },
    ]);
    setNext((value) => value - 1);
  };
  const save = async () => {
    if (!member || problem || !result?.changes.length || pending) return;
    setPending(true);
    setError(undefined);
    try {
      onSaved(await api.updateUserDepartments(member.user.id, payload, false));
      onClose();
    } catch (reason) {
      setError(reason);
    } finally {
      setPending(false);
    }
  };
  const mainKey = rows.find((row) => row.isMain)?.key;

  return (
    <Dialog
      open={member !== undefined}
      onOpenChange={(open) => {
        if (!open && !pending) onClose();
      }}
    >
      {/* Hung from the top: a centred dialog would move every row by half of each change in the preview's height. */}
      <DialogContent className='top-[max(1rem,8dvh)] max-h-[calc(100dvh-max(1rem,8dvh)-1rem)] translate-y-0 sm:max-w-3xl'>
        <DialogHeader>
          <DialogTitle>
            {t('changes.editTitle', { name: person?.user.nickname ?? '' })}
          </DialogTitle>
          {account ? (
            <p className='text-sm font-medium wrap-anywhere'>
              {t('changes.editAccount', { account })}
            </p>
          ) : null}
          <DialogDescription>{t('changes.editDescription')}</DialogDescription>
        </DialogHeader>
        <div className='grid min-w-0 gap-3'>
          {/* Native radios sharing a name: a composite radio group around the rows would take the checkboxes out of the tab order. */}
          <div className='divide-y rounded-lg border'>
            {rows.length === 0 ? (
              <p className='p-3 text-sm text-muted-foreground'>
                {t('changes.noRows')}
              </p>
            ) : null}
            {rows.map((row, index) => (
              <div
                key={row.key}
                className='flex flex-wrap items-center gap-x-4 gap-y-2 p-2.5'
              >
                <div className='min-w-48 flex-1'>
                  <DepartmentCombobox
                    items={choices}
                    value={row.departmentId}
                    disabled={used}
                    label={t('changes.departmentRow', { index: index + 1 })}
                    onChange={(departmentId) =>
                      update(row.key, { departmentId })
                    }
                  />
                </div>
                <div className='flex items-center gap-2'>
                  <Checkbox
                    id={`${id}-head-${row.key}`}
                    checked={row.isHead}
                    onCheckedChange={(checked) =>
                      update(row.key, { isHead: checked === true })
                    }
                  />
                  <Label
                    htmlFor={`${id}-head-${row.key}`}
                    className='font-normal'
                  >
                    {t('changes.head')}
                  </Label>
                </div>
                <div className='flex items-center gap-2'>
                  <input
                    type='radio'
                    id={`${id}-main-${row.key}`}
                    name={`${id}-main`}
                    checked={row.key === mainKey}
                    onChange={() =>
                      setRows((current) =>
                        current.map((item) => ({
                          ...item,
                          isMain: item.key === row.key,
                        })),
                      )
                    }
                    className='size-4 shrink-0 accent-primary outline-none focus-visible:ring-3 focus-visible:ring-ring/50'
                  />
                  <Label
                    htmlFor={`${id}-main-${row.key}`}
                    className='font-normal'
                  >
                    {t('changes.main')}
                  </Label>
                </div>
                <Button
                  variant='outline'
                  size='sm'
                  className='text-destructive'
                  aria-label={t('changes.removeRow', { index: index + 1 })}
                  onClick={() => remove(row.key)}
                >
                  {t('changes.remove')}
                </Button>
              </div>
            ))}
          </div>
          <div>
            <Button ref={addButton} variant='outline' size='sm' onClick={add}>
              <PlusIcon />
              {t('changes.addRow')}
            </Button>
          </div>
          {problem ? (
            <p role='alert' className='text-sm text-destructive'>
              {problem}
            </p>
          ) : settled ? (
            <div
              aria-busy={preview.loading || undefined}
              className={cn(
                'transition-opacity',
                preview.loading && 'opacity-60',
              )}
            >
              {settled.error ? (
                <ChangeError error={settled.error} />
              ) : settled.data?.changes.length ? (
                <ChangePreview
                  changes={settled.data.changes}
                  warnings={settled.data.warnings}
                />
              ) : settled.data ? (
                <p className='text-sm text-muted-foreground'>
                  {t('changes.nothing')}
                </p>
              ) : null}
            </div>
          ) : null}
          {error ? <ChangeError error={error} /> : null}
        </div>
        <DialogFooter>
          <Button variant='outline' disabled={pending} onClick={onClose}>
            {t('actions.cancel')}
          </Button>
          <Button
            disabled={pending || !result?.changes.length}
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
