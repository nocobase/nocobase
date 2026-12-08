// Record status flow pattern: when a record moves through statuses its code defines (planning → active → done or
// cancelled), shown on the detail page and in the drawer. Not for approvals: those run in the workflow plugin, whose
// pages show them. Uses StatusBadge for the current status; one outline button per transition the current status
// offers (no button for the others), apart from the Edit form; AlertDialog to confirm a transition that ends the work;
// PendingButton; the status history as a timeline (from → to, who, when); and LifecycleDiagram with the current status
// highlighted. LifecycleDiagram draws a record's own lifecycle; FlowDiagram (settings.tsx) draws any other graph.
// The open confirmation is `?confirm=<transition>` in the URL, so a reload or a shared link reopens the question and
// the browser's back closes it; the status changes only when the question's own button is pressed.
import {
  ApiClientError,
  useApiClient,
  useSubmission,
  useToaster,
} from '@nocobase/app-client';
import { useAuthentication } from '@nocobase/app-plugin-authentication/client';
import { useLocale, useTranslation } from '@nocobase/i18n/client';
import { ArrowRightIcon } from 'lucide-react';
import { useState, type ReactElement } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router';
import { LifecycleDiagram } from '#components/lifecycle-diagram';
import { Loading } from '#components/loading';
import { PendingButton } from '#components/pending-button';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '#components/ui/alert-dialog';
import { Button } from '#components/ui/button';
import { announceDataChange } from '#hooks/use-data-changes';
import { useListData } from '#hooks/use-list-data';
import {
  API,
  availableTransitions,
  historyScope,
  projectLifecycle,
  projectScope,
  useProjectFormat,
  type Project,
  type ProjectStatus,
  type ProjectTransition,
  type StatusChange,
} from './model.js';
import { ProjectStatusBadge } from './status-badge.js';

/** The flow's kinds of step, for the diagram's icons and tones. */
const STATE_KINDS = {
  planning: 'start',
  active: 'work',
  done: 'success',
  cancelled: 'negative',
} as const satisfies Record<ProjectStatus, string>;

/**
 * Everything about a project's status in one block: the current status and its actions, the diagram and the
 * history. The detail page puts it in a Card; the drawer shows it under the fields.
 */
export function ProjectStatusFlow({
  project,
}: {
  readonly project: Project;
}): ReactElement {
  const { t } = useTranslation();
  const format = useProjectFormat();
  const history = useListData<{ data: StatusChange[] }>(
    `${API}/${encodeURIComponent(project.id)}/history`,
    { scopes: [historyScope(project.id)] },
  );
  const changes = history.error ? undefined : history.data?.data;
  return (
    <div className='flex flex-col gap-4'>
      <div className='flex flex-wrap items-center justify-between gap-3'>
        <ProjectStatusBadge status={project.status} />
        <ProjectStatusActions project={project} />
      </div>
      <LifecycleDiagram
        description={projectLifecycle(format.status, format.transition)}
        currentState={project.status}
        visitedStates={changes?.map((change) => change.toStatus)}
        history={changes
          ?.filter((change) => change.fromStatus)
          .map((change) => ({
            transition: change.transition,
            from: change.fromStatus,
            to: change.toStatus,
          }))}
        availableTransitions={availableTransitions(project.status).map(
          (transition) => transition.name,
        )}
        stateKind={(state) => STATE_KINDS[state.name as ProjectStatus]}
        ariaLabel={t('uiReference.statusFlow')}
        autoHeight
      />
      <section className='flex flex-col gap-2'>
        <h3 className='text-sm font-medium'>{t('uiReference.history')}</h3>
        {history.error ? (
          <div className='flex flex-wrap items-center gap-2 text-sm'>
            <p className='text-destructive'>{t('uiReference.historyFailed')}</p>
            <Button variant='outline' size='sm' onClick={history.reload}>
              {t('uiReference.retry')}
            </Button>
          </div>
        ) : changes ? (
          <StatusHistory changes={changes} />
        ) : (
          <Loading label={t('uiReference.loading')} className='min-h-12' />
        )}
      </section>
    </div>
  );
}

/** One outline button per transition the current status offers; those that end the work ask first. */
function ProjectStatusActions({
  project,
}: {
  readonly project: Project;
}): ReactElement | null {
  const { t } = useTranslation();
  const format = useProjectFormat();
  const api = useApiClient();
  const toaster = useToaster();
  const { session } = useAuthentication();
  const submission = useSubmission({
    scope: `${session?.user.id}:uiReference:transition:${project.id}`,
  });
  const [running, setRunning] = useState<string>();
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const transitions = availableTransitions(project.status);
  // Only a transition this status offers and that asks first can be open; any other `confirm` is ignored.
  const confirming = transitions.find(
    (transition) =>
      transition.confirm && transition.name === params.get('confirm'),
  );
  const setConfirming = (transition: ProjectTransition | undefined) => {
    // Closing a question this page opened goes back in history, so Back afterwards does not reopen it; one opened
    // from a link closes by removing `confirm` in place.
    if (!transition && (location.state as ConfirmState | null)?.confirm) {
      void navigate(-1);
      return;
    }
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        if (transition) next.set('confirm', transition.name);
        else next.delete('confirm');
        return next;
      },
      transition
        ? { state: { confirm: true } satisfies ConfirmState }
        : { replace: true },
    );
  };
  if (!transitions.length) return null;
  const fire = async (transition: ProjectTransition) => {
    setRunning(transition.name);
    try {
      const result = await submission.run(
        { id: project.id, transition: transition.name },
        (key, signal, input) =>
          api.request<{ data: Project }>({
            path: `${API}/${encodeURIComponent(input.id)}/transitions`,
            method: 'POST',
            headers: { 'Idempotency-Key': key },
            signal,
            json: { transition: input.transition },
          }),
      );
      if (!result) return;
      const scope = projectScope(project.id);
      // The page and the drawer take the response; the history, the list and the overview read again.
      announceDataChange({ scopes: [scope], results: { [scope]: result } });
      toaster.show({
        type: 'success',
        title: t('uiReference.statusChanged', {
          status: format.status(result.data.status),
        }),
      });
    } catch (error) {
      // Someone else moved it first: say so, and read it again so the buttons match its status.
      const moved =
        error instanceof ApiClientError &&
        error.reason === 'TRANSITION_NOT_ALLOWED';
      if (moved) announceDataChange({ scopes: [projectScope(project.id)] });
      toaster.show({
        type: 'error',
        title: t(
          moved ? 'uiReference.statusMoved' : 'uiReference.statusChangeFailed',
        ),
      });
    } finally {
      if (confirming) setConfirming(undefined);
      setRunning(undefined);
    }
  };
  return (
    <div className='flex flex-wrap gap-2'>
      {transitions.map((transition) => (
        <PendingButton
          key={transition.name}
          variant='outline'
          size='sm'
          busy={submission.submitting && running === transition.name}
          disabled={submission.submitting || !session}
          pendingLabel={t('uiReference.saving')}
          onClick={() =>
            transition.confirm
              ? setConfirming(transition)
              : void fire(transition)
          }
        >
          {format.transition(transition.name)}
        </PendingButton>
      ))}
      <AlertDialog
        open={Boolean(confirming)}
        onOpenChange={(open) => {
          if (!open && !submission.submitting) setConfirming(undefined);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {confirming
                ? t(`uiReference.confirm_${confirming.name}`, {
                    name: project.name,
                  })
                : null}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {confirming
                ? t(`uiReference.confirm_${confirming.name}Hint`)
                : null}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={submission.submitting}>
              {t('uiReference.cancel')}
            </AlertDialogCancel>
            <AlertDialogAction
              // Cancelling a project ends its work: the one destructive action of the flow.
              variant={
                confirming?.name === 'cancel' ? 'destructive' : 'default'
              }
              disabled={submission.submitting}
              onClick={() => confirming && void fire(confirming)}
            >
              {confirming ? format.transition(confirming.name) : null}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

/** The history as a timeline, newest first: from → to, then who and when. */
function StatusHistory({
  changes,
}: {
  readonly changes: readonly StatusChange[];
}): ReactElement {
  const { t } = useTranslation();
  const { locale } = useLocale();
  const times = new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
  return (
    <ol className='flex flex-col'>
      {changes.map((change) => (
        <li
          key={change.id}
          className='relative flex flex-col gap-1 border-l pb-4 pl-4 last:pb-0'
        >
          <span
            aria-hidden='true'
            className='absolute top-1.5 -left-1 size-2 rounded-full bg-border'
          />
          <div className='flex flex-wrap items-center gap-2'>
            {change.fromStatus ? (
              <>
                <ProjectStatusBadge status={change.fromStatus} size='sm' />
                <ArrowRightIcon
                  className='size-3.5 text-muted-foreground'
                  aria-label={t('uiReference.changedTo')}
                />
              </>
            ) : (
              <span className='text-sm'>{t('uiReference.createdAs')}</span>
            )}
            <ProjectStatusBadge status={change.toStatus} size='sm' />
          </div>
          <p className='text-sm text-muted-foreground'>
            {change.actorName || '—'} ·{' '}
            <time dateTime={change.createdAt}>
              {times.format(new Date(change.createdAt))}
            </time>
          </p>
        </li>
      ))}
    </ol>
  );
}

/** History state of an entry that opened a confirmation. */
interface ConfirmState {
  readonly confirm?: boolean;
}
