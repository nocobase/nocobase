import { useToaster } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import { useState, type ReactElement } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router';

import { useConfirm, useDiscardGuard } from '../../components/confirm.js';
import { LoadingRows } from '../../components/department-frame.js';
import { RouteDialog } from '../../components/route-dialog.js';
import { Button } from '../../components/ui/button.js';
import { Input } from '../../components/ui/input.js';
import { Label } from '../../components/ui/label.js';
import { Switch } from '../../components/ui/switch.js';
import {
  useDepartmentWorkspace,
  useEditorSession,
} from '../../hooks/use-department-workspace.js';
import { useIsMobile } from '../../hooks/use-mobile.js';
import { useDepartmentAccess } from '../../lib/access.js';
import {
  useDepartmentApi,
  useLoad,
  type DepartmentApi,
  type JobTitle,
} from '../../lib/api.js';
import { describeError, type DepartmentError } from '../../lib/errors.js';
import { submitEditor } from '../../lib/workspace.js';
import { DEPARTMENT_NAMESPACE } from '../../namespace.js';
import { ErrorBar, OverlayFooter, SessionHeader } from '../members/shared.js';
import {
  holdersText,
  useJobTitleActions,
  useJobTitlesContext,
} from './shared.js';

/** On a phone the dialog opens as a sheet from the bottom edge. */
const PHONE_SHEET =
  'max-md:top-auto max-md:bottom-0 max-md:max-w-full max-md:translate-y-0 max-md:rounded-b-none max-md:pb-[env(safe-area-inset-bottom)]';

/** Reads one job title by paging through the list; the API has no single-job-title read. */
async function findJobTitle(
  api: DepartmentApi,
  id: string,
): Promise<JobTitle | null> {
  for (let page = 1; page <= 100; page += 1) {
    const result = await api.jobTitles({ page, pageSize: 50 });
    const found = result.data.find((jobTitle) => jobTitle.id === id);
    if (found) return found;
    if (page * 50 >= result.meta.total) return null;
  }
  return null;
}

/** Add job title (`new`) and Edit job title (`:jobTitleId`), as a dialog; read-only without `department.manage`. */
export function JobTitleForm(): ReactElement {
  const { jobTitleId } = useParams();
  const mobile = useIsMobile();
  const { t } = useTranslation(DEPARTMENT_NAMESPACE);
  const api = useDepartmentApi();
  const context = useJobTitlesContext();
  const known = context.rows.find((jobTitle) => jobTitle.id === jobTitleId);
  const [opened, setOpened] = useState<JobTitle>();
  const loaded = useLoad(
    () => findJobTitle(api, jobTitleId!),
    `jobTitle#${jobTitleId}`,
    {
      enabled: !!jobTitleId && !known && opened?.id !== jobTitleId,
    },
  );
  const access = useDepartmentAccess();
  if (!jobTitleId && !access.loading)
    return <JobTitleEditor key='$new' manage={access.manage} />;
  // The dialog edits the job title it opened with: a list read again behind it neither replaces the values the form
  // compares against nor closes the form when the job title moved to another page.
  const current = opened?.id === jobTitleId ? opened : undefined;
  const jobTitle = current ?? known ?? loaded.data;
  if (jobTitle && !current) setOpened(jobTitle);
  if (!jobTitle || access.loading)
    return (
      <RouteDialog
        title={jobTitleId ? t('jobTitle.edit') : t('jobTitle.add')}
        className={PHONE_SHEET}
        swipeSide={mobile ? 'bottom' : undefined}
      >
        {loaded.error || loaded.data === null ? (
          <ErrorBar
            error={
              loaded.error
                ? describeError(loaded.error)
                : { key: 'errors.notFound', values: {}, metadata: {} }
            }
          />
        ) : (
          <LoadingRows rows={2} />
        )}
      </RouteDialog>
    );
  return (
    <JobTitleEditor
      key={jobTitle.id}
      jobTitle={jobTitle}
      manage={access.manage}
    />
  );
}

function JobTitleEditor({
  jobTitle,
  manage,
}: {
  readonly jobTitle?: JobTitle;
  readonly manage: boolean;
}): ReactElement {
  const { t } = useTranslation(DEPARTMENT_NAMESPACE);
  const api = useDepartmentApi();
  const toaster = useToaster();
  const navigate = useNavigate();
  const location = useLocation();
  const mobile = useIsMobile();
  const context = useJobTitlesContext();
  const { editors } = useDepartmentWorkspace();
  const readOnly = !manage;
  const session = useEditorSession(
    jobTitle && {
      kind: 'jobTitle',
      id: jobTitle.id,
      mode: 'edit',
      data: jobTitle,
    },
  );
  const actions = useJobTitleActions(context.reload);
  const disabling = useConfirm();
  const [name, setName] = useState(jobTitle?.name ?? '');
  const [enabled, setEnabled] = useState(jobTitle?.enabled ?? true);
  const [nameError, setNameError] = useState<string>();
  const [error, setError] = useState<DepartmentError>();
  const [pending, setPending] = useState(false);
  const dirty =
    name !== (jobTitle?.name ?? '') || enabled !== (jobTitle?.enabled ?? true);
  const guard = useDiscardGuard(dirty, pending);
  const leave = () =>
    void navigate(
      { pathname: '..', search: location.search },
      { relative: 'path', replace: true },
    );
  const submit = async () => {
    const trimmed = name.trim();
    setError(undefined);
    if (!trimmed) return setNameError(t('validation.nameRequired'));
    if (trimmed.length > 50)
      return setNameError(t('validation.jobTitleNameTooLong'));
    setPending(true);
    try {
      if (jobTitle) {
        if (
          !enabled &&
          jobTitle.enabled &&
          jobTitle.activeCount > 0 &&
          !(await actionsConfirm())
        )
          return;
        const input = {
          ...(trimmed !== jobTitle.name ? { name: trimmed } : {}),
          ...(enabled !== jobTitle.enabled ? { enabled } : {}),
        };
        const result = await submitEditor(session, input, () =>
          api.updateJobTitle(jobTitle.id, input),
        );
        if (result.status === 'open') return;
        toaster.show({
          type: 'success',
          title: result.message ?? t('common.saved'),
        });
      } else {
        await api.createJobTitle(trimmed);
        toaster.show({
          type: 'success',
          title:
            editors?.addedMessage?.('jobTitle') ??
            t('jobTitle.added', { name: trimmed }),
        });
      }
      context.reload();
      leave();
    } catch (failure) {
      const described = describeError(failure);
      if (described.reason === 'JOB_TITLE_NAME_TAKEN')
        setNameError(t('errors.JOB_TITLE_NAME_TAKEN', { name: trimmed }));
      else setError(described);
    } finally {
      setPending(false);
    }
  };
  // Disabling inside the dialog asks the same question as the list's switch.
  const actionsConfirm = () =>
    disabling.confirm({
      title: t('jobTitle.disableTitle', { name: jobTitle!.name }),
      description: t('jobTitle.disableConfirm', {
        count: jobTitle!.activeCount,
      }),
      confirmLabel: t('jobTitle.disable'),
    });
  return (
    <RouteDialog
      beforeClose={() => !pending}
      title={
        jobTitle
          ? t(readOnly ? 'jobTitle.viewTitle' : 'jobTitle.editTitle', {
              name: jobTitle.name,
            })
          : t('jobTitle.add')
      }
      className={PHONE_SHEET}
      swipeSide={mobile ? 'bottom' : undefined}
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
      <div className='space-y-4'>
        <div className='space-y-2'>
          <Label htmlFor='job-title-name' required>
            {t('jobTitle.name')}
          </Label>
          <Input
            id='job-title-name'
            value={name}
            readOnly={readOnly}
            aria-required
            aria-invalid={!!nameError || undefined}
            aria-describedby={nameError ? 'job-title-name-error' : undefined}
            onChange={(event) => {
              setName(event.target.value);
              setNameError(undefined);
            }}
          />
          {nameError ? (
            <p id='job-title-name-error' className='text-sm text-destructive'>
              {nameError}
            </p>
          ) : null}
          {jobTitle ? (
            <p className='text-sm text-muted-foreground'>
              {t('jobTitle.renameHint')}
            </p>
          ) : null}
        </div>
        {jobTitle && mobile ? (
          <>
            <div className='space-y-3 rounded-lg border bg-muted/40 p-4 text-sm'>
              <div className='flex items-center justify-between gap-2'>
                <span className='text-muted-foreground'>
                  {t('jobTitle.current')}
                </span>
                <span>{holdersText(t, jobTitle)}</span>
              </div>
              <div className='flex items-center justify-between gap-2'>
                <span className='text-muted-foreground'>
                  {t('jobTitle.columns.status')}
                </span>
                <label className='flex items-center gap-2'>
                  <Switch
                    checked={enabled}
                    disabled={readOnly}
                    onCheckedChange={setEnabled}
                  />
                  {enabled
                    ? t('jobTitle.status.enabled')
                    : t('jobTitle.status.disabled')}
                </label>
              </div>
              <p className='text-muted-foreground'>
                {enabled
                  ? t('jobTitle.enabledHint')
                  : t('jobTitle.disabledHint')}
              </p>
            </div>
            {jobTitle.everUsed ? (
              <p className='border-t pt-4 text-sm text-muted-foreground'>
                {t('jobTitle.inUseDetail')}
              </p>
            ) : readOnly ? null : (
              <div className='border-t pt-4'>
                <Button
                  variant='destructive'
                  className='w-full'
                  onClick={() =>
                    void actions.remove(jobTitle).then((removed) => {
                      if (!removed) return;
                      guard.allowLeave();
                      leave();
                    })
                  }
                >
                  {t('jobTitle.deleteAction')}
                </Button>
              </div>
            )}
          </>
        ) : null}
      </div>
      {guard.element}
      {actions.element}
      {disabling.element}
    </RouteDialog>
  );
}
