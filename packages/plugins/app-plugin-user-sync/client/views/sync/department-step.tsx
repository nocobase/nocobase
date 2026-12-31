import { useToaster } from '@nocobase/app-client';
import { useLocale, useTranslation } from '@nocobase/i18n/client';
import { CircleAlertIcon } from 'lucide-react';
import { memo, useEffect, useId, useMemo, type ReactElement } from 'react';

import type { ReviewDepartment } from '../../../shared/runs.js';
import { Alert, AlertDescription } from '../../components/ui/alert.js';
import { Button } from '../../components/ui/button.js';
import { Input } from '../../components/ui/input.js';
import type { TreeNode } from '../../lib/picker-tree.js';
import { USER_SYNC_NAMESPACE } from '../../namespace.js';
import { DepartmentTable } from '../runs/department-table.js';
import { useRunText } from '../runs/run-text.js';
import { ActionSelect, type ActionOption } from './action-select.js';
import {
  decidable,
  fatesOf,
  nameProblems,
  renameTo,
  reviewLines,
  type DepartmentChoice,
  type NameProblem,
  type ReviewLine,
} from './department-choices.js';
import type { SyncProcess } from './use-sync.js';

const IGNORE_ONCE: DepartmentChoice = { action: 'ignoreOnce' };

const hasReviews = ({ children }: TreeNode<ReviewLine>): boolean =>
  children.some((child) => child.item.department || hasReviews(child));

/** The departments whose name another one has in the same place, each with what to do about it. */
export function DepartmentReviewContent({
  sync: { departments: review, departmentChoices: choices, ...sync },
}: {
  readonly sync: SyncProcess;
}): ReactElement {
  const { t } = useTranslation(USER_SYNC_NAMESPACE);
  const { locale } = useLocale();
  const toaster = useToaster();
  const text = useRunText();
  const { departments } = review;
  const { chooseDepartments, refusedDepartments, problem } = sync;
  const disabled = !!sync.pending;
  const lines = useMemo(
    () => reviewLines(departments, locale),
    [departments, locale],
  );
  const fates = useMemo(() => fatesOf(lines, choices), [lines, choices]);
  const problems = useMemo(
    () => nameProblems(review, choices, decidable(lines, choices)),
    [review, lines, choices],
  );

  // The first one refused, wherever it is. Refusing again gives another array.
  const revealed = useMemo(() => {
    const line = lines.find(
      ({ department }) =>
        department && refusedDepartments.includes(department.position),
    );
    return line ? { id: line.id } : undefined;
    // Not again while they are corrected one by one.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sync.attempt]);
  useEffect(() => {
    if (revealed)
      document
        .querySelector<HTMLElement>(
          '[data-review-departments] [aria-invalid="true"]',
        )
        ?.focus();
  }, [revealed]);

  const renamable = departments.filter(
    ({ canRename, position }) =>
      canRename && choices.get(position)?.action !== 'rename',
  );
  const renameAll = () => {
    chooseDepartments(
      new Map(
        renamable.map((department) => [
          department.position,
          renameTo(department),
        ]),
      ),
    );
    toaster.show({
      type: 'success',
      title: t('departments.renamedInBulk', {
        count: renamable.length,
        value: text.number(renamable.length),
      }),
    });
  };
  const ignoreAll = () => {
    chooseDepartments(
      new Map(
        departments.map(({ position }) => [
          position,
          { action: 'ignoreAlways' },
        ]),
      ),
    );
    toaster.show({
      type: 'success',
      title: t('departments.ignoredAll', {
        count: departments.length,
        value: text.number(departments.length),
      }),
    });
  };
  return (
    <>
      {problem ? (
        <Alert variant='destructive'>
          <CircleAlertIcon />
          <AlertDescription>{problem}</AlertDescription>
        </Alert>
      ) : null}
      {departments.length > 1 ? (
        <div className='flex flex-wrap justify-end gap-2'>
          <Button
            variant='outline'
            disabled={disabled || renamable.length === 0}
            onClick={renameAll}
          >
            {t('departments.renameInBulk')}
          </Button>
          <Button
            variant='outline'
            disabled={
              disabled ||
              departments.every(
                ({ position }) =>
                  choices.get(position)?.action === 'ignoreAlways',
              )
            }
            onClick={ignoreAll}
          >
            {t('review.ignoreAll')}
          </Button>
        </div>
      ) : null}
      <div data-review-departments=''>
        <DepartmentTable
          items={lines}
          columns={[
            t('departments.source'),
            t('departments.existing'),
            t('review.action'),
          ]}
          isMuted={({ department }) => !department}
          startsFolded={(node) => node.item.fromSource && !hasReviews(node)}
          revealed={revealed}
          labelsOnPhone
          renderCells={({ id, department, fromSource }) => {
            if (!fromSource) return null;
            const { fate, follows } = fates.get(id)!;
            return [
              department ? (
                <Existing key='existing' department={department} />
              ) : null,
              department && !follows ? (
                <DepartmentAction
                  key='action'
                  department={department}
                  choice={choices.get(department.position) ?? IGNORE_ONCE}
                  problem={problems.get(department.position)}
                  refused={refusedDepartments.includes(department.position)}
                  disabled={disabled}
                  choose={chooseDepartments}
                />
              ) : (
                <span key='action' className='text-muted-foreground'>
                  {t(`departments.fate.${fate}`)}
                </span>
              ),
            ];
          }}
        />
      </div>
      {lines.some(({ fromSource }) => !fromSource) ? (
        <p className='text-sm text-muted-foreground'>{t('departments.hint')}</p>
      ) : null}
    </>
  );
}

function Existing({
  department: {
    existing: { name, sourceName, wasSynced },
  },
}: {
  readonly department: ReviewDepartment;
}): ReactElement {
  const { t } = useTranslation(USER_SYNC_NAMESPACE);
  const owner = sourceName
    ? t('departments.syncedBy', { name: sourceName })
    : wasSynced
      ? t('departments.syncedBefore')
      : undefined;
  return (
    <div className='flex min-w-0 flex-col py-0.5'>
      <span className='wrap-anywhere'>{name}</span>
      {owner ? (
        <span className='text-xs wrap-anywhere text-muted-foreground'>
          {owner}
        </span>
      ) : null}
    </div>
  );
}

/** Not rendered again while another department is chosen or named: there can be thousands. */
const DepartmentAction = memo(function DepartmentAction({
  department,
  choice,
  problem,
  refused,
  disabled,
  choose,
}: {
  readonly department: ReviewDepartment;
  readonly choice: DepartmentChoice;
  readonly problem: NameProblem | undefined;
  readonly refused: boolean;
  readonly disabled: boolean;
  readonly choose: SyncProcess['chooseDepartments'];
}): ReactElement {
  const { t } = useTranslation(USER_SYNC_NAMESPACE);
  const errorId = useId();
  const { name, existing, canRename, stays, position } = department;
  const onChoose = (next: DepartmentChoice) =>
    choose(new Map([[position, next]]));
  const options: readonly ActionOption<DepartmentChoice>[] = [
    {
      value: 'rename',
      label: t('action.rename'),
      note: canRename
        ? t('action.renameNote')
        : t('action.renameBlocked', { name: existing.sourceName }),
      disabled: !canRename,
      choice: renameTo(department),
    },
    {
      value: 'ignoreOnce',
      label: t('action.ignoreOnce'),
      note: t(stays ? 'action.stayOnce' : 'action.departmentOnce'),
      choice: IGNORE_ONCE,
    },
    {
      value: 'ignoreAlways',
      label: t('action.ignoreAlways'),
      note: t(stays ? 'action.stayAlways' : 'action.departmentAlways'),
      choice: { action: 'ignoreAlways' },
    },
  ];
  const renames = choice.action === 'rename';
  return (
    <div className='flex flex-wrap items-start gap-2'>
      <ActionSelect
        label={t('action.of', { name })}
        value={choice.action}
        options={options}
        invalid={refused && !renames}
        disabled={disabled}
        className='md:w-44'
        onChoose={onChoose}
      />
      {renames ? (
        <div className='min-w-44 flex-1 space-y-1'>
          <Input
            aria-label={t('departments.newName', { name: existing.name })}
            placeholder={t('departments.newNamePlaceholder')}
            value={choice.newName ?? ''}
            disabled={disabled}
            aria-invalid={!!problem || refused || undefined}
            aria-describedby={problem ? errorId : undefined}
            onChange={(event) =>
              onChoose({ action: 'rename', newName: event.target.value })
            }
          />
          {problem ? (
            <p id={errorId} className='text-sm text-destructive'>
              {t(`departments.problem.${problem}`)}
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
});
