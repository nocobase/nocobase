import { useService, useToaster } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import { cn } from 'cn';
import { TriangleAlertIcon, XIcon } from 'lucide-react';
import { useMemo, useRef, useState, type ReactElement } from 'react';
import { useParams } from 'react-router';

import { useDiscardGuard } from '../../components/confirm.js';
import { LoadingRows } from '../../components/department-frame.js';
import {
  AddDepartmentButton,
  DepartmentField,
} from '../../components/fields.js';
import {
  JobTitleSelect,
  type JobTitleValue,
} from '../../components/job-title-select.js';
import { RouteDrawer } from '../../components/route-drawer.js';
import { StatusBadge } from '../../components/status-badge.js';
import { Alert, AlertDescription } from '../../components/ui/alert.js';
import { Button } from '../../components/ui/button.js';
import { Checkbox } from '../../components/ui/checkbox.js';
import { RadioGroup, RadioGroupItem } from '../../components/ui/radio-group.js';
import { departmentClientExtensionsToken } from '../../extensions.js';
import { useEditorSession } from '../../hooks/use-department-workspace.js';
import { useDepartmentAccess } from '../../lib/access.js';
import { useDepartmentApi, useLoad, type MemberDetail } from '../../lib/api.js';
import { describeError, type DepartmentError } from '../../lib/errors.js';
import { indexDepartments } from '../../lib/tree.js';
import { submitEditor } from '../../lib/workspace.js';
import { DEPARTMENT_NAMESPACE } from '../../namespace.js';
import { ErrorBar, OverlayFooter, SessionHeader } from './shared.js';
import { useBackToList, useMembersContext } from './context.js';

/** One row of the editor: a department of the person, with its job title and marks. */
interface Row {
  readonly key: string;
  readonly departmentId: string;
  readonly jobTitle: JobTitleValue | null;
  readonly isPrimary: boolean;
  readonly isLeader: boolean;
}

/**
 * Edit "<person>" (`users/:userId`): every current department of one person, with job title, primary department and
 * head, saved as a whole. Sections other plugins register (`memberEditorSections`) render below, such as Enterprise's
 * reporting line. A viewer without `department.manage` sees the same read-only.
 */
export function MemberEditor(): ReactElement {
  const { userId } = useParams();
  const { t } = useTranslation(DEPARTMENT_NAMESPACE);
  const api = useDepartmentApi();
  const member = useLoad(() => api.member(userId!), `member#${userId}`);
  // Until the permission check answers, the editor would show read-only and then switch; wait for both.
  const access = useDepartmentAccess();
  if (!member.data || access.loading)
    return (
      <RouteDrawer title={t('member.waiting')}>
        {member.error ? (
          <ErrorBar error={describeError(member.error)} />
        ) : (
          <LoadingRows rows={3} />
        )}
      </RouteDrawer>
    );
  return <Editor key={userId} member={member.data} manage={access.manage} />;
}

function Editor({
  member,
  manage,
}: {
  readonly member: MemberDetail;
  /** Read once the permission check answered, so the editor never switches from read-only to editable. */
  readonly manage: boolean;
}): ReactElement {
  const { t } = useTranslation(DEPARTMENT_NAMESPACE);
  const api = useDepartmentApi();
  const toaster = useToaster();
  const context = useMembersContext();
  const back = useBackToList();
  const readOnly = !manage;
  const session = useEditorSession({
    kind: 'person',
    id: member.user.id,
    mode: 'edit',
    data: member,
  });
  const sections = useService(
    departmentClientExtensionsToken,
  ).memberEditorSections.list();
  const tree = useLoad(() => api.tree(), 'member-tree', {
    enabled: !context.tree,
  });
  const departments = context.tree?.departments ?? tree.data?.departments;
  const index = useMemo(
    () => indexDepartments(departments ?? []),
    [departments],
  );
  const initialRows = useMemo<readonly Row[]>(
    () =>
      member.assignments.map((assignment) => ({
        key: assignment.id,
        departmentId: assignment.departmentId,
        jobTitle: assignment.jobTitleId
          ? {
              id: assignment.jobTitleId,
              name: assignment.jobTitleName ?? '',
              enabled: assignment.jobTitleEnabled,
            }
          : null,
        isPrimary: assignment.isPrimary,
        isLeader: assignment.isLeader,
      })),
    [member],
  );
  const [rows, setRows] = useState<readonly Row[]>(initialRows);
  const [extensions, setExtensions] = useState<Record<string, unknown>>(() => ({
    ...member.extensions,
  }));
  /** The keys of the sections whose value was changed. */
  const [changedSections, setChangedSections] = useState<ReadonlySet<string>>(
    () => new Set(),
  );
  const [error, setError] = useState<DepartmentError>();
  const [failedJobTitle, setFailedJobTitle] = useState<string>();
  const [pending, setPending] = useState(false);
  const keyRef = useRef(0);
  const dirty =
    changedSections.size > 0 ||
    JSON.stringify(rows.map(({ key: _key, ...row }) => row)) !==
      JSON.stringify(initialRows.map(({ key: _key, ...row }) => row));
  const guard = useDiscardGuard(dirty, pending);
  const taken = (except?: string) =>
    Object.fromEntries(
      rows
        .filter((row) => row.departmentId && row.departmentId !== except)
        .map((row) => [row.departmentId, t('people.alreadyIn')]),
    );
  const change = (key: string, update: Partial<Row>) =>
    setRows((current) =>
      current.map((row) => (row.key === key ? { ...row, ...update } : row)),
    );
  const setPrimary = (key: string) =>
    setRows((current) =>
      current.map((row) => ({ ...row, isPrimary: row.key === key })),
    );
  const remove = (key: string) =>
    setRows((current) => {
      const rest = current.filter((row) => row.key !== key);
      // Removing the primary department makes the first remaining one primary.
      if (rest.length && !rest.some((row) => row.isPrimary))
        return rest.map((row, position) => ({
          ...row,
          isPrimary: position === 0,
        }));
      return rest;
    });
  // A row is added only once a department was chosen in the dialog; cancelling it leaves the form as it was.
  const add = (departmentId: string) => {
    keyRef.current += 1;
    setRows((current) => [
      ...current,
      {
        key: `new-${keyRef.current}`,
        departmentId,
        jobTitle: null,
        isPrimary: current.length === 0,
        isLeader: false,
      },
    ]);
  };
  const submit = async () => {
    setError(undefined);
    setFailedJobTitle(undefined);
    setPending(true);
    try {
      const input = {
        assignments: rows.map((row) => ({
          departmentId: row.departmentId,
          jobTitleId: row.jobTitle?.id ?? null,
          isPrimary: row.isPrimary,
          isLeader: row.isLeader,
        })),
        ...(sections.length ? { extensions } : {}),
      };
      const result = await submitEditor(session, input, () =>
        api.replaceAssignments(member.user.id, input),
      );
      if (result.status === 'open') return;
      toaster.show({
        type: 'success',
        title: result.message ?? t('common.saved'),
      });
      context.reload();
      back();
    } catch (failure) {
      const described = describeError(failure);
      // The service names the disabled job title; the rows that chose it are the ones to fix.
      setFailedJobTitle(
        described.reason === 'JOB_TITLE_DISABLED' &&
          typeof described.metadata.name === 'string'
          ? described.metadata.name
          : undefined,
      );
      setError(described);
    } finally {
      setPending(false);
    }
  };
  const name = (departmentId: string) =>
    index.byId.get(departmentId)?.name ?? departmentId;
  const departmentCell = (row: Row) =>
    readOnly ? (
      <span>{index.path(row.departmentId) || name(row.departmentId)}</span>
    ) : (
      <DepartmentField
        label={t('member.departmentOf', { name: name(row.departmentId) })}
        value={row.departmentId}
        blocked={taken(row.departmentId)}
        onChange={(departmentId) => {
          if (departmentId) change(row.key, { departmentId });
        }}
      />
    );
  const jobTitleCell = (row: Row) =>
    readOnly ? (
      <span>
        <span className='me-2 text-muted-foreground'>
          {t('members.columns.jobTitle')}
        </span>
        {row.jobTitle?.name ?? '—'}
        {row.jobTitle && !row.jobTitle.enabled ? (
          <span className='ms-1 text-xs text-muted-foreground'>
            ({t('jobTitle.disabledSuffix')})
          </span>
        ) : null}
      </span>
    ) : (
      <JobTitleSelect
        aria-label={t('member.jobTitleOf', { name: name(row.departmentId) })}
        value={row.jobTitle}
        canCreate
        invalid={!!failedJobTitle && row.jobTitle?.name === failedJobTitle}
        onChange={(jobTitle) => change(row.key, { jobTitle })}
      />
    );
  const leaderCell = (row: Row) => (
    <Checkbox
      checked={row.isLeader}
      disabled={readOnly}
      onCheckedChange={(checked) =>
        change(row.key, { isLeader: checked === true })
      }
    />
  );
  const removeCell = (row: Row) =>
    readOnly ? null : (
      <Button
        variant='ghost'
        size='icon-sm'
        aria-label={t('common.removeOf', { name: name(row.departmentId) })}
        onClick={() => remove(row.key)}
      >
        <XIcon />
      </Button>
    );
  const primary = rows.find((row) => row.isPrimary)?.key ?? '';
  return (
    <RouteDrawer
      beforeClose={() => !pending}
      title={t(readOnly ? 'member.view' : 'member.edit', {
        name: member.user.name,
      })}
      footer={
        <OverlayFooter
          readOnly={readOnly}
          pending={pending}
          onSubmit={() => void submit()}
        />
      }
    >
      <ErrorBar error={error} />
      <SessionHeader session={session} />
      <div className='space-y-5'>
        <p className='flex flex-wrap items-center gap-x-3 gap-y-1 text-sm'>
          <span className='text-muted-foreground'>{t('member.person')}</span>
          <span className='font-medium'>{member.user.name}</span>
          <span className='font-mono text-muted-foreground'>
            {member.user.username}
          </span>
          {member.user.disabled ? (
            <StatusBadge>{t('members.disabledTag')}</StatusBadge>
          ) : null}
        </p>
        <section className='space-y-3'>
          <div className='flex items-center justify-between'>
            <h3 className='font-medium'>{t('member.departments')}</h3>
            {readOnly ? null : (
              <AddDepartmentButton blocked={taken()} onAdd={add} />
            )}
          </div>
          {rows.length === 0 && !readOnly && initialRows.length > 0 ? (
            // Only removing every department here makes the person unassigned; someone unassigned already gets no warning.
            <Alert className='border-(--status-warning)/40 bg-(--status-warning-background) text-(--status-warning)'>
              <TriangleAlertIcon />
              <AlertDescription className='text-current'>
                {t('member.removedAll')}
              </AlertDescription>
            </Alert>
          ) : rows.length === 0 ? (
            <p className='rounded-lg border border-dashed p-4 text-center text-sm text-muted-foreground'>
              {t('member.noDepartments')}
            </p>
          ) : (
            <RadioGroup
              value={primary}
              onValueChange={(value) => setPrimary(String(value))}
              disabled={readOnly}
              aria-label={t('member.primary')}
              className='block'
            >
              <ul className='divide-y rounded-lg border'>
                {rows.map((row) => (
                  // ui-component-exception: editable assignment rows of a form, not a record list
                  <li
                    key={row.key}
                    className={cn(
                      'space-y-2 p-3',
                      !!failedJobTitle &&
                        row.jobTitle?.name === failedJobTitle &&
                        'bg-destructive/5',
                    )}
                  >
                    <div className='flex items-center gap-2'>
                      <div className='min-w-0 flex-1'>
                        {departmentCell(row)}
                      </div>
                      {removeCell(row)}
                    </div>
                    <div className='flex flex-wrap items-center gap-x-4 gap-y-1'>
                      <div className='min-w-36 flex-1'>{jobTitleCell(row)}</div>
                      <label className='relative flex min-h-8 items-center gap-1.5 text-sm'>
                        <RadioGroupItem value={row.key} />
                        <MarkLabel
                          text={t('member.primary')}
                          name={t('member.primaryOf', {
                            name: name(row.departmentId),
                          })}
                        />
                      </label>
                      <label className='relative flex min-h-8 items-center gap-1.5 text-sm'>
                        {leaderCell(row)}
                        <MarkLabel
                          text={t('member.leader')}
                          name={t('member.leaderOf', {
                            name: name(row.departmentId),
                          })}
                        />
                      </label>
                    </div>
                  </li>
                ))}
              </ul>
            </RadioGroup>
          )}
        </section>
        {sections.map(({ key, Section }) => (
          <Section
            key={key}
            userId={member.user.id}
            assignments={rows.map((row) => ({
              departmentId: row.departmentId,
              jobTitleId: row.jobTitle?.id ?? null,
              isPrimary: row.isPrimary,
              isLeader: row.isLeader,
            }))}
            value={extensions[key]}
            readOnly={readOnly}
            onChange={(value) => {
              setExtensions((current) => ({ ...current, [key]: value }));
              setChangedSections((current) => new Set(current).add(key));
            }}
            allowLeave={() => {
              // The section settled the departments and its own value, not what another section holds.
              if ([...changedSections].every((changed) => changed === key))
                guard.allowLeave();
            }}
          />
        ))}
      </div>
      {guard.element}
    </RouteDrawer>
  );
}

/**
 * The text of a mark's label. Every row reads the same, so assistive technology hears the department too; the name is
 * part of the label because the control takes its accessible name from the label around it, over an `aria-label`.
 */
function MarkLabel({
  text,
  name,
}: {
  readonly text: string;
  readonly name: string;
}): ReactElement {
  return (
    <>
      <span aria-hidden>{text}</span>
      <span className='sr-only'>{name}</span>
    </>
  );
}
