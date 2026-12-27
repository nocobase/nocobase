import { useToaster } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import { useMemo, useState, type ReactElement } from 'react';
import { useParams } from 'react-router';

import { useDiscardGuard } from '../../components/confirm.js';
import { LoadingRows } from '../../components/department-frame.js';
import { DepartmentField, PeopleField } from '../../components/fields.js';
import { RouteDrawer } from '../../components/route-drawer.js';
import { Input } from '../../components/ui/input.js';
import { Label } from '../../components/ui/label.js';
import {
  useDepartmentWorkspace,
  useEditorSession,
} from '../../hooks/use-department-workspace.js';
import { useDepartmentAccess } from '../../lib/access.js';
import {
  useDepartmentApi,
  useLoad,
  type DepartmentDetail,
} from '../../lib/api.js';
import { describeError, type DepartmentError } from '../../lib/errors.js';
import { indexDepartments } from '../../lib/tree.js';
import { nameProblem } from '../../lib/validation.js';
import { submitEditor } from '../../lib/workspace.js';
import { usePersonNameStore } from '../../lib/person-names.js';
import { DEPARTMENT_NAMESPACE } from '../../namespace.js';
import { ErrorBar, OverlayFooter, SessionHeader } from './shared.js';
import { useBackToList, useMembersContext } from './context.js';

/**
 * Add department (`departments/new`) and Department details (`departments/:departmentId`): the name, the parent and,
 * for an existing department, its heads. A viewer without `department.manage` sees the details read-only.
 */
export function DepartmentForm(): ReactElement {
  const { departmentId } = useParams();
  return (
    <DepartmentFormContent key={departmentId ?? '$new'} id={departmentId} />
  );
}

function DepartmentFormContent({
  id,
}: {
  readonly id: string | undefined;
}): ReactElement {
  const { t } = useTranslation(DEPARTMENT_NAMESPACE);
  const api = useDepartmentApi();
  const people = usePersonNameStore();
  const detail = useLoad(
    async () => {
      const loaded = await api.department(id!);
      people.remember(loaded.leaders);
      return loaded;
    },
    `department#${id}`,
    {
      enabled: !!id,
    },
  );
  const title = id ? t('department.info') : t('department.add');
  const access = useDepartmentAccess();
  if (access.loading || (id && !detail.data))
    return (
      <RouteDrawer title={title}>
        {detail.error ? (
          <ErrorBar error={describeError(detail.error)} />
        ) : (
          <LoadingRows rows={3} />
        )}
      </RouteDrawer>
    );
  return <DepartmentEditor detail={detail.data} manage={access.manage} />;
}

function DepartmentEditor({
  detail,
  manage,
}: {
  readonly detail: DepartmentDetail | undefined;
  /** Read once the permission check answered, so the form never switches from read-only to editable. */
  readonly manage: boolean;
}): ReactElement {
  const { t } = useTranslation(DEPARTMENT_NAMESPACE);
  const api = useDepartmentApi();
  const toaster = useToaster();
  const back = useBackToList();
  const context = useMembersContext();
  const { editors } = useDepartmentWorkspace();
  const readOnly = !manage;
  const session = useEditorSession(
    detail && {
      kind: 'department',
      id: detail.id,
      mode: 'edit',
      data: detail,
    },
  );
  const tree = useLoad(() => api.tree(), 'form-tree', {
    enabled: !context.tree,
  });
  const departments = context.tree?.departments ?? tree.data?.departments;
  const index = useMemo(
    () => indexDepartments(departments ?? []),
    [departments],
  );
  const initialParent =
    detail?.parentId ?? (detail ? null : context.selectedDepartmentId);
  // The saved values the form compares against; the form is keyed by department, so they are read once.
  const initial = useMemo(
    () => ({
      name: detail?.name ?? '',
      parentId: initialParent,
      leaderIds: detail?.leaders.map((leader) => leader.id) ?? [],
    }),
    [detail, initialParent],
  );
  const [name, setName] = useState(initial.name);
  const [parentId, setParentId] = useState<string | null>(initial.parentId);
  const [leaderIds, setLeaderIds] = useState<string[]>(initial.leaderIds);
  const [nameError, setNameError] = useState<string>();
  const [error, setError] = useState<DepartmentError>();
  const [pending, setPending] = useState(false);
  const dirty =
    name !== initial.name ||
    parentId !== initial.parentId ||
    leaderIds.join() !== initial.leaderIds.join();
  const guard = useDiscardGuard(dirty, pending);
  // The department and everything below it cannot become its parent (a loop).
  const blocked = useMemo(() => {
    if (!detail) return {};
    const reason = t('department.pickerDisabledSelf');
    return Object.fromEntries(
      [...index.subtree(detail.id)].map((departmentId) => [
        departmentId,
        reason,
      ]),
    );
  }, [detail, index, t]);
  const existingLeaders = new Set(initial.leaderIds);
  const outsideLeaders = leaderIds.some(
    (leaderId) => !existingLeaders.has(leaderId),
  );

  const submit = async () => {
    const problem = nameProblem(name);
    setNameError(problem);
    setError(undefined);
    if (problem) return;
    setPending(true);
    try {
      if (detail) {
        const input = {
          ...(name.trim() !== detail.name ? { name: name.trim() } : {}),
          ...(parentId !== detail.parentId ? { parentId } : {}),
          ...(leaderIds.join() !== initial.leaderIds.join()
            ? { leaderIds }
            : {}),
        };
        const result = await submitEditor(session, input, () =>
          api.updateDepartment(detail.id, input),
        );
        if (result.status === 'open') return;
        toaster.show({
          type: 'success',
          title: result.message ?? t('common.saved'),
        });
        context.reload();
        back();
      } else {
        const created = await api.createDepartment({
          name: name.trim(),
          parentId,
        });
        toaster.show({
          type: 'success',
          title:
            editors?.addedMessage?.('department') ?? t('toast.departmentAdded'),
        });
        context.reload();
        back({
          department: created.id,
          person: null,
          personName: null,
          page: null,
        });
      }
    } catch (failure) {
      const described = describeError(failure);
      if (
        described.reason === 'DEPARTMENT_NAME_TAKEN' ||
        described.reason === 'DEPARTMENT_NAME_INVALID'
      )
        setNameError(described.key);
      setError(
        described.reason === 'DEPARTMENT_NAME_TAKEN'
          ? undefined
          : described.reason === 'DEPARTMENT_NAME_INVALID'
            ? undefined
            : described,
      );
      if (described.reason === 'DEPARTMENT_NAME_TAKEN')
        setNameError(t('errors.DEPARTMENT_NAME_TAKEN', { name: name.trim() }));
    } finally {
      setPending(false);
    }
  };

  const nameMessage = nameError
    ? nameError.startsWith('errors.') || nameError.startsWith('validation.')
      ? t(nameError)
      : nameError
    : undefined;
  return (
    <RouteDrawer
      beforeClose={() => !pending}
      title={detail ? t('department.info') : t('department.add')}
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
        <div className='space-y-2'>
          <Label htmlFor='department-name' required>
            {t('department.name')}
          </Label>
          <Input
            id='department-name'
            value={name}
            readOnly={readOnly}
            aria-required
            aria-invalid={!!nameMessage || undefined}
            aria-describedby={nameMessage ? 'department-name-error' : undefined}
            onChange={(event) => {
              setName(event.target.value);
              setNameError(undefined);
            }}
          />
          {nameMessage ? (
            <p id='department-name-error' className='text-sm text-destructive'>
              {nameMessage}
            </p>
          ) : null}
        </div>
        <div className='space-y-2'>
          <Label id='department-parent'>{t('department.parent')}</Label>
          <DepartmentField
            labelledBy='department-parent'
            value={parentId}
            onChange={setParentId}
            disabled={readOnly}
            blocked={blocked}
            noneLabel={t('department.noParent')}
          />
        </div>
        {detail ? (
          <div className='space-y-2'>
            <Label id='department-leaders'>{t('department.leaders')}</Label>
            {readOnly ? (
              <p className='text-sm'>
                {detail.leaders.map((leader) => leader.name).join(', ') || '—'}
              </p>
            ) : (
              <PeopleField
                labelledBy='department-leaders'
                value={leaderIds}
                onChange={setLeaderIds}
              />
            )}
            <p className='text-sm text-muted-foreground'>
              {outsideLeaders
                ? t('department.leaderOutsideHint')
                : t('department.leadersHint')}
            </p>
          </div>
        ) : null}
      </div>
      {guard.element}
    </RouteDrawer>
  );
}
