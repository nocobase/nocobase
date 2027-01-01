import { useToaster } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import { cn } from 'cn';
import { XIcon } from 'lucide-react';
import { useMemo, useState, type ReactElement } from 'react';

import { useDiscardGuard } from '../../components/confirm.js';
import { DepartmentField, PeopleField } from '../../components/fields.js';
import {
  JobTitleSelect,
  type JobTitleValue,
} from '../../components/job-title-select.js';
import { PersonLabel } from '../../components/person-label.js';
import { RouteDrawer } from '../../components/route-drawer.js';
import { Button } from '../../components/ui/button.js';
import { Checkbox } from '../../components/ui/checkbox.js';
import { Label } from '../../components/ui/label.js';
import { useIsMobile } from '../../hooks/use-mobile.js';
import { useDepartmentWorkspace } from '../../hooks/use-department-workspace.js';
import { useDepartmentApi } from '../../lib/api.js';
import { describeError, type DepartmentError } from '../../lib/errors.js';
import { useDepartmentMemberIds } from '../../lib/membership.js';
import { personText, usePersonNames } from '../../lib/person-names.js';
import { indexDepartments } from '../../lib/tree.js';
import { DEPARTMENT_NAMESPACE } from '../../namespace.js';
import { ErrorBar, MarkLabel, OverlayFooter } from './shared.js';
import { useBackToList, useMembersContext } from './context.js';

interface NewMember {
  readonly userId: string;
  readonly jobTitle: JobTitleValue | null;
  readonly isLeader: boolean;
}

/**
 * Add members (`add`): a department (the selected one by default), people picked from everyone, and per person a
 * job title and whether they head the department. People already in the department cannot be picked again.
 */
export function AddMembers(): ReactElement {
  const { t } = useTranslation(DEPARTMENT_NAMESPACE);
  const api = useDepartmentApi();
  const toaster = useToaster();
  const context = useMembersContext();
  const { editors } = useDepartmentWorkspace();
  const back = useBackToList();
  const mobile = useIsMobile();
  // oxlint-disable-next-line react/hook-use-state -- What the panel opened with, to tell whether the target changed.
  const [initialDepartmentId] = useState(context.selectedDepartmentId);
  const [departmentId, setDepartmentId] = useState<string | null>(
    initialDepartmentId,
  );
  const [members, setMembers] = useState<readonly NewMember[]>([]);
  const [error, setError] = useState<DepartmentError>();
  const [failedJobTitle, setFailedJobTitle] = useState<string>();
  const current = useDepartmentMemberIds(departmentId);
  const index = useMemo(
    () => indexDepartments(context.tree?.departments ?? []),
    [context.tree],
  );
  // The department the list had selected; its full path says which one when names repeat across branches.
  const preselected =
    !!departmentId && departmentId === context.selectedDepartmentId;
  const names = usePersonNames(members.map((member) => member.userId));
  const alreadyIn = useMemo(
    () =>
      Object.fromEntries(
        [...(current.data ?? [])].map((userId) => [
          userId,
          t('people.alreadyIn'),
        ]),
      ),
    [current.data, t],
  );
  // People chosen for another department before the target changed can be in this one already.
  const conflicts = members.filter((member) => alreadyIn[member.userId]);
  const [touched, setTouched] = useState(false);
  const [pending, setPending] = useState(false);
  const guard = useDiscardGuard(
    members.length > 0 || departmentId !== initialDepartmentId,
    pending,
  );
  const update = (userId: string, change: Partial<NewMember>) =>
    setMembers((current) =>
      current.map((member) =>
        member.userId === userId ? { ...member, ...change } : member,
      ),
    );
  const submit = async () => {
    setTouched(true);
    setError(undefined);
    setFailedJobTitle(undefined);
    if (
      !departmentId ||
      members.length === 0 ||
      conflicts.length > 0 ||
      !current.data
    )
      return;
    setPending(true);
    try {
      const result = await api.addMembers(
        departmentId,
        members.map((member) => ({
          userId: member.userId,
          jobTitleId: member.jobTitle?.id ?? null,
          isLeader: member.isLeader,
        })),
      );
      toaster.show({
        type: 'success',
        title:
          editors?.addedMessage?.('members') ??
          t('toast.membersAdded', { count: result.added }),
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
  return (
    <RouteDrawer
      beforeClose={() => !pending}
      title={t('addMembers.title')}
      footer={
        <OverlayFooter
          pending={pending}
          submitLabel={t('addMembers.submit')}
          onSubmit={() => void submit()}
        />
      }
    >
      <ErrorBar error={error} />
      <div className='space-y-5'>
        <div className='space-y-2'>
          <Label id='add-members-department' required>
            {t('addMembers.department')}
          </Label>
          <DepartmentField
            labelledBy='add-members-department'
            value={departmentId}
            valueLabel={departmentId ? index.path(departmentId) : undefined}
            onChange={setDepartmentId}
            error={
              touched && !departmentId
                ? t('validation.departmentRequired')
                : undefined
            }
          />
          {preselected ? (
            <p className='text-sm text-muted-foreground'>
              {t('addMembers.defaultDepartmentHint')}
            </p>
          ) : null}
          {current.error ? (
            <p className='flex items-center gap-2 text-sm text-destructive'>
              {t('addMembers.membersFailed')}
              <Button variant='outline' size='sm' onClick={current.reload}>
                {t('common.retry')}
              </Button>
            </p>
          ) : null}
        </div>
        <div className='space-y-2'>
          <Label id='add-members-people' required>
            {t('addMembers.people')}
          </Label>
          <PeopleField
            labelledBy='add-members-people'
            value={members.map((member) => member.userId)}
            departmentId={departmentId ?? undefined}
            disabledUserIds={alreadyIn}
            error={
              touched && members.length === 0
                ? t('validation.peopleRequired')
                : undefined
            }
            onChange={(ids) =>
              setMembers((existing) =>
                ids.map(
                  (userId) =>
                    existing.find((member) => member.userId === userId) ?? {
                      userId,
                      jobTitle: null,
                      isLeader: false,
                    },
                ),
              )
            }
          />
          <p className='text-sm text-muted-foreground'>
            {t('addMembers.hint')}
          </p>
          {conflicts.length > 0 ? (
            <p className='text-sm text-destructive' role='alert'>
              {t('addMembers.alreadyInRows', { count: conflicts.length })}
            </p>
          ) : null}
        </div>
        {members.length > 0 ? (
          <ul
            aria-label={t('addMembers.rows')}
            className='divide-y rounded-lg border'
          >
            {!mobile ? (
              // Marked as a table heading so that the application's table style applies to this grid too.
              <li
                data-slot='table-head'
                className='grid h-12 grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)_auto_auto] items-center gap-3 rounded-t-lg bg-hover px-3 text-sm font-semibold text-foreground'
              >
                <span>{t('members.columns.name')}</span>
                <span>{t('members.columns.jobTitle')}</span>
                <span>{t('member.leader')}</span>
                <span className='sr-only'>{t('common.actions')}</span>
              </li>
            ) : null}
            {members.map((member) => {
              const person = names[member.userId] ?? { name: member.userId };
              const name = personText(person);
              const failed =
                !!failedJobTitle && member.jobTitle?.name === failedJobTitle;
              return (
                <li
                  key={member.userId}
                  className={cn(
                    'grid items-center gap-3 px-3 py-2',
                    mobile
                      ? 'grid-cols-[minmax(0,1fr)_auto]'
                      : 'grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)_auto_auto]',
                    (failed || alreadyIn[member.userId]) && 'bg-destructive/5',
                  )}
                >
                  <span className='min-w-0'>
                    <span className='font-medium'>
                      <PersonLabel person={person} />
                    </span>
                    {alreadyIn[member.userId] ? (
                      <span className='block text-xs text-destructive'>
                        {alreadyIn[member.userId]}
                      </span>
                    ) : null}
                  </span>
                  {mobile ? (
                    <RemoveButton
                      name={name}
                      onClick={() =>
                        setMembers((current) =>
                          current.filter(
                            (item) => item.userId !== member.userId,
                          ),
                        )
                      }
                    />
                  ) : null}
                  <div className={cn(mobile && 'col-span-2')}>
                    <JobTitleSelect
                      aria-label={t('addMembers.jobTitleOf', { name })}
                      value={member.jobTitle}
                      canCreate={context.canManage}
                      invalid={failed}
                      onChange={(jobTitle) =>
                        update(member.userId, { jobTitle })
                      }
                    />
                  </div>
                  {mobile ? (
                    <label className='relative col-span-2 flex min-h-8 items-center gap-2 text-sm'>
                      <Checkbox
                        checked={member.isLeader}
                        onCheckedChange={(checked) =>
                          update(member.userId, { isLeader: checked === true })
                        }
                      />
                      <MarkLabel
                        text={t('member.leader')}
                        name={t('addMembers.leaderOf', { name })}
                      />
                    </label>
                  ) : (
                    <Checkbox
                      checked={member.isLeader}
                      aria-label={t('addMembers.leaderOf', { name })}
                      onCheckedChange={(checked) =>
                        update(member.userId, { isLeader: checked === true })
                      }
                    />
                  )}
                  {!mobile ? (
                    <RemoveButton
                      name={name}
                      onClick={() =>
                        setMembers((current) =>
                          current.filter(
                            (item) => item.userId !== member.userId,
                          ),
                        )
                      }
                    />
                  ) : null}
                </li>
              );
            })}
          </ul>
        ) : null}
      </div>
      {guard.element}
    </RouteDrawer>
  );
}

function RemoveButton({
  name,
  onClick,
}: {
  readonly name: string;
  readonly onClick: () => void;
}): ReactElement {
  const { t } = useTranslation(DEPARTMENT_NAMESPACE);
  return (
    <Button
      variant='ghost'
      size='icon-sm'
      aria-label={t('common.removeOf', { name })}
      onClick={onClick}
    >
      <XIcon />
    </Button>
  );
}
