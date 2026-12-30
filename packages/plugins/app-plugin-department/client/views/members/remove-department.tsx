import { useToaster } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import { ArrowRightIcon } from 'lucide-react';
import { useMemo, useRef, useState, type ReactElement } from 'react';
import { useParams } from 'react-router';

import { useConfirm, useDiscardGuard } from '../../components/confirm.js';
import { LoadingRows } from '../../components/department-frame.js';
import { DepartmentField, TargetField } from '../../components/fields.js';
import { RouteDrawer } from '../../components/route-drawer.js';
import { Button } from '../../components/ui/button.js';
import { Checkbox } from '../../components/ui/checkbox.js';
import { Label } from '../../components/ui/label.js';
import {
  ToggleGroup,
  ToggleGroupItem,
} from '../../components/ui/toggle-group.js';
import { useEditorSession } from '../../hooks/use-department-workspace.js';
import {
  useDepartmentApi,
  useLoad,
  type Assignment,
  type DepartmentDetail,
  type MemberRow,
  type MemberTarget,
  type RemoveDepartmentInput,
} from '../../lib/api.js';
import { describeError, type DepartmentError } from '../../lib/errors.js';
import { submitEditor } from '../../lib/workspace.js';
import { DEPARTMENT_NAMESPACE } from '../../namespace.js';
import { ErrorBar, OverlayFooter, SessionHeader } from './shared.js';
import { useBackToList, useMembersContext } from './context.js';

const LEAVE = '$leave';
const PAGE_SIZE = 50;

const encode = (target: MemberTarget | undefined): string | null =>
  target === undefined
    ? null
    : target === 'leave'
      ? LEAVE
      : target.departmentId;
const same = (a: MemberTarget | undefined, b: MemberTarget | undefined) =>
  encode(a) === encode(b);

/** One member's assignment in the department being deleted, as the panel lists it. */
interface Leaving {
  readonly assignment: Assignment;
  readonly name: string;
}

/**
 * Delete "<department>" (`departments/:departmentId/remove`): where each member goes, with a default for everyone
 * (including members not loaded yet) and exceptions per row or for the selected rows, and what happens to records
 * that belonged to the department. The server re-reads the members under its lock and refuses with `MEMBERS_CHANGED`
 * when they changed after the panel opened.
 */
export function RemoveDepartment(): ReactElement {
  const { departmentId } = useParams();
  const { t } = useTranslation(DEPARTMENT_NAMESPACE);
  const api = useDepartmentApi();
  const [attempt, setAttempt] = useState(0);
  const detail = useLoad(
    () => api.department(departmentId!),
    `remove#${departmentId}#${attempt}`,
  );
  if (!detail.data)
    return (
      <RouteDrawer title={t('remove.waiting')}>
        {detail.error ? (
          <ErrorBar error={describeError(detail.error)} />
        ) : (
          <LoadingRows rows={4} />
        )}
      </RouteDrawer>
    );
  return (
    <RemovePanel
      key={`${detail.data.membersVersion}#${attempt}`}
      detail={detail.data}
      onMembersChanged={() => setAttempt((value) => value + 1)}
    />
  );
}

function RemovePanel({
  detail,
  onMembersChanged,
}: {
  readonly detail: DepartmentDetail;
  readonly onMembersChanged: () => void;
}): ReactElement {
  const { t } = useTranslation(DEPARTMENT_NAMESPACE);
  const api = useDepartmentApi();
  const toaster = useToaster();
  const context = useMembersContext();
  const back = useBackToList();
  const { confirm, element } = useConfirm();
  const session = useEditorSession({
    kind: 'department',
    id: detail.id,
    mode: 'remove',
    data: detail,
  });
  // The first page loads with the panel; Load more appends the next pages as the viewer asks for them.
  const first = useLoad(
    () =>
      api.members({
        departmentId: detail.id,
        includeDescendants: false,
        page: 1,
        pageSize: PAGE_SIZE,
      }),
    `remove-members#${detail.id}`,
  );
  // Pages after the first, in order; a click while one loads is ignored, so no page is read twice or skipped.
  const [more, setMore] = useState<readonly (readonly MemberRow[])[]>([]);
  const [moreState, setMoreState] = useState<'idle' | 'loading' | 'failed'>(
    'idle',
  );
  const busy = useRef(false);
  const loaded = useMemo(() => {
    const seen = new Set<string>();
    return [first.data?.data ?? [], ...more]
      .flat()
      .filter((row) => !seen.has(row.user.id) && !!seen.add(row.user.id));
  }, [first.data, more]);
  const listedTotal = first.data?.meta.total ?? 0;
  const loadMore = async () => {
    if (busy.current) return;
    busy.current = true;
    setMoreState('loading');
    try {
      const next = await api.members({
        departmentId: detail.id,
        includeDescendants: false,
        page: more.length + 2,
        pageSize: PAGE_SIZE,
      });
      setMore((current) => [...current, next.data]);
      setMoreState('idle');
    } catch {
      // The destinations already chosen stay; the same page is asked for again on retry.
      setMoreState('failed');
    } finally {
      busy.current = false;
    }
  };
  const leaving: readonly Leaving[] = useMemo(
    () =>
      loaded.flatMap((row) =>
        row.assignments
          .filter((assignment) => assignment.departmentId === detail.id)
          .map((assignment) => ({ assignment, name: row.user.name })),
      ),
    [loaded, detail.id],
  );
  const [fallback, setFallback] = useState<MemberTarget>();
  const [exceptions, setExceptions] = useState<
    ReadonlyMap<string, MemberTarget>
  >(new Map());
  const [checked, setChecked] = useState<ReadonlySet<string>>(new Set());
  const [records, setRecords] = useState<'transfer' | 'archive'>('transfer');
  const [recordsTo, setRecordsTo] = useState<string | null>(detail.parentId);
  // Set by a Delete without a department for the records, so the field is not marked before the viewer tried.
  const [recordsAsked, setRecordsAsked] = useState(false);
  const recordsField = useRef<HTMLDivElement>(null);
  const [error, setError] = useState<DepartmentError>();
  const [pending, setPending] = useState(false);
  // Nothing here asks before leaving; browser back only stays while the department is being deleted, as `beforeClose` does.
  useDiscardGuard(false, pending);
  const total = detail.memberCount;
  const blocked = { [detail.id]: t('remove.thisDepartment') };
  const remaining = fallback ? 0 : Math.max(0, total - exceptions.size);
  const targetOf = (id: string) => exceptions.get(id) ?? fallback;
  const setException = (
    ids: Iterable<string>,
    target: MemberTarget | undefined,
  ) =>
    setExceptions((current) => {
      const next = new Map(current);
      for (const id of ids)
        // An exception equal to the default is no exception.
        if (target === undefined || same(target, fallback)) next.delete(id);
        else next.set(id, target);
      return next;
    });
  const recordsMissing = records === 'transfer' && !recordsTo;
  const submit = async () => {
    setError(undefined);
    if (remaining > 0 || !first.data) return;
    if (recordsMissing) {
      setRecordsAsked(true);
      recordsField.current?.querySelector('button')?.focus();
      return;
    }
    const agreed = await confirm({
      title: t('remove.confirmTitle', { name: detail.name }),
      description: session?.removal?.confirmation ?? t('remove.confirm'),
      confirmLabel: t('common.delete'),
      destructive: true,
    });
    if (!agreed) return;
    const groups = new Map<
      string,
      { to: MemberTarget; assignmentIds: string[] }
    >();
    for (const [id, target] of exceptions) {
      const key = encode(target)!;
      const group = groups.get(key) ?? { to: target, assignmentIds: [] };
      group.assignmentIds.push(id);
      groups.set(key, group);
    }
    const input: RemoveDepartmentInput = {
      members: {
        ...(fallback ? { default: fallback } : {}),
        groups: [...groups.values()],
        expected: { count: total, version: detail.membersVersion },
      },
      records:
        records === 'transfer'
          ? { mode: 'transfer', departmentId: recordsTo! }
          : { mode: 'archive' },
    };
    setPending(true);
    try {
      const result = await submitEditor(session, input, () =>
        api.removeDepartment(detail.id, input),
      );
      if (result.status === 'open') return;
      toaster.show({
        type: 'success',
        title: result.message ?? t('toast.departmentDeleted'),
      });
      context.reload();
      back({ department: null, page: null });
    } catch (failure) {
      const described = describeError(failure);
      if (described.reason === 'MEMBERS_CHANGED') {
        toaster.show({ type: 'warning', title: t(described.key) });
        onMembersChanged();
        context.reload();
        return;
      }
      setError(described);
    } finally {
      setPending(false);
    }
  };
  const allChecked =
    leaving.length > 0 &&
    leaving.every((item) => checked.has(item.assignment.id));
  return (
    <RouteDrawer
      beforeClose={() => !pending}
      title={t('remove.title', { name: detail.name })}
      description={session?.removal?.description ?? t('remove.description')}
      className='sm:max-w-3xl'
      footer={
        <OverlayFooter
          destructive
          submitLabel={t('common.delete')}
          pending={pending}
          disabled={remaining > 0 || !!first.error || !first.data}
          onSubmit={() => void submit()}
        />
      }
    >
      <ErrorBar error={error} />
      <SessionHeader session={session} />
      <div className='space-y-6'>
        <section className='space-y-3'>
          <div className='flex flex-wrap items-baseline justify-between gap-2'>
            <h3 className='font-medium'>
              {t('remove.members', { count: total })}
            </h3>
            {total > 0 ? (
              <span className='text-sm text-muted-foreground'>
                {t('remove.summary', {
                  count: total,
                  exceptions: exceptions.size,
                })}
              </span>
            ) : null}
          </div>
          {first.error ? (
            <div className='space-y-2 rounded-lg border border-dashed p-4 text-center text-sm'>
              <p className='text-destructive'>{t('remove.membersFailed')}</p>
              <Button variant='outline' size='sm' onClick={first.reload}>
                {t('common.retry')}
              </Button>
            </div>
          ) : total === 0 ? (
            <p className='rounded-lg border border-dashed p-4 text-center text-sm text-muted-foreground'>
              {t('remove.noMembers')}
            </p>
          ) : (
            <>
              <div className='flex flex-col gap-2 sm:flex-row sm:items-center'>
                <Label className='shrink-0'>{t('remove.setAll')}</Label>
                <div className='flex-1'>
                  <TargetField
                    label={t('remove.setAll')}
                    value={fallback}
                    placeholder={t('remove.choose')}
                    blocked={blocked}
                    onChange={(next) => {
                      setFallback(next);
                      // Exceptions that now match the default are dropped.
                      setExceptions((current) => {
                        const kept = new Map(current);
                        for (const [id, target] of current)
                          if (same(target, next)) kept.delete(id);
                        return kept;
                      });
                    }}
                  />
                </div>
              </div>
              {checked.size > 0 ? (
                <div className='flex flex-col gap-2 rounded-lg bg-muted/50 p-3 sm:flex-row sm:items-center'>
                  <span className='shrink-0 text-sm'>
                    {t('remove.setSelected')} ({checked.size})
                  </span>
                  <div className='flex-1'>
                    <TargetField
                      label={t('remove.setSelected')}
                      value={undefined}
                      placeholder={t('remove.choose')}
                      blocked={blocked}
                      onChange={(next) => {
                        if (!next) return;
                        setException(checked, next);
                        setChecked(new Set());
                      }}
                    />
                  </div>
                </div>
              ) : null}
              <ul className='divide-y overflow-hidden rounded-lg border bg-(--status-warning-background)/40'>
                <li className='flex items-center gap-3 px-3 py-2 text-sm text-muted-foreground'>
                  <Checkbox
                    aria-label={t('remove.selectAll')}
                    checked={allChecked}
                    onCheckedChange={(value) =>
                      setChecked(
                        value
                          ? new Set(leaving.map((item) => item.assignment.id))
                          : new Set(),
                      )
                    }
                  />
                  {t('remove.selectAll')}
                </li>
                {leaving.map(({ assignment, name }) => {
                  const tags = [
                    assignment.jobTitleName,
                    assignment.isLeader ? t('members.leaderTag') : null,
                    assignment.isPrimary ? t('member.primary') : null,
                  ].filter(Boolean);
                  return (
                    // ui-component-exception: editable disposition rows of a form, loaded page by page
                    <li
                      key={assignment.id}
                      className='flex flex-col gap-2 px-3 py-3 sm:flex-row sm:items-center'
                    >
                      <div className='flex min-w-0 flex-1 items-start gap-3'>
                        <Checkbox
                          className='mt-1'
                          aria-label={name}
                          checked={checked.has(assignment.id)}
                          onCheckedChange={(value) =>
                            setChecked((current) => {
                              const next = new Set(current);
                              if (value) next.add(assignment.id);
                              else next.delete(assignment.id);
                              return next;
                            })
                          }
                        />
                        <div className='min-w-0'>
                          <p className='font-medium'>{name}</p>
                          <p className='text-sm text-muted-foreground'>
                            {tags.join(' · ') || '—'}
                          </p>
                        </div>
                      </div>
                      <ArrowRightIcon className='hidden size-4 text-muted-foreground sm:block' />
                      <div className='w-full sm:w-72'>
                        <TargetField
                          label={t('remove.targetOf', { name })}
                          value={targetOf(assignment.id)}
                          placeholder={t('remove.choose')}
                          blocked={blocked}
                          onChange={(next) =>
                            setException([assignment.id], next)
                          }
                        />
                      </div>
                    </li>
                  );
                })}
              </ul>
              {first.loading || moreState === 'loading' ? (
                <LoadingRows rows={2} />
              ) : null}
              {first.data && loaded.length < listedTotal ? (
                <Button
                  variant='outline'
                  className='w-full'
                  disabled={moreState === 'loading'}
                  onClick={() => void loadMore()}
                >
                  {moreState === 'failed'
                    ? t('remove.loadMoreFailed')
                    : t('remove.loadMore', {
                        shown: loaded.length,
                        total: listedTotal,
                      })}
                </Button>
              ) : null}
              <p className='text-sm text-muted-foreground'>
                {t('remove.moveHint')}
              </p>
              {remaining > 0 ? (
                <p className='text-sm text-muted-foreground' role='status'>
                  {t('errors.MEMBER_DISPOSITION_REQUIRED', {
                    count: remaining,
                  })}
                </p>
              ) : null}
            </>
          )}
        </section>
        <section className='space-y-3'>
          <h3 className='font-medium'>{t('remove.records')}</h3>
          <ToggleGroup
            aria-label={t('remove.records')}
            value={[records]}
            onValueChange={(next: string[]) => {
              if (next[0]) setRecords(next[0] as 'transfer' | 'archive');
            }}
            variant='outline'
            className='w-full rounded-lg bg-muted p-0.5 sm:w-auto'
          >
            <ToggleGroupItem
              value='transfer'
              className='h-auto min-h-9 flex-1 border-0 whitespace-normal data-pressed:bg-background data-pressed:shadow-sm'
            >
              {t('remove.transfer')}
            </ToggleGroupItem>
            <ToggleGroupItem
              value='archive'
              className='h-auto min-h-9 flex-1 border-0 whitespace-normal data-pressed:bg-background data-pressed:shadow-sm'
            >
              {t('remove.archive')}
            </ToggleGroupItem>
          </ToggleGroup>
          {records === 'transfer' ? (
            <div ref={recordsField} className='space-y-2'>
              <Label id='remove-records-to' required>
                {t('remove.transferTo')}
              </Label>
              <DepartmentField
                labelledBy='remove-records-to'
                value={recordsTo}
                blocked={blocked}
                error={
                  recordsAsked && recordsMissing
                    ? t('validation.departmentRequired')
                    : undefined
                }
                onChange={setRecordsTo}
              />
            </div>
          ) : (
            <p className='text-sm text-muted-foreground'>
              {t('remove.archiveHint')}
            </p>
          )}
        </section>
      </div>
      {element}
    </RouteDrawer>
  );
}
