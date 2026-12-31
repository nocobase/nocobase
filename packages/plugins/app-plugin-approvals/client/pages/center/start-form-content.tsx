import { useApprovalSlots } from '#extensions/slots';
/**
 * The start form (ui.md 4.2), for a new approval (`/approvals/new/:key`) and for a saved draft, which its
 * document page opens here. The fields are the approval's own `steps/start.tsx` when it has one, otherwise the default
 * form of the current version's `start` column; the expected path is recomputed 500 ms after the input stops.
 */
import {
  usePageBreadcrumb,
  useToaster,
  useSubmission,
  PendingSubmissionError,
} from '@nocobase/app-client';
import {
  keepPreviousData,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { ArrowLeft, ChevronDown, Send } from 'lucide-react';
import {
  Children,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactElement,
} from 'react';
import { useLocation, useNavigate, useParams } from 'react-router';

import { ApprovalForm } from '#components/approval-form';
import { ButtonLink } from '#components/button-link';
import { ApprovalMark } from '#components/approval-mark';
import { DocumentUpdated } from '#components/document-updated';
import { useLeaveGuard } from '#components/leave-guard';
import { PathPreview } from '#components/path-preview';
import { groupPath } from '#lib/container-steps';
import { StatusBadge } from '#components/status-badge';
import { Alert, AlertDescription } from '#components/ui/alert';
import { Badge } from '#components/ui/badge';
import { Button } from '#components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '#components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '#components/ui/dialog';
import {
  Empty,
  EmptyContent,
  EmptyHeader,
  EmptyTitle,
} from '#components/ui/empty';
import { Skeleton } from '#components/ui/skeleton';
import { Spinner } from '#components/ui/spinner';
import { useApprovalApi } from '#hooks/use-approval-api';
import { useIsMobile } from '#hooks/use-mobile';
import { canonical } from '../../../shared/definition/canonical.js';
import { documentStatusKey } from '../../../shared/document-status.js';
import { COUNTS_QUERY_KEY } from '#hooks/use-task-counts';
import {
  errorMessage,
  errorReason,
  fieldViolations,
  isNetworkError,
  throwSubmissionError,
} from '#lib/errors';
import {
  isEditable,
  requiredErrors,
  writableValues,
  type FormValues,
} from '#lib/form-values';
import { useApprovalFlowsTranslation } from '#lib/i18n';
import type {
  ApprovalDocument,
  ApprovalPathStepView,
  ApprovalStartForm,
} from '../../../shared/views.js';
import {
  CENTER_PATH,
  boxTabPath,
  selectedPath,
  startPath,
  tasksPath,
} from '../../paths.js';
import {
  MINE_QUERY_KEY,
  OPENED_FROM_LIST,
  openedFromList,
  TASKS_QUERY_KEY,
  useHoldDocument,
  useStaysOnDocument,
} from './shared.js';

const FINAL_START_ERRORS = new Set([
  'APPROVAL_DISABLED',
  'NOT_INITIATOR',
  'APPROVAL_FLOW_NOT_FOUND',
  'NO_CURRENT_VERSION',
]);

export default function ApprovalStartFormPage(): ReactElement {
  const { key = '' } = useParams();
  return <StartForm key={key} approvalKey={key} />;
}

const DEBOUNCE_MS = 500;

/** The expected path for the values typed so far; a failed request keeps the last result and says so. */
function usePathPreview(
  approvalKey: string,
  values: FormValues,
  language: string,
  versionId: string,
  revision: number,
  draftId?: string,
) {
  const api = useApprovalApi();
  const [steps, setSteps] = useState<readonly ApprovalPathStepView[]>();
  const [loading, setLoading] = useState(false);
  const [staleVersion, setStaleVersion] = useState<{
    versionId: string;
    revision: number;
  }>();
  const [failed, setFailed] = useState(false);
  const serialized = JSON.stringify(values);
  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => {
      setLoading(true);
      api
        .previewPath(
          approvalKey,
          JSON.parse(serialized) as FormValues,
          controller.signal,
          language,
          { versionId, revision, ...(draftId ? { draftId } : {}) },
        )
        .then(
          (next) => {
            if (controller.signal.aborted) return;
            setSteps(next);
            setFailed(false);
            setStaleVersion(undefined);
          },
          (error) => {
            if (!controller.signal.aborted) {
              setSteps(undefined);
              setFailed(true);
              if (errorReason(error) === 'DOCUMENT_CHANGED')
                setStaleVersion({ versionId, revision });
            }
          },
        )
        .finally(() => {
          if (!controller.signal.aborted) setLoading(false);
        });
    }, DEBOUNCE_MS);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [api, approvalKey, language, serialized, versionId, revision, draftId]);
  return {
    steps,
    loading,
    failed,
    stale:
      staleVersion?.versionId === versionId &&
      staleVersion.revision === revision,
  };
}

/** How a saved draft's form keeps its document page up to date, and is kept by it. */
interface DraftPage {
  /** Shows what a save or submission answered with; `keepInput` leaves the form with what was typed since. */
  onSaved?: (result: ApprovalDocument, keepInput: boolean) => Promise<void>;
  /** The form holds input that a newer version of the draft must not replace. */
  onHold?: (holds: boolean) => void;
  /** The draft changed elsewhere while the form held input: shows the newer version instead of it. */
  onRefresh?: (() => void) | undefined;
}

export function StartForm({
  approvalKey,
  draft,
  onBack,
  onRemoved,
  ...page
}: DraftPage & {
  approvalKey: string;
  /** A saved draft: opened by the current version, with what it holds. */
  draft?: ApprovalDocument;
  /** Beside a list, which names the page: shows the list again on a narrow screen. */
  onBack?: () => void;
  /** Beside a list: the draft was deleted, and the list decides what to show instead. */
  onRemoved?: () => void;
}): ReactElement {
  const { t, i18n } = useApprovalFlowsTranslation();
  const api = useApprovalApi();
  const navigate = useNavigate();
  const form = useQuery({
    queryKey: [
      'approvalFlows',
      'startForm',
      approvalKey,
      i18n.language,
      draft?.id,
    ],
    placeholderData: keepPreviousData,
    queryFn: () =>
      api.startForm(approvalKey, i18n.language, undefined, draft?.id),
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
  usePageBreadcrumb(
    onBack
      ? undefined
      : [
          { label: t('nav.center'), to: tasksPath(draft ? 'mine' : 'pending') },
          ...(draft
            ? []
            : [{ label: t('center.start.title'), to: startPath() }]),
          { label: form.data?.name ?? draft?.name ?? t('center.start.title') },
        ],
  );
  if (form.isPending || (form.data && form.data.key !== approvalKey))
    return (
      <div className='mx-auto w-full max-w-6xl space-y-4 p-5 md:p-6'>
        <Skeleton className='h-8 w-64' />
        <Skeleton className='h-64 w-full' />
      </div>
    );
  if (form.isError && !form.data)
    return (
      <div className='mx-auto w-full max-w-6xl p-5 md:p-6'>
        <Empty className='border'>
          <EmptyHeader>
            <EmptyTitle>{errorMessage(t, form.error)}</EmptyTitle>
          </EmptyHeader>
          <EmptyContent>
            {/* Retrying cannot start a stopped approval or one you may not start: offer the others instead. */}
            {FINAL_START_ERRORS.has(errorReason(form.error) ?? '') ? (
              <Button
                variant='outline'
                onClick={() => void navigate(startPath())}
              >
                {t('center.start.title')}
              </Button>
            ) : (
              <Button variant='outline' onClick={() => void form.refetch()}>
                {t('center.list.retry')}
              </Button>
            )}
          </EmptyContent>
        </Empty>
      </div>
    );
  return (
    <StartFormBody
      key={JSON.stringify([form.data.viewerId, approvalKey, draft?.id])}
      form={form.data}
      {...(draft ? { draft } : {})}
      {...(onBack ? { onBack } : {})}
      {...(onRemoved ? { onRemoved } : {})}
      {...page}
    />
  );
}

type StartIntent = {
  submit: boolean;
  documentId?: string | undefined;
  values: FormValues;
  versionId: string;
  revision: number;
};
type PendingStart = Pick<StartIntent, 'submit' | 'documentId'> & {
  requestId: string;
};

function readPending(key: string): PendingStart | undefined {
  try {
    const item = JSON.parse(
      sessionStorage.getItem(key) ?? 'null',
    ) as PendingStart | null;
    if (
      item &&
      typeof item.submit === 'boolean' &&
      typeof item.requestId === 'string'
    )
      return item;
  } catch {
    // Blocked session storage still allows in-memory recovery.
  }
}

function sameValues(a: FormValues, b: FormValues) {
  return JSON.stringify(canonical(a)) === JSON.stringify(canonical(b));
}

function StartFormBody({
  form: openedForm,
  draft,
  onBack,
  onRemoved,
  onSaved,
  onHold,
  onRefresh,
}: DraftPage & {
  form: ApprovalStartForm;
  draft?: ApprovalDocument;
  onBack?: () => void;
  onRemoved?: () => void;
}): ReactElement {
  const { t, i18n } = useApprovalFlowsTranslation();
  const api = useApprovalApi();
  const toaster = useToaster();
  const navigate = useNavigate();
  const location = useLocation();
  // A draft beside its list stays that history entry when it is saved or submitted, so the way back still ends there.
  const entry =
    onBack && openedFromList(location.state) ? OPENED_FROM_LIST : undefined;
  const queryClient = useQueryClient();
  const scope = JSON.stringify([
    'approvalStart',
    window.location.pathname.split(`${CENTER_PATH}/`)[0],
    openedForm.viewerId,
    openedForm.key,
    draft?.id,
  ]);
  const submission = useSubmission({ scope });
  const original = useRef<StartIntent | undefined>(undefined);
  const [intent, setIntent] = useState(() => readPending(scope));
  // An unconfirmed request restored after a reload, whose original values stayed only in the memory of the old page.
  const [reloaded, setReloaded] = useState(() => intent !== undefined);
  const [confirmed, setConfirmed] = useState<ApprovalDocument>();
  const pending = submission.pending ? intent : undefined;
  const target = confirmed ?? draft;
  const closed = confirmed !== undefined && confirmed.status !== 'draft';
  const remember = (next?: PendingStart) => {
    setIntent(next);
    try {
      if (next) sessionStorage.setItem(scope, JSON.stringify(next));
      else sessionStorage.removeItem(scope);
    } catch {
      // The submission controller keeps its snapshot in memory.
    }
    if (!next) original.current = undefined;
  };
  const [pinned, setPinned] = useState(openedForm);
  const definitionChanged =
    openedForm.versionId !== pinned.versionId ||
    openedForm.revision !== pinned.revision;
  const form = definitionChanged ? pinned : openedForm;
  const [stale, setStale] = useState(false);
  const initial = useMemo<FormValues>(() => {
    const initialValues: FormValues = { ...draft?.values };
    for (const field of form.fields) {
      if (field.defaultValue === undefined) continue;
      if (!draft || (!isEditable(field) && initialValues[field.name] == null))
        initialValues[field.name] = field.defaultValue;
    }
    return initialValues;
  }, [draft, form.fields]);
  const [values, setValues] = useState<FormValues>(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [failure, setFailure] = useState<string | null>(null);
  const [busy, setBusy] = useState<
    'draft' | 'submit' | 'delete' | 'refresh' | null
  >(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [pathOpen, setPathOpen] = useState(false);
  const dirty = JSON.stringify(values) !== JSON.stringify(initial);
  const latestValues = useRef(values);
  useEffect(() => {
    latestValues.current = values;
  }, [values]);
  const recoveryRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (!busy && (pending || confirmed))
      recoveryRef.current?.scrollIntoView?.({ block: 'center' });
  }, [pending, confirmed, busy]);
  const guard = useLeaveGuard(
    dirty || Boolean(confirmed),
    useStaysOnDocument(draft?.id, undefined),
  );
  useHoldDocument(
    dirty || Boolean(confirmed) || busy !== null || submission.pending,
    onHold,
  );
  const { documentBanners: banners, confirmations } = useApprovalSlots();
  // Someone was asked to fill in and submit this one, so it is discarded rather than deleted.
  const requested = draft?.pluginDraft === true;
  const preview = usePathPreview(
    form.key,
    values,
    i18n.language,
    form.versionId,
    form.revision,
    draft?.id,
  );
  const formStale = stale || preview.stale || definitionChanged;
  const formRef = useRef<HTMLDivElement | null>(null);
  const mobile = useIsMobile();

  const [refreshed, setRefreshed] = useState(false);
  const dropped = refreshed ? [] : (target?.draftLoss?.labels ?? []);

  const scrollToFirstError = (names: readonly string[]) => {
    requestAnimationFrame(() => {
      const root = formRef.current;
      if (!root) return;
      for (const name of names) {
        const target = root.querySelector<HTMLElement>(
          `[data-field="${CSS.escape(name)}"]`,
        );
        if (target) {
          target.scrollIntoView?.({ block: 'center', behavior: 'smooth' });
          target.querySelector<HTMLElement>('input,textarea,button')?.focus();
          return;
        }
      }
    });
  };

  const fail = (error: unknown) => {
    if (errorReason(error) === 'DOCUMENT_CHANGED') {
      setStale(true);
      setFailure(null);
      return;
    }
    const violations = fieldViolations(error);
    if (violations.length) {
      const next: Record<string, string> = {};
      for (const violation of violations)
        next[violation.field] =
          violation.description || t('center.form.invalid');
      setErrors(next);
      scrollToFirstError(Object.keys(next));
    }
    if (
      errorReason(error) === 'DRAFT_CHANGED' ||
      errorReason(error) === 'SETTINGS_CHANGED'
    )
      setFailure(t('center.errors.reloaded'));
    else setFailure(errorMessage(t, error));
  };

  const refresh = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: MINE_QUERY_KEY }),
      // The numbers of the drafts and of each approval.
      queryClient.invalidateQueries({ queryKey: TASKS_QUERY_KEY }),
      queryClient.invalidateQueries({ queryKey: COUNTS_QUERY_KEY }),
    ]);
  };

  const refreshForm = async () => {
    setBusy('refresh');
    try {
      const next = await api.startForm(
        form.key,
        i18n.language,
        undefined,
        draft?.id,
      );
      setValues((previous) =>
        Object.fromEntries(
          next.fields.flatMap((field) => {
            if (!isEditable(field))
              return field.defaultValue === undefined
                ? []
                : [
                    [
                      field.name,
                      draft?.values[field.name] ?? field.defaultValue,
                    ],
                  ];
            const old = form.fields.find((f) => f.name === field.name);
            if (
              old?.interface === field.interface &&
              old.widget === field.widget &&
              JSON.stringify(old.columns) === JSON.stringify(field.columns) &&
              Object.hasOwn(previous, field.name)
            ) {
              const value = previous[field.name];
              const options = field.options?.values;
              if (!options) return [[field.name, value]];
              if (Array.isArray(value))
                return [
                  [
                    field.name,
                    value.filter((item) => options.includes(String(item))),
                  ],
                ];
              if (options.includes(String(value))) return [[field.name, value]];
            }
            return field.defaultValue === undefined
              ? []
              : [[field.name, field.defaultValue]];
          }),
        ),
      );
      queryClient.setQueryData(
        ['approvalFlows', 'startForm', form.key, i18n.language, draft?.id],
        next,
      );
      setPinned(next);
      setRefreshed(true);
      setStale(false);
      setErrors({});
      setFailure(null);
    } catch (error) {
      setFailure(errorMessage(t, error));
    } finally {
      setBusy(null);
    }
  };
  const openDocument = async (result: ApprovalDocument, replace: boolean) => {
    guard.release();
    // A resumed draft and its submitted details share the same route and query.
    await onSaved?.(result, false);
    // It opens beside "Started by me", which now holds it.
    void navigate(selectedPath('mine', result.id), {
      replace,
      ...(replace ? { state: entry } : {}),
    });
  };
  const accept = async (result: ApprovalDocument, sent?: StartIntent) => {
    remember();
    setConfirmed(result);
    // The write is complete even if refreshing another view fails.
    void refresh().catch(() => setFailure(t('center.list.failed')));
    if (!sent && sameValues(latestValues.current, initial)) {
      await openDocument(result, true);
      return;
    }
    if (
      !sent ||
      !sameValues(
        sent.values,
        writableValues(form.fields, latestValues.current),
      ) ||
      (!sent.submit && result.status !== 'draft')
    ) {
      // What was typed since the save is compared with what was saved.
      if (result.status === 'draft') await onSaved?.(result, true);
      return;
    }
    if (result.status === 'draft') {
      guard.release();
      // The list starts over on its drafts and opens the form again, from what was saved.
      await onSaved?.(result, false);
      toaster.show({ type: 'success', title: t('center.form.draftSaved') });
      void navigate(selectedPath('mine', result.id, 'draft'), {
        replace: Boolean(onBack),
        state: entry,
      });
    } else {
      toaster.show({
        type: 'success',
        title:
          result.status === 'running'
            ? t('center.form.submitted')
            : t(`center.status.${documentStatusKey(result)}`),
      });
      await openDocument(result, Boolean(target));
    }
  };

  // A read never reissues a possibly unsent submission. Missing results are inconclusive.
  const check = async () => {
    if (!pending || busy) return;
    setBusy('refresh');
    setFailure(null);
    try {
      const id =
        pending.documentId ??
        (await api.startForm(form.key, i18n.language, pending.requestId))
          .createdDocumentId;
      if (!id) {
        setFailure(t('center.form.noReceipt'));
        return;
      }
      const current = await api.document(id, i18n.language);
      if (
        !current?.id ||
        !current.status ||
        (pending.submit && current.status === 'draft')
      ) {
        setFailure(t('center.form.noReceipt'));
        return;
      }
      const sent = original.current;
      const patch = pending.documentId && !pending.submit;
      const matches =
        sent &&
        Object.entries(sent.values).every(([name, value]) =>
          sameValues({ value }, { value: current.values[name] }),
        );
      submission.acknowledgeOutcome('committed');
      // A document lookup proves its current state, not which original packet was applied.
      await accept(current, patch && matches ? sent : undefined);
      if (patch && !matches) setFailure(t('center.form.reviewDraft'));
    } catch (error) {
      setFailure(errorMessage(t, error));
    } finally {
      setBusy(null);
    }
  };

  const save = async (submit: boolean, retry = false) => {
    if (busy || closed || (submission.pending && !retry)) return;
    setFailure(null);
    if (submit && !retry) {
      const missing = requiredErrors(
        form.fields,
        values,
        t('center.form.required'),
      );
      setErrors(missing);
      if (Object.keys(missing).length) {
        scrollToFirstError(
          form.fields
            .map((field) => field.name)
            .filter((name) => missing[name]),
        );
        return;
      }
    } else setErrors({});
    setBusy(submit ? 'submit' : 'draft');
    const input = original.current ?? {
      submit,
      documentId: pending?.documentId ?? target?.id,
      values: writableValues(form.fields, values),
      versionId: form.versionId,
      revision: form.revision,
    };
    try {
      const result = await submission.run(
        input,
        async (requestId, signal, sent) => {
          original.current = sent;
          setReloaded(false);
          const { documentId, submit, ...body } = sent;
          remember({ requestId, documentId, submit });
          try {
            const response = !documentId
              ? await api.createDocument(
                  form.key,
                  { ...body, submit, requestId },
                  signal,
                )
              : submit
                ? await api.documentAction(
                    documentId,
                    'submit',
                    { ...body, requestId },
                    signal,
                  )
                : await api.updateDocument(documentId, body.values, signal);
            if (
              !response?.id ||
              !response.status ||
              (submit && response.status === 'draft')
            )
              throw new Error('Incomplete approval response.');
            return response;
          } catch (error) {
            if (errorReason(error) === 'REQUEST_ID_REUSED')
              throw new Error('Unverifiable receipt.', { cause: error });
            throwSubmissionError(error);
          }
        },
      );
      if (result) await accept(result, input);
    } catch (error) {
      if (error instanceof PendingSubmissionError)
        setFailure(t('center.form.restore'));
      else if (
        error instanceof Error &&
        errorReason(error.cause) === 'REQUEST_ID_REUSED'
      )
        setFailure(t('center.form.reviewCurrent'));
      else if (!isNetworkError(error)) {
        submission.acknowledgeOutcome('not-committed');
        remember();
        fail(error);
      }
    } finally {
      setBusy(null);
    }
  };

  const remove = async () => {
    if (!draft) return;
    setBusy('delete');
    try {
      await api.deleteDocument(draft.id);
      guard.release();
      setConfirmDelete(false);
      await refresh();
      toaster.show({
        type: 'success',
        title: t(
          requested ? 'center.form.discarded' : 'center.form.draftDeleted',
        ),
      });
      if (onRemoved) onRemoved();
      else void navigate(boxTabPath('mine', 'draft'), { replace: true });
    } catch (error) {
      setConfirmDelete(false);
      fail(error);
    } finally {
      setBusy(null);
    }
  };

  // Filling in the form is the first step.
  const stepCount = groupPath(preview.steps ?? []).length + 1;
  const pathCard = (
    <Card>
      {/* On a phone the button that unfolds the card already says this. */}
      {mobile ? null : (
        <CardHeader className='border-b'>
          <CardTitle>{t('center.path.title')}</CardTitle>
          {preview.steps ? (
            <CardDescription>
              {t('center.path.hint', { count: stepCount })}
            </CardDescription>
          ) : null}
        </CardHeader>
      )}
      <CardContent>
        <PathPreview
          steps={preview.steps}
          loading={preview.loading}
          failed={preview.failed}
          filling
        />
      </CardContent>
    </Card>
  );
  const buttons = (
    <>
      {draft ? (
        <Button
          variant='destructive'
          className='mr-auto'
          disabled={busy !== null || submission.pending || closed}
          onClick={() => setConfirmDelete(true)}
        >
          {t(requested ? 'center.form.discard' : 'center.form.deleteDraft')}
        </Button>
      ) : null}
      {draft ? null : (
        <Button
          variant='ghost'
          disabled={busy !== null}
          onClick={() => void navigate(startPath())}
        >
          {t('center.dialog.cancel')}
        </Button>
      )}
      {form.draftAllowed ? (
        <Button
          variant='outline'
          disabled={busy !== null || formStale || submission.pending || closed}
          onClick={() => void save(false)}
        >
          {busy === 'draft' ? <Spinner /> : null}
          {t('center.form.saveDraft')}
        </Button>
      ) : null}
      <Button
        disabled={busy !== null || formStale || submission.pending || closed}
        onClick={() => void save(true)}
      >
        {busy === 'submit' ? <Spinner /> : <Send aria-hidden />}
        {t('center.form.submit')}
      </Button>
    </>
  );
  return (
    <div className='@container/start mx-auto flex w-full max-w-6xl flex-col gap-4 p-5 pb-24 md:p-6'>
      {onBack ? (
        <Button
          variant='ghost'
          size='sm'
          className='-ml-2 w-fit lg:hidden'
          onClick={onBack}
        >
          <ArrowLeft aria-hidden />
          {t('center.detail.backToList')}
        </Button>
      ) : (
        <ButtonLink
          variant='ghost'
          size='sm'
          className='-ml-2 w-fit'
          to={draft ? tasksPath('mine') : startPath()}
        >
          <ArrowLeft aria-hidden />
          {t(draft ? 'center.detail.backToList' : 'center.start.back')}
        </ButtonLink>
      )}
      {draft &&
        banners.map(({ component: Banner, key }) => (
          <Banner key={key} document={draft} />
        ))}
      <div className='flex items-start gap-3'>
        <ApprovalMark name={form.name} icon={form.icon} />
        <div className='min-w-0 flex-1'>
          <div className='flex flex-wrap items-center gap-2'>
            <h1 className='text-xl font-semibold'>{form.name}</h1>
            {draft ? (
              <StatusBadge status={requested ? 'toSubmit' : 'draft'} />
            ) : null}
            <span className='ml-auto flex gap-1.5'>
              {form.category ? (
                <Badge variant='outline'>{form.category}</Badge>
              ) : null}
              <Badge variant='outline'>V{form.versionNo}</Badge>
            </span>
          </div>
          {form.description ? (
            <p className='mt-1 text-sm text-muted-foreground'>
              {form.description}
            </p>
          ) : null}
        </div>
      </div>
      {(dropped.length > 0 || formStale) && (
        <Alert>
          <AlertDescription className='flex flex-wrap items-center justify-between gap-2'>
            <span className='min-w-0 [overflow-wrap:anywhere]'>
              {dropped.length
                ? t('center.form.dropped', {
                    fields: dropped.join(t('center.people.separator')),
                  })
                : t('center.errors.formChanged')}
            </span>
            <Button
              variant='outline'
              size='sm'
              disabled={busy !== null || Boolean(pending)}
              onClick={() => void refreshForm()}
            >
              {busy === 'refresh' && <Spinner />}
              {t('center.errors.refreshForm')}
            </Button>
          </AlertDescription>
        </Alert>
      )}
      {pending && !busy ? (
        <Alert ref={recoveryRef}>
          <AlertDescription>
            {/* The original values live only in memory, never in storage that outlasts the page, so a reload loses
            them; the page says so rather than offering a retry that looks as if it kept them. */}
            {t(
              reloaded
                ? 'center.form.uncertainReloaded'
                : 'center.form.uncertain',
            )}
            <div className='mt-2 flex flex-wrap gap-2'>
              <Button variant='outline' onClick={() => void check()}>
                {t('center.form.check')}
              </Button>
              {(!pending.documentId || pending.submit) && (
                <Button
                  variant='outline'
                  onClick={() => void save(pending.submit, true)}
                >
                  {t(
                    pending.submit
                      ? 'center.form.retrySubmit'
                      : 'center.form.retrySave',
                  )}
                </Button>
              )}
              <Button
                variant='link'
                onClick={() => void navigate(tasksPath('mine'))}
              >
                {t('center.tabs.mine')}
              </Button>
            </div>
          </AlertDescription>
        </Alert>
      ) : confirmed ? (
        <Alert ref={recoveryRef}>
          <AlertDescription>
            {t('center.form.confirmed', {
              id: confirmed.id,
              status: t(`center.status.${documentStatusKey(confirmed)}`),
            })}
            <Button
              variant='link'
              onClick={() => void navigate(selectedPath('mine', confirmed.id))}
            >
              {t('center.list.view')}
            </Button>
          </AlertDescription>
        </Alert>
      ) : null}
      {onRefresh && !pending && !busy ? (
        <DocumentUpdated onRefresh={onRefresh} />
      ) : null}
      {failure ? (
        <Alert variant='destructive' role='alert'>
          <AlertDescription>{failure}</AlertDescription>
        </Alert>
      ) : null}
      {/* Phone: the path folds above the form (ui.md 4.2). */}
      {mobile ? (
        <div>
          <button
            type='button'
            className='flex w-full items-center justify-between rounded-lg border bg-card px-4 py-3 text-sm font-medium'
            aria-expanded={pathOpen}
            onClick={() => setPathOpen(!pathOpen)}
          >
            {preview.steps
              ? t('center.path.titleCount', { count: stepCount })
              : t('center.path.title')}
            <ChevronDown
              aria-hidden
              className={pathOpen ? 'size-4 rotate-180' : 'size-4'}
            />
          </button>
          {pathOpen ? <div className='mt-2'>{pathCard}</div> : null}
        </div>
      ) : null}
      <div className='grid items-start gap-4 @[52rem]/start:grid-cols-[minmax(0,1fr)_20rem]'>
        <Card>
          <CardHeader className='border-b'>
            <CardTitle>{t('center.form.title')}</CardTitle>
            <CardDescription>{t('center.form.hint')}</CardDescription>
          </CardHeader>
          <CardContent className='@container/content'>
            <div ref={formRef}>
              <ApprovalForm
                ui={form.ui}
                uiUnavailable={form.uiUnavailable}
                state={{
                  fields: form.fields,
                  attachmentTarget: target
                    ? { documentId: target.id, approvalKey: form.key }
                    : { approvalKey: form.key },
                  values,
                  errors,
                  readOnly: false,
                  onChange: (name, value) => {
                    setValues((current) => ({ ...current, [name]: value }));
                    if (errors[name])
                      setErrors((current) => {
                        const next = { ...current };
                        delete next[name];
                        return next;
                      });
                  },
                  task: {
                    nodeKey: 'start',
                    mode: 'start',
                    task: null,
                    document: {
                      status: draft?.status ?? 'draft',
                      title: draft?.title ?? form.name,
                      initiator: draft?.initiator ?? null,
                      version: { id: form.versionId, no: form.versionNo },
                    },
                  },
                }}
              />
            </div>
          </CardContent>
          <CardFooter className='hidden justify-end gap-2 md:flex'>
            {buttons}
          </CardFooter>
        </Card>
        {mobile ? null : pathCard}
      </div>
      {mobile ? (
        <div className='fixed inset-x-0 bottom-0 z-20 flex justify-end gap-2 border-t bg-background p-3'>
          {buttons}
        </div>
      ) : null}
      <Dialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {t(
                requested
                  ? 'center.form.discardTitle'
                  : 'center.form.deleteDraft',
              )}
            </DialogTitle>
            <DialogDescription>
              {t(
                requested
                  ? 'center.form.discardConfirm'
                  : 'center.form.deleteDraftConfirm',
              )}
            </DialogDescription>
          </DialogHeader>
          {requested
            ? Children.toArray(
                confirmations.map((confirmation) =>
                  confirmation({ kind: 'discardDraft' }, draft),
                ),
              )
            : null}
          <DialogFooter>
            <Button variant='outline' onClick={() => setConfirmDelete(false)}>
              {t('center.dialog.cancel')}
            </Button>
            <Button
              variant='destructive'
              disabled={busy === 'delete'}
              onClick={() => void remove()}
            >
              {busy === 'delete' ? <Spinner /> : null}
              {t(requested ? 'center.form.discard' : 'center.form.deleteDraft')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {guard.dialog}
    </div>
  );
}
