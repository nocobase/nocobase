import { useNavigationGuard, useToaster } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import {
  CircleAlertIcon,
  ClipboardXIcon,
  TriangleAlertIcon,
} from 'lucide-react';
import { useEffect, useRef, type ReactElement, type ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';

import { Loading } from '../../components/loading.js';
import { PageContainer } from '../../components/page-container.js';
import { PageHeader } from '../../components/page-header.js';
import { PendingButton } from '../../components/pending-button.js';
import { RouteChildPage } from '../../components/route-child-page.js';
import { Alert, AlertDescription } from '../../components/ui/alert.js';
import { Button } from '../../components/ui/button.js';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '../../components/ui/card.js';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '../../components/ui/empty.js';
import { USER_SYNC_NAMESPACE } from '../../namespace.js';
import { useRunText, wasInterrupted, writtenCount } from '../runs/run-text.js';
import { scopeText } from '../sources/shared.js';
import { useCancelQuestion } from './cancel-question.js';
import { DepartmentReviewContent } from './department-step.js';
import { DepartmentsNotWritten, DoneContent } from './done-step.js';
import { PreviewContent } from './preview-step.js';
import { ReviewContent } from './review-step.js';
import { StepIndicator } from './step-indicator.js';
import {
  useDepartmentText,
  useDoneText,
  usePreviewText,
  useReviewText,
} from './step-text.js';
import { useIgnoredOnce } from './use-items.js';
import {
  recordPath,
  recordsPath,
  useSync,
  type SyncProcess,
} from './use-sync.js';

type StepId = 'read' | 'departments' | 'users' | 'preview' | 'done';

interface StepContent {
  readonly step: StepId;
  readonly title: string;
  readonly description?: ReactNode;
  readonly content: ReactNode;
  readonly footer?: ReactNode;
}

/** One sync from start to end, over the list of sources. */
export function SyncView(): ReactElement {
  const { t } = useTranslation(USER_SYNC_NAMESPACE);
  const sync = useSync();
  const { run } = sync;
  const guard = useLeaveGuard(sync);
  const { step, title, description, content, footer } = useStep(sync);

  // The heading of the next step takes the focus its button had, unless there is something to correct.
  const refused = sync.refusedDepartments.length > 0;
  const headingRef = useRef<HTMLHeadingElement>(null);
  const shownRef = useRef(title);
  useEffect(() => {
    if (shownRef.current === title) return;
    shownRef.current = title;
    if (!refused) headingRef.current?.focus();
  }, [title, refused]);

  // A sync that has ended no longer knows how many there were to review.
  const read =
    !!run &&
    run.status !== 'finished' &&
    !run.invalidReason &&
    run.phase !== 'reading' &&
    run.phase !== 'readFailed';
  const steps: readonly StepId[] = [
    'read',
    ...(run?.syncDepartments === false ? [] : (['departments'] as const)),
    ...(run?.syncUsers === false ? [] : (['users'] as const)),
    'preview',
    'done',
  ];
  const stepLabel = (id: StepId): string => {
    if (id === 'departments' && read && !run.departmentReviewCount)
      return t('step.departmentsNone');
    if (id === 'users' && read && !run.reviewCount) return t('step.usersNone');
    return t(`step.${id}`);
  };
  return (
    <RouteChildPage>
      <PageContainer>
        <PageHeader
          title={t('sync.title')}
          description={
            run
              ? t(
                  run.status === 'draft'
                    ? 'sync.description'
                    : 'sync.descriptionConfirmed',
                  {
                    name: run.sourceName,
                    type: run.sourceTypeLabel,
                    scope: scopeText(t, run),
                  },
                )
              : undefined
          }
        />
        <StepIndicator
          current={step === 'done' ? steps.length : steps.indexOf(step)}
          steps={steps.map(stepLabel)}
        />
        {/* Not clipped, so that the footer can stay in sight. */}
        <Card className='overflow-visible'>
          <CardHeader>
            <CardTitle>
              <h2 ref={headingRef} tabIndex={-1} className='outline-none'>
                {title}
              </h2>
            </CardTitle>
            {description ? (
              <CardDescription>{description}</CardDescription>
            ) : null}
          </CardHeader>
          <CardContent className='space-y-4'>
            {sync.disconnected ? (
              <Alert>
                <CircleAlertIcon />
                <AlertDescription>{t('sync.disconnected')}</AlertDescription>
              </Alert>
            ) : null}
            {content}
          </CardContent>
          {footer ? (
            <CardFooter className='sticky bottom-0 z-10 flex-wrap justify-between gap-2 bg-[color-mix(in_oklab,var(--muted)_50%,var(--card))]'>
              {footer}
            </CardFooter>
          ) : null}
        </Card>
      </PageContainer>
      {guard}
    </RouteChildPage>
  );
}

/** Leaving before the confirmation cancels the sync, and asks first when that loses choices. */
function useLeaveGuard({
  cancellable,
  touched,
  cancel,
}: SyncProcess): ReactElement {
  const { t } = useTranslation(USER_SYNC_NAMESPACE);
  const toaster = useToaster();
  const { pathname } = useLocation();
  const { ask, element } = useCancelQuestion();
  useNavigationGuard(({ destination }) => {
    // Confirming only adds the sync to the address.
    if (!cancellable || destination?.pathname === pathname) return true;
    const leave = () => {
      cancel();
      toaster.show({ type: 'success', title: t('sync.cancelled') });
      return true;
    };
    if (!touched) return leave();
    return ask().then((agreed) => agreed && leave());
  });
  return element;
}

/** What the card shows for the state the sync is in. */
function useStep(sync: SyncProcess): StepContent {
  const { t } = useTranslation(USER_SYNC_NAMESPACE);
  const text = useRunText();
  const { pathname } = useLocation();
  const reviewText = useReviewText(sync.users);
  const previewText = usePreviewText(sync);
  const ignoredOnce = useIgnoredOnce(sync.run);
  const doneText = useDoneText(sync, ignoredOnce);
  const departmentText = useDepartmentText(sync.departments.departments);
  const { run, startFailure, invalid, preview, stage, pending } = sync;

  if (startFailure)
    return {
      step: 'read',
      title: t('step.read'),
      content: (
        <Stop
          icon={<CircleAlertIcon />}
          title={t('sync.blocked')}
          description={startFailure.message ?? t(startFailure.key)}
        />
      ),
      footer: <Back />,
    };
  if (invalid) {
    const step = preview ? 'preview' : (stage ?? 'read');
    return {
      step,
      title: t(`step.${step}`),
      content: (
        <Stop
          icon={<ClipboardXIcon />}
          title={
            invalid.kind !== 'superseded'
              ? t(`sync.${invalid.kind}`)
              : invalid.actorName
                ? t('sync.superseded', { name: invalid.actorName })
                : t('sync.supersededUnknown')
          }
          description={t('sync.nothingChanged')}
        />
      ),
      footer: <Back />,
    };
  }
  if (run?.phase === 'readFailed' || sync.readStopped)
    return {
      step: 'read',
      title: t('step.read'),
      content: (
        <Stop
          icon={<CircleAlertIcon />}
          title={t('sync.readFailed', { name: run?.sourceName })}
          description={`${run?.error?.message ?? t('sync.readStopped')} ${t('sync.readFailedHint')}`}
        />
      ),
      footer: (
        <>
          <Back />
          {run?.error ? (
            <Button
              variant='outline'
              nativeButton={false}
              render={
                <Link
                  to={
                    run.connectionMode === 'authenticator'
                      ? '/settings/authentication'
                      : pathname.replace(/\/sync\/?$/u, '')
                  }
                />
              }
            >
              {t(
                run.connectionMode === 'authenticator'
                  ? 'form.goToAuth'
                  : 'sync.openSettings',
              )}
            </Button>
          ) : null}
        </>
      ),
    };
  if (run?.status === 'finished') {
    if (wasInterrupted(run))
      return {
        step: 'preview',
        title: t('sync.write'),
        content: (
          <>
            <Stop
              icon={<TriangleAlertIcon />}
              title={t('sync.interruptedTitle', { name: run.sourceName })}
              description={t('sync.interruptedDescription', {
                count: writtenCount(run.counts),
                value: text.number(writtenCount(run.counts)),
              })}
            />
            <DepartmentsNotWritten run={run} />
          </>
        ),
        footer: <Back />,
      };
    if (!doneText)
      return {
        step: 'done',
        title: t('step.done'),
        content: <Loading className='min-h-60' />,
      };
    return {
      step: 'done',
      ...doneText,
      content: <DoneContent run={run} ignoredOnce={ignoredOnce} />,
      footer: (
        <span className='ms-auto flex flex-wrap justify-end gap-2'>
          <Button
            variant='outline'
            nativeButton={false}
            render={<Link to={recordPath(pathname, run.id)} />}
          >
            {t('sync.viewDetails')}
          </Button>
          <Button
            nativeButton={false}
            render={<Link to={recordsPath(pathname)} />}
          >
            {t('actions.done')}
          </Button>
        </span>
      ),
    };
  }
  if (run?.status === 'writing')
    return {
      step: 'preview',
      title: t('sync.write'),
      description: t('sync.writeHint'),
      content: (
        <Loading
          className='min-h-60'
          label={t('sync.writing', { name: run.sourceName })}
        />
      ),
    };
  if (run && preview)
    return {
      step: 'preview',
      ...previewText,
      content: <PreviewContent sync={sync} run={run} preview={preview} />,
      footer: (
        <>
          <CancelSync disabled={!!pending} />
          <span className='flex flex-wrap justify-end gap-2'>
            <GoBack sync={sync} />
            <PendingButton
              busy={pending === 'confirm'}
              disabled={!!pending}
              pendingLabel={t('sync.submitting')}
              onClick={sync.confirm}
            >
              {t(
                writtenCount(preview.counts)
                  ? 'sync.confirm'
                  : 'sync.confirmNoWrite',
              )}
            </PendingButton>
          </span>
        </>
      ),
    };
  if (run && stage)
    return {
      step: stage,
      title: t(`step.${stage}`),
      description: stage === 'departments' ? departmentText : reviewText,
      content:
        stage === 'departments' ? (
          <DepartmentReviewContent sync={sync} />
        ) : (
          <ReviewContent sync={sync} users={sync.users} />
        ),
      footer: (
        <>
          <CancelSync disabled={!!pending} />
          <span className='flex flex-wrap justify-end gap-2'>
            <GoBack sync={sync} />
            <PendingButton
              busy={pending === 'preview'}
              disabled={!!pending}
              onClick={sync.next}
            >
              {t('sync.next')}
            </PendingButton>
          </span>
        </>
      ),
    };
  return {
    step: 'read',
    title: t('step.read'),
    description: t('sync.readHint'),
    content: (
      <>
        <Loading
          className='min-h-60'
          label={
            run ? t('sync.reading', { name: run.sourceName }) : t('step.read')
          }
        />
        {sync.longRead ? (
          <p className='text-center text-sm text-muted-foreground'>
            {t('sync.longRead')}
          </p>
        ) : null}
      </>
    ),
    footer: <CancelSync />,
  };
}

/** A state the sync does not go on from. */
function Stop({
  icon,
  title,
  description,
}: {
  readonly icon: ReactNode;
  readonly title: string;
  readonly description: string;
}): ReactElement {
  return (
    <Empty role='status' className='min-h-48'>
      <EmptyHeader className='max-w-md'>
        <EmptyMedia variant='icon'>{icon}</EmptyMedia>
        <EmptyTitle>{title}</EmptyTitle>
        <EmptyDescription>{description}</EmptyDescription>
      </EmptyHeader>
    </Empty>
  );
}

/** To what was reviewed before, with the choices as they were. */
function GoBack({
  sync: { canGoBack, back, pending },
}: {
  readonly sync: SyncProcess;
}): ReactElement | null {
  const { t } = useTranslation(USER_SYNC_NAMESPACE);
  return canGoBack ? (
    <Button variant='outline' disabled={!!pending} onClick={back}>
      {t('sync.back')}
    </Button>
  ) : null;
}

/** To the list of sources. */
function Back(): ReactElement {
  const { t } = useTranslation(USER_SYNC_NAMESPACE);
  const { pathname } = useLocation();
  return (
    <Button
      variant='outline'
      className='ms-auto'
      nativeButton={false}
      render={<Link to={pathname.replace(/\/[^/]+\/sync\/?$/u, '')} />}
    >
      {t('sync.backToList')}
    </Button>
  );
}

/** Leaves the page, which asks when choices would be lost and cancels the sync. */
function CancelSync({
  disabled,
}: {
  readonly disabled?: boolean;
}): ReactElement {
  const { t } = useTranslation(USER_SYNC_NAMESPACE);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  return (
    <Button
      variant='outline'
      disabled={disabled}
      onClick={() => void navigate(pathname.replace(/\/[^/]+\/sync\/?$/u, ''))}
    >
      {t('sync.cancel')}
    </Button>
  );
}
