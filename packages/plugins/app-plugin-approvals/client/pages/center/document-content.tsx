/**
 * A document's page (ui.md 4.4), the target of every notification and list link. What it shows and which buttons it
 * offers come from the server (`actions`, `myTasks[].allowed`, `fields[].permission`); the page only arranges them.
 * A draft opens as its start form.
 */
import {
  copyText,
  useNavigationSelection,
  usePageBreadcrumb,
  useToaster,
  useSubmission,
} from '@nocobase/app-client';
import {
  keepPreviousData,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { useTranslation } from '@nocobase/i18n/client';
import { cn } from 'cn';
import {
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  CircleSlash,
  CornerUpLeft,
  Link2,
  Undo2,
  MoreHorizontal,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type ReactElement } from 'react';
import { useHref, useLocation, useNavigate, useParams } from 'react-router';

import { CopyMarkLabel, CopyStatus } from './copy-status.js';
import {
  actionLabel,
  buttons as actionRegistry,
} from '../../action-buttons.js';
import { ActionDialog, ExtensionDialog } from '#components/action-dialog';
import { ButtonLink } from '#components/button-link';
import { ApprovalForm } from '#components/approval-form';
import { DefaultForm } from '#components/default-form';
import { DocumentUpdated } from '#components/document-updated';

import { Avatar } from '#components/flow-diagram/node-visuals';
import { groupNodes } from '#lib/container-steps';
import { FlowSteps } from '#components/flow-steps';
import { FlowTimeline } from '#components/flow-timeline';
import { useLeaveGuard } from '#components/leave-guard';
import { People } from '#components/person-name';
import { PrintDocument } from '#components/print-document';
import { StatusBadge } from '#components/status-badge';
import { Alert, AlertAction, AlertDescription } from '#components/ui/alert';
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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '#components/ui/dropdown-menu';
import {
  Empty,
  EmptyContent,
  EmptyHeader,
  EmptyTitle,
} from '#components/ui/empty';
import { Field, FieldLabel } from '#components/ui/field';
import { Input } from '#components/ui/input';
import { Skeleton } from '#components/ui/skeleton';
import { Spinner } from '#components/ui/spinner';
import { Tabs, TabsList, TabsTrigger } from '#components/ui/tabs';
import { Textarea } from '#components/ui/textarea';
import { useApprovalApi } from '#hooks/use-approval-api';
import { useIsMobile } from '#hooks/use-mobile';
import { useRequestId } from '#hooks/use-request-id';
import { useTaskForms } from '#hooks/use-task-forms';
import { COUNTS_QUERY_KEY } from '#hooks/use-task-counts';
import { documentStatusKey } from '../../../shared/document-status.js';
import type { ActionResult } from '#lib/api';
import { firstAnswer, useApprovalSlots } from '#extensions/slots';
import { useHistory } from '#extensions/history';
import {
  errorMessage,
  errorReason,
  errorStatus,
  throwSubmissionError,
  fieldViolations,
  isNetworkError,
} from '#lib/errors';
import {
  createEventPollInterval,
  returnedChanges,
} from '#lib/document-history';
import { documentReference, formatTime, formatWaited } from '#lib/format';
import {
  combineContributions,
  type Operation,
  type OperationInput,
  type OperationKind,
} from '#extensions/operations';
import {
  isEditable,
  requiredErrors,
  writableValues,
  type FormValues,
} from '#lib/form-values';
import { useApprovalFlowsTranslation, type Translate } from '#lib/i18n';
import type { ApprovalFormState } from '../../components/form-context.js';
import type {
  ApprovalCopy,
  ApprovalDocument,
  ApprovalEventView,
  ApprovalFieldView,
  ApprovalTaskView,
} from '../../../shared/views.js';
import {
  CENTER_BOXES,
  CENTER_ROUTE_ID,
  documentPagePath,
  tasksPath,
} from '../../paths.js';
import {
  DOCUMENT_QUERY_KEY,
  MINE_QUERY_KEY,
  TASKS_QUERY_KEY,
  useCopyFocus,
  useHoldDocument,
  useStaysOnDocument,
  documentName,
  type DocumentLinkState,
  useBoxLabel,
} from './shared.js';
import { StartForm } from './start-form-content.js';
import { useCopyMark } from './use-copy-mark.js';

import { ADMIN_DOCUMENTS_PATH, ADMIN_PATH } from '../admin/paths.js';

const MAX_EVENT_PAGES = 20;

/** The center's list routes are `<CENTER_ROUTE_ID>-<box>`, such as `…:approvals-pending`. */
const CENTER_ROUTE_PREFIX = `${CENTER_ROUTE_ID}-`;

/** Reads where the document was opened from; an extension's box keeps its own name and menu entry. */
function linkState(value: unknown): DocumentLinkState | null {
  if (!value || typeof value !== 'object') return null;
  const { from, box, op, taskId, routeId, boxLabel } = value as Record<
    string,
    unknown
  >;
  if (typeof from !== 'string' || !from.startsWith('/')) return null;
  const text = (item: unknown): item is string =>
    typeof item === 'string' && item.trim() !== '';
  return {
    from,
    ...(typeof op === 'string' ? { op } : {}),
    ...(typeof taskId === 'string' ? { taskId } : {}),
    ...(text(box) ? { box } : {}),
    ...(text(routeId) ? { routeId } : {}),
    ...(text(boxLabel) ? { boxLabel } : {}),
  };
}

export default function ApprovalDocumentPage(): ReactElement {
  const { id = '' } = useParams();
  return <DocumentPage key={id} id={id} />;
}

function DocumentPage({ id }: { id: string }): ReactElement {
  const { t } = useApprovalFlowsTranslation();
  const location = useLocation();
  const source = linkState(location.state);
  const inAdmin = location.pathname.startsWith(ADMIN_PATH);
  const back =
    source?.from ?? (inAdmin ? ADMIN_DOCUMENTS_PATH : tasksPath('pending'));
  // An unknown box shows no middle level rather than a translation key.
  const boxName = useBoxLabel(source?.box);
  const boxLabel = source?.boxLabel ?? boxName;
  // A document opened from approval management stays under it, rather than under the approval center.
  const fromAdmin = inAdmin || (source?.from.startsWith(ADMIN_PATH) ?? false);
  // The center's sidebar keeps the list the document was opened from selected, a draft's form included.
  const selectionRouteId =
    source?.routeId ??
    (source?.box && (CENTER_BOXES as readonly string[]).includes(source.box)
      ? `${CENTER_ROUTE_PREFIX}${source.box}`
      : undefined);
  useNavigationSelection(fromAdmin ? undefined : selectionRouteId);
  const [loaded, setLoaded] = useState<ApprovalDocument>();
  usePageBreadcrumb([
    ...(fromAdmin
      ? [{ label: t('nav.admin'), to: back }]
      : [
          { label: t('nav.center'), to: tasksPath('pending') },
          ...(boxLabel ? [{ label: boxLabel, to: back }] : []),
        ]),
    { label: documentName(loaded) || t('center.detail.title') },
  ]);
  return (
    <DocumentDetail
      key={id}
      id={id}
      source={source}
      back={back}
      onDocumentLoaded={setLoaded}
    />
  );
}

export interface DocumentDetailProps {
  readonly id: string;
  readonly source: Partial<DocumentLinkState> | null;
  /**
   * Which opening by the viewer shows the document: each one marks its unread copy as read, once. Null while a list
   * shows it on its own, before anyone chose it.
   */
  readonly opening?: number | null;
  /** Where a document on a page of its own leads once it is handled or cannot be shown. */
  readonly back?: string;
  /** Told each version of the document the page shows, such as for a page that names it in its breadcrumb. */
  readonly onDocumentLoaded?: (document: ApprovalDocument) => void;
  /** Beside a list: shows the list again, where the document cannot be shown. */
  readonly onBack?: () => void;
  /** Beside a list: the viewer has nothing left to do on this document. */
  readonly onHandled?: () => void;
  /** Beside a list: the viewer deleted this draft. */
  readonly onRemoved?: () => void;
}

/** A document as one of the viewer's tasks sees it: `stepTaskId`, while their tasks belong to several steps. */
type LoadedDocument = ApprovalDocument & { readonly stepTaskId?: string };

const pendingTasks = (document: ApprovalDocument) =>
  document.myTasks.filter(
    (task) => task.status === 'pending' && task.kind !== 'cc',
  );

/**
 * The task whose step decides what the page shows: the wanted one, or the first. None while all of the viewer's
 * tasks belong to one step, which the server's own choice already covers.
 */
function stepTask(
  document: ApprovalDocument,
  wanted: string | undefined,
): string | undefined {
  const pending = pendingTasks(document);
  if (new Set(pending.map((task) => task.nodeKey)).size < 2) return undefined;
  return (pending.find((task) => task.id === wanted) ?? pending[0])?.id;
}

/** Whether what the viewer typed on one version of a document still belongs on the other. */
const sameState = (a: LoadedDocument, b: LoadedDocument): boolean =>
  JSON.stringify(stateOf(a)) === JSON.stringify(stateOf(b));
const stateOf = (document: LoadedDocument) => [
  document.status,
  document.run?.id,
  document.run?.revision,
  document.values,
  pendingTasks(document).map((task) => task.id),
];

/** The version of the document on the page; `edition` counts how often another state of it took its place. */
interface Shown {
  readonly document: LoadedDocument;
  readonly edition: number;
}

/** A document with what the viewer may do on it, on its own page or beside the list it was chosen in. */
export function DocumentDetail({
  id,
  source,
  opening = 0,
  back = tasksPath('pending'),
  onDocumentLoaded,
  onBack,
  onHandled,
  onRemoved,
}: DocumentDetailProps): ReactElement {
  const { t, i18n } = useApprovalFlowsTranslation();
  const api = useApprovalApi();
  const history = useHistory();
  const queryClient = useQueryClient();
  const toaster = useToaster();
  const queryKey = [...DOCUMENT_QUERY_KEY, id, i18n.language];
  const [shown, setShown] = useState<Shown>();
  const [holding, setHolding] = useState(false);
  /** Puts a version on the page even while the viewer's input holds the earlier one. */
  const replace = (next: LoadedDocument, keepInput = false) =>
    setShown((current) => ({
      document: next,
      edition: (current?.edition ?? 0) + (keepInput ? 0 : 1),
    }));
  // The task the viewer is on, for a reload to show again.
  const wanted = useRef(source?.taskId);
  /** The document as `taskId` sees it; asked for again when that is not the view it should have. */
  const load = async (
    taskId: string | undefined,
    sent?: string,
  ): Promise<LoadedDocument> => {
    let loaded = await api.document(id, i18n.language, sent);
    const chosen = stepTask(loaded, taskId);
    if (chosen !== sent) loaded = await api.document(id, i18n.language, chosen);
    return chosen ? { ...loaded, stepTaskId: chosen } : loaded;
  };
  const show = async (loaded: LoadedDocument, keepInput = false) => {
    // A reload that started before this one would bring the earlier view back.
    await queryClient.cancelQueries({ queryKey, exact: true });
    wanted.current = loaded.stepTaskId ?? wanted.current;
    replace(
      queryClient.setQueryData<LoadedDocument>(queryKey, loaded) ?? loaded,
      keepInput,
    );
  };
  /** Shows what an action answered with, seen by the task the viewer goes on with. */
  const settle = async (next: ApprovalDocument) => {
    const chosen = stepTask(next, wanted.current);
    let loaded: LoadedDocument = next;
    let complete = true;
    if (chosen)
      try {
        loaded = await load(chosen, chosen);
      } catch {
        // The action itself went through: its answer shows until the next load succeeds.
        const first = stepTask(next, undefined);
        loaded = { ...next, ...(first ? { stepTaskId: first } : {}) };
        complete = false;
      }
    await show(loaded);
    if (!complete)
      void queryClient.invalidateQueries({ queryKey, exact: true });
  };
  const document = useQuery({
    queryKey,
    gcTime: 0,
    placeholderData: keepPreviousData,
    queryFn: () =>
      load(
        wanted.current,
        queryClient.getQueryData<LoadedDocument>(queryKey)?.stepTaskId,
      ),
    refetchOnWindowFocus: (query) =>
      Boolean(query.state.data?.myCopies?.length),
    refetchOnReconnect: 'always',
    retry: (count, error) => isNetworkError(error) && count < 2,
  });
  useCopyFocus(Boolean(document.data?.myCopies?.length), id);
  // Others act on the document while it is open. The page follows, unless that would take away what the viewer typed.
  const latest = document.data;
  const moved = Boolean(
    latest &&
    shown &&
    latest !== shown.document &&
    !sameState(latest, shown.document),
  );
  const updated = moved && holding;
  const current: Shown | undefined =
    !latest || updated || latest === shown?.document
      ? shown
      : {
          document: latest,
          edition: (shown?.edition ?? 0) + (moved || !shown ? 1 : 0),
        };
  if (current !== shown) setShown(current);
  const data = current?.document;
  useEffect(() => {
    if (data) onDocumentLoaded?.(data);
  }, [data, onDocumentLoaded]);
  // The copy the row stands for; a link names none, so the first one still unread, then the latest. It stays the same
  // one once it is read, rather than giving way to the next unread copy.
  const [copyId, setCopyId] = useState<string>();
  const copies = data?.myCopies ?? [];
  const copy =
    copies.find((item) => item.taskId === source?.taskId) ??
    copies.find((item) => item.taskId === copyId) ??
    copies.find((item) => item.status === 'unread') ??
    copies.at(-1);
  if (copy && copy.taskId !== copyId) setCopyId(copy.taskId);
  const { marking, mark } = useCopyMark(id);
  // Only the opening itself marks the copy: one marked unread afterwards stays so through any later reading.
  const marked = useRef<number>(undefined);
  useEffect(() => {
    if (opening === null || !data || marked.current === opening) return;
    marked.current = opening;
    if (copy?.status === 'unread') void mark(copy);
  });
  const eventPollInterval = useMemo(() => createEventPollInterval(), []);
  const events = useQuery({
    // A return can revoke access to every previous snapshot and diff.
    queryKey: [
      ...DOCUMENT_QUERY_KEY,
      id,
      'events',
      i18n.language,
      data?.run?.id,
      data?.status,
      // Each step's view has fields of its own, and the events are the same for all of them.
      data?.stepTaskId
        ? data.run?.revision
        : data?.fields.map((field) => field.name),
    ],
    gcTime: 0,
    refetchOnWindowFocus: Boolean(document.data?.myCopies?.length),
    refetchOnReconnect: 'always',
    enabled: data !== undefined && data.status !== 'draft',
    refetchInterval: (query) => eventPollInterval(query, history?.pending),
    queryFn: async () => {
      const all: ApprovalEventView[] = [];
      let token: string | undefined;
      for (let page = 0; page < MAX_EVENT_PAGES; page++) {
        const result = await api.events(id, token, i18n.language);
        all.push(...result.data);
        token = result.meta.nextPageToken;
        if (!token) break;
      }
      return all;
    },
  });
  const gone = (error: unknown) => [403, 404].includes(errorStatus(error) ?? 0);
  const reload = async () => {
    void events.refetch();
    const result = await document.refetch();
    if (!result.isError) {
      if (result.data) replace(result.data);
    } else if (gone(result.error)) setHolding(false);
    else toaster.show({ type: 'error', title: errorMessage(t, result.error) });
  };
  // A failed reading in the background leaves the page as it is; the next one catches up.
  if (document.isError && (!data || (gone(document.error) && !holding))) {
    const status = errorStatus(document.error);
    const title =
      status === 403
        ? t('center.detail.forbidden')
        : status === 404
          ? t('center.detail.notFound')
          : errorMessage(t, document.error);
    return (
      <div className='mx-auto w-full max-w-6xl p-5 md:p-6'>
        <Empty className='border'>
          <EmptyHeader>
            <EmptyTitle>{title}</EmptyTitle>
          </EmptyHeader>
          <EmptyContent className='flex-row justify-center'>
            <Back to={back} onBack={onBack} />
            {status !== 403 && status !== 404 ? (
              <Button onClick={() => void document.refetch()}>
                {t('center.list.retry')}
              </Button>
            ) : null}
          </EmptyContent>
        </Empty>
      </div>
    );
  }
  if (!data) return <DetailSkeleton />;
  // The dialog it opens with reads the events; later versions leave the page standing.
  if (
    source?.op &&
    events.isPending &&
    data.status !== 'draft' &&
    current?.edition === 1
  )
    return <DetailSkeleton />;
  if (
    data.status === 'draft' &&
    data.approvalKey &&
    (data.actions.edit || data.actions.submit)
  )
    return (
      <StartForm
        key={`${data.id}|${current?.edition}`}
        approvalKey={data.approvalKey}
        draft={data}
        inList={onBack !== undefined}
        {...(onRemoved ? { onRemoved } : {})}
        onSaved={show}
        onHold={setHolding}
        onRefresh={updated ? () => void reload() : undefined}
      />
    );
  return (
    <DocumentView
      key={data.run?.id}
      document={data}
      events={events.data ?? []}
      back={back}
      onHandled={onHandled}
      source={source}
      copy={copy}
      marking={marking}
      onMark={(item) => void mark(item)}
      onSettled={settle}
      onSwitch={async (taskId) => show(await load(taskId, taskId))}
      updated={updated}
      onHold={setHolding}
      onReload={() => void reload()}
    />
  );
}

function DetailSkeleton(): ReactElement {
  return (
    <div className='flex w-full flex-col gap-4 p-5 md:p-6'>
      <Skeleton className='h-16' />
      <Skeleton className='h-40' />
      <Skeleton className='h-60' />
    </div>
  );
}

/** The way back from a document that cannot be shown; beside a list, only where the list does not show. */
function Back({
  to,
  onBack,
}: {
  to: string;
  onBack: (() => void) | undefined;
}): ReactElement {
  const { t } = useApprovalFlowsTranslation();
  const content = (
    <>
      <ArrowLeft aria-hidden />
      {t('center.detail.backToList')}
    </>
  );
  return onBack ? (
    <Button
      variant='ghost'
      size='sm'
      className='-ml-2 w-fit lg:hidden'
      onClick={onBack}
    >
      {content}
    </Button>
  ) : (
    <ButtonLink variant='ghost' size='sm' className='-ml-2 w-fit' to={to}>
      {content}
    </ButtonLink>
  );
}

/** The step the round got to last: where a returned document came back from. */
const lastReached = (document: ApprovalDocument) =>
  groupNodes(
    document.run?.nodes.filter((node) => node.status !== 'todo') ?? [],
  ).at(-1);

/**
 * Who sent the document back, and why (the main card of a returned document). Somebody at an earlier step may have
 * returned it to another step of the same round, so only the last step's tasks count, those inside a container
 * included; another plugin's step has none.
 */
function returnedBy(document: ApprovalDocument): ApprovalTaskView | undefined {
  const last = lastReached(document);
  return (last ? [last.item, ...last.children] : [])
    .flatMap((node) => node.tasks)
    .filter((task) => task.status === 'returned')
    .sort((a, b) => (a.actedAt ?? '').localeCompare(b.actedAt ?? ''))
    .at(-1);
}

/**
 * Where a button shows: the task card, its "More" menu, the resubmit card, the page header, or only behind the
 * header's "More actions" menu (on both desktop and phone), so a destructive action is never one click away.
 */
type Place = 'task' | 'taskMore' | 'resubmit' | 'header' | 'more';

interface Button {
  readonly id: string;
  readonly label: string;
  readonly place: Place;
  readonly variant: 'default' | 'outline' | 'destructive';
  readonly disabledReason?: string;
}

/** Header facts kept together from `sm` up, with a divider before them; on a phone they flow one by one. */
const META_GROUP =
  'contents sm:relative sm:flex sm:min-w-0 sm:flex-wrap sm:items-center sm:gap-x-2.5 sm:gap-y-1.5 sm:before:absolute sm:before:top-1 sm:before:-left-2.5 sm:before:h-3 sm:before:w-px sm:before:bg-border';

/** Terminating asks for the reason, which the applicant reads (ui.md 4.4). */
const TERMINATE: Operation = {
  kind: 'terminate',
  rule: 'required',
  reason: true,
  destructive: true,
};

/**
 * The buttons the server allows (ui.md 4.4): the selected task's `allowed`, then the document's `actions`, each in
 * the place of whoever uses it. Withdraw stays visible but disabled with the reason; every other button
 * shows only when allowed. Commenting has its own box under the activity.
 */
function actionButtons(
  document: ApprovalDocument,
  task: ApprovalTaskView | undefined,
  t: Translate,
): Button[] {
  const buttons: Button[] = [];
  const add = (
    id: string,
    place: Place,
    variant: Button['variant'],
    disabledReason?: string,
  ) =>
    buttons.push({
      id,
      label: t('center.op.' + id + '.title'),
      place,
      variant,
      ...(disabledReason ? { disabledReason } : {}),
    });
  const allowed = new Set(task?.allowed ?? []);
  if (allowed.has('approve')) add('approve', 'task', 'default');
  if (allowed.has('complete')) add('complete', 'task', 'default');
  if (allowed.has('reject')) add('reject', 'task', 'outline');
  if (allowed.has('return')) add('return', 'task', 'outline');
  const actions = document.actions;
  if (actions.resubmit) add('resubmit', 'resubmit', 'default');
  if (actions.cancel)
    add('cancel', actions.resubmit ? 'resubmit' : 'header', 'outline');
  if (actions.withdraw.allowed || actions.withdraw.reason)
    add(
      'withdraw',
      'header',
      'outline',
      actions.withdraw.allowed
        ? undefined
        : t(`center.withdraw.${actions.withdraw.reason}`, {
            defaultValue: actions.withdraw.reason ?? '',
          }),
    );
  if (actions.terminate) add('terminate', 'more', 'destructive');
  return buttons;
}

type OpenedDecision = {
  readonly revision: number;
  readonly values?: FormValues;
};

function DocumentView({
  document,
  events,
  back,
  onHandled,
  source,
  copy,
  marking,
  onMark,
  onSettled,
  onSwitch,
  updated,
  onHold,
  onReload,
}: {
  document: LoadedDocument;
  events: readonly ApprovalEventView[];
  back: string;
  onHandled: (() => void) | undefined;
  source: Partial<DocumentLinkState> | null;
  /** The viewer's copy the page is about, if any. */
  copy: ApprovalCopy | undefined;
  marking: boolean;
  /** Marks the copy read, or unread again. */
  onMark: (copy: ApprovalCopy) => void;
  /** Shows the document an action answered with. */
  onSettled: (next: ApprovalDocument) => Promise<void>;
  /** Loads and shows the document as another step's task sees it. */
  onSwitch: (taskId: string) => Promise<void>;
  /** The document changed while the page held what the viewer typed. */
  updated: boolean;
  /** The page holds input or an open action that a newer version must not replace. */
  onHold: (holds: boolean) => void;
  onReload: () => void;
}): ReactElement {
  const approvalClientSlots = useApprovalSlots();
  const { t, i18n } = useApprovalFlowsTranslation();
  const { t: tGlobal } = useTranslation();
  const language = i18n.language;
  const api = useApprovalApi();
  const toaster = useToaster();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const mobile = useIsMobile();
  const direct = useRequestId();
  const resubmission = useSubmission();
  const resubmitPacket = useRef<{
    runId: string;
    revision: number;
    values: FormValues;
  } | null>(null);
  const pending = pendingTasks(document);
  // The row it was opened from names the seat, when the viewer holds several.
  const [selectedId, setSelectedId] = useState(
    pending.find((item) => item.id === source?.taskId)?.id ?? pending[0]?.id,
  );
  const { stepTaskId } = document;
  // The fields and the page of a step belong to its task, so the loaded view decides which one shows.
  const task =
    pending.find((item) => item.id === (stepTaskId ?? selectedId)) ??
    pending[0];
  const resubmitting = document.actions.resubmit;
  const extra = combineContributions(
    approvalClientSlots.documentOperations.map((contribute) =>
      contribute(document, task, events),
    ),
  );
  const extension = (id: string) =>
    extra?.buttons.find((button) => button.id === id);
  // What a «More» item does, in the namespace of the extension that added it.
  const moreHint = (id: string): string => {
    const opened = extension(id)?.dialog?.();
    const options = { defaultValue: '', context: opened?.hintContext };
    return opened?.namespace
      ? tGlobal(`center.detail.moreHint.${id}`, {
          ...options,
          ns: opened.namespace,
        })
      : t(`center.detail.moreHint.${id}`, options);
  };
  const editing =
    resubmitting ||
    Boolean(
      task?.allowed?.includes('approve') || task?.allowed?.includes('complete'),
    );
  const formKey = task?.id ?? 'document';
  // A countersigner can also hold an added task on the same node (D8), or tasks at steps that run side by side.
  const {
    initial,
    values,
    opinion,
    errors,
    dirty,
    change,
    setOpinion,
    setErrors,
  } = useTaskForms(document, formKey, stepTaskId !== undefined);
  const [operation, setOperation] = useState<
    (Operation & { decision?: OpenedDecision }) | null
  >(() =>
    source?.op ? (extension(source.op)?.dialog?.(source.taskId) ?? null) : null,
  );
  // The version an action was refused on; a newer one on the page needs no reload.
  const [refused, setRefused] = useState<LoadedDocument>();
  const changed = refused === document;
  const [failure, setFailure] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const editable = editing && document.fields.some(isEditable);
  const guard = useLeaveGuard(
    dirty,
    useStaysOnDocument(document.id, source?.taskId),
  );
  const pageRef = useRef<HTMLDivElement | null>(null);

  const queryKey = [...DOCUMENT_QUERY_KEY, document.id];
  const settle = async (next: ApprovalDocument) => {
    await onSettled(next);
    await Promise.all([
      queryClient.invalidateQueries({
        queryKey,
        predicate: (query) =>
          query.queryKey.length !== queryKey.length + 1 ||
          query.queryKey.at(-1) !== language,
      }),
      queryClient.invalidateQueries({ queryKey: COUNTS_QUERY_KEY }),
      queryClient.invalidateQueries({ queryKey: TASKS_QUERY_KEY }),
      queryClient.invalidateQueries({ queryKey: MINE_QUERY_KEY }),
    ]);
  };

  const showErrors = (error: unknown) => {
    const reason = errorReason(error);
    if (reason === 'DOCUMENT_CHANGED') setRefused(document);
    const violations = fieldViolations(error);
    if (violations.length) {
      const next: Record<string, string> = {};
      for (const violation of violations)
        next[violation.field] =
          violation.description || t('center.form.invalid');
      setErrors(next);
    }
  };

  const checkRequired = (): boolean => {
    const missing = requiredErrors(
      document.fields,
      values,
      t('center.form.required'),
    );
    setErrors(missing);
    const first = document.fields.find((field) => missing[field.name]);
    if (first)
      pageRef.current
        ?.querySelector<HTMLElement>(`[data-field="${CSS.escape(first.name)}"]`)
        ?.scrollIntoView?.({ block: 'center', behavior: 'smooth' });
    return !first;
  };

  const written = () =>
    editable ? writableValues(document.fields, values) : undefined;

  const decision = (): OpenedDecision | undefined => {
    if (!document.run) return undefined;
    const patch = Object.fromEntries(
      Object.entries(written() ?? {}).filter(
        ([field, value]) =>
          JSON.stringify(value) !== JSON.stringify(initial[field]),
      ),
    );
    return {
      revision: document.run.revision,
      ...(Object.keys(patch).length ? { values: patch } : {}),
    };
  };

  const opTitle = (kind: OperationKind): string => t(`center.op.${kind}.title`);
  /** An administrator's operation on someone else's task: the page stays and shows the new state. */
  const afterAdmin = async (action: string, result: ActionResult) => {
    await settle(result.document);
    toaster.show({
      type: 'success',
      title: t('center.done', { action }),
    });
  };

  const afterTask = async (action: string, result: ActionResult) => {
    setOpinion('');
    await settle(result.document);
    const next = result.next;
    const done = t('center.done', { action });
    // Several seats on this document (my own and ones I hold for others): stay and continue with the next one.
    const remaining = result.document.myTasks.filter(
      (item) => item.status === 'pending' && item.kind !== 'cc',
    );
    if (remaining.length) {
      setSelectedId(remaining[0].id);
      toaster.show({
        type: 'success',
        title: done,
        description: t('center.event.moreSeats', {
          count: remaining.length,
        }),
      });
      return;
    }
    // Only now: the input of the seats that remain still asks before leaving.
    guard.release();
    if (onHandled) {
      toaster.show({ type: 'success', title: done });
      onHandled();
    } else if (next && next.documentId !== document.id) {
      const to = documentPagePath(next.documentId);
      toaster.show({
        type: 'success',
        title: done,
        action: {
          label: t('center.detail.nextItem'),
          onClick: () =>
            void navigate(to, {
              state: source?.from
                ? {
                    from: source.from,
                    ...(source.box ? { box: source.box } : {}),
                    ...(source.routeId ? { routeId: source.routeId } : {}),
                    ...(source.boxLabel ? { boxLabel: source.boxLabel } : {}),
                  }
                : undefined,
            }),
        },
      });
    } else {
      toaster.show({ type: 'success', title: done });
      void navigate(back, { replace: true });
    }
  };

  /** Runs a confirmed operation; a thrown error stays in the dialog that asked for it. */
  const perform = async (
    kind: OperationKind,
    input: OperationInput,
    target?: ApprovalTaskView,
    openedDecision?: OpenedDecision,
  ) => {
    const comment = input.comment;
    const body = {
      requestId: input.requestId,
      ...(comment ? { comment } : {}),
    };
    try {
      const custom = extension(kind);
      if (custom) {
        const command = custom.submit(input, openedDecision);
        if ('taskId' in command) {
          const result = await api.taskAction(
            command.taskId,
            command.action,
            command.body,
          );
          await (command.stay ? afterAdmin : afterTask)(custom.label, result);
        } else {
          const next = await api.documentAction(
            document.id,
            command.action,
            command.body,
          );
          await settle(next);
          toaster.show({
            type: 'success',
            title:
              command.message?.(next) ??
              t('center.done', { action: custom.label }),
          });
        }
        return;
      }
      switch (kind) {
        case 'approve':
        case 'reject':
        case 'complete': {
          await afterTask(
            opTitle(kind),
            await api.taskAction(target!.id, kind, {
              ...body,
              ...openedDecision,
            }),
          );
          return;
        }
        case 'return':
          await afterTask(
            opTitle(kind),
            await api.taskAction(target!.id, 'return', {
              ...body,
              target: input.target,
              ...openedDecision,
            }),
          );
          return;
        case 'terminate': {
          await settle(
            await api.documentAction(document.id, 'terminate', {
              requestId: input.requestId,
              reason: comment ?? '',
              ...(input.skipHooks ? { skipHooks: true } : {}),
            }),
          );
          toaster.show({
            type: 'success',
            title: t('center.done', { action: opTitle(kind) }),
          });
          return;
        }
        case 'withdraw':
        case 'cancel':
        case 'comment': {
          const payload =
            kind === 'comment'
              ? {
                  ...body,
                  ...(extra?.commentTaskId
                    ? { taskId: extra.commentTaskId }
                    : {}),
                }
              : { requestId: input.requestId };
          const next = await api.documentAction(document.id, kind, payload);
          await settle(next);
          toaster.show({
            type: 'success',
            title: t('center.done', { action: t(`center.op.${kind}.title`) }),
          });
          return;
        }
        default:
          return;
      }
    } catch (error) {
      showErrors(error);
      throw error;
    }
  };

  /** An operation without a dialog: the page's own request id, kept across a network retry. */
  const immediately = async (
    id: string,
    work: (requestId: string) => Promise<void>,
  ) => {
    setBusy(id);
    setFailure(null);
    try {
      await work(direct.take());
      direct.settle();
    } catch (error) {
      if (!isNetworkError(error)) direct.settle();
      showErrors(error);
      setFailure(errorMessage(t, error));
    } finally {
      setBusy(null);
    }
  };

  const open = (kind: OperationKind, target?: ApprovalTaskView) => {
    setFailure(null);
    if (
      (kind === 'approve' ||
        kind === 'complete' ||
        extension(kind)?.needsFields) &&
      editable &&
      !checkRequired()
    )
      return;
    const typed = target ? opinion.trim() : '';
    const openedDecision = target ? decision() : undefined;
    const next = {
      kind,
      ...(openedDecision ? { decision: openedDecision } : {}),
      ...(target ? { task: target } : {}),
      context: {
        node: target?.nodeName ?? '',
      },
      exclude: target?.assignee ? [target.assignee.id] : [],
      ...(typed ? { comment: typed } : {}),
    };
    // Every operation asks for confirmation first, the typed opinion included (ui.md 3.4).
    const dialog = extension(kind)?.dialog?.();
    setOperation({
      ...next,
      ...dialog,
      context: { ...next.context, ...dialog?.context },
    });
  };

  const sendNote = () => {
    const text = note.trim();
    if (!text) return;
    void immediately('comment', async (requestId) => {
      await perform('comment', { requestId, comment: text });
      setNote('');
    });
  };

  const resubmit = async () => {
    if (busy || !document.run || (!resubmitPacket.current && !checkRequired()))
      return;
    const packet = resubmitPacket.current ?? {
      runId: document.run.id,
      revision: document.run.revision,
      values: writableValues(document.fields, values),
    };
    setBusy('resubmit');
    setFailure(null);
    try {
      const next = await resubmission.run(
        packet,
        async (requestId, signal, sent) => {
          resubmitPacket.current = sent;
          try {
            const result = await api.documentAction(
              document.id,
              'resubmit',
              { requestId, ...sent },
              signal,
            );
            if (result?.id !== document.id || !result.run || !result.status)
              throw new Error('Incomplete resubmission response.');
            return result;
          } catch (error) {
            throwSubmissionError(error);
          }
        },
      );
      if (!next) return;
      resubmitPacket.current = null;
      guard.release();
      void settle(next).catch(() => setFailure(t('center.list.failed')));
      toaster.show({
        type: next.reviewRequired ? 'warning' : 'success',
        title: next.reviewRequired
          ? t('center.form.reviewCurrent')
          : t(`center.status.${documentStatusKey(next)}`),
      });
    } catch (error) {
      if (!isNetworkError(error)) {
        resubmitPacket.current = null;
        resubmission.acknowledgeOutcome('not-committed');
        showErrors(error);
        setFailure(
          errorReason(error) === 'REQUEST_ID_REUSED'
            ? t('center.form.reviewCurrent')
            : errorMessage(t, error),
        );
      }
    } finally {
      setBusy(null);
    }
  };
  const [selectedAction, setSelectedAction] = useState<string>();
  useHoldDocument(
    dirty ||
      note.trim() !== '' ||
      operation !== null ||
      selectedAction !== undefined ||
      busy !== null ||
      resubmission.pending,
    onHold,
  );
  const extensions = (document.actions.extensions ?? []).flatMap((action) => {
    if (action.taskId && task?.id !== action.taskId) return [];
    const button = actionRegistry.get(action.key);
    return button ? [{ action, button }] : [];
  });
  const selected = extensions.find(
    ({ action }) => action.key === selectedAction,
  );
  const buttons = actionButtons(document, task, t).map((button) =>
    button.id === 'resubmit' && resubmission.pending
      ? { ...button, label: t('center.form.retrySubmit') }
      : button,
  );
  buttons.push(...(extra?.buttons ?? []));
  for (const { button } of extensions)
    buttons.push({
      id: button.key,
      label: actionLabel(button, language),
      place: !task ? 'header' : button.position,
      variant: 'outline',
    });
  const placed = (place: Place) =>
    buttons.filter((button) => button.place === place);

  /** What a button does; the list above only says which buttons there are. */
  const run = (id: string) => {
    if (extensions.some(({ action }) => action.key === id)) {
      setSelectedAction(id);
      return;
    }
    const custom = extension(id);
    if (custom) {
      if (custom.immediate)
        void immediately(id, (requestId) => perform(id, { requestId }));
      else open(id, custom.place === 'header' ? undefined : task);
      return;
    }
    switch (id) {
      case 'resubmit':
        void resubmit();
        return;
      case 'cancel':
      case 'withdraw':
        open(id);
        return;
      case 'terminate':
        setFailure(null);
        setOperation(TERMINATE);
        return;
      default:
        open(id, task);
    }
  };

  // A seat's explanation follows the latest events, not the ones loaded when the dialog opened.
  const loadAllEvents = async (): Promise<ApprovalEventView[]> => {
    const all: ApprovalEventView[] = [];
    const seen = new Set<string>();
    let token: string | undefined;
    do {
      const page = await api.events(document.id, token, language);
      all.push(...page.data);
      token = page.meta.nextPageToken;
      if (token && seen.has(token)) throw new Error('Repeated event cursor');
      if (token) seen.add(token);
    } while (token);
    return all;
  };
  const liveContexts = operation
    ? extension(operation.kind)?.dialog?.(operation.task?.id).contexts
    : undefined;
  const returned =
    document.status === 'returned' ? returnedBy(document) : undefined;

  const nodes = document.run?.nodes ?? [];
  const currentNode = nodes.find((node) => node.status === 'active');
  const unassigned = nodes.some((node) =>
    node.tasks.some((item) => item.status === 'unassigned'),
  );
  // The viewer's own task, or for everyone else the one that has been open longest at the current step.
  const waitingSince = task
    ? (task.workStartedAt ?? task.createdAt)
    : nodes
        .filter((node) => node.status === 'active')
        .flatMap((node) => node.tasks)
        .filter((item) => ['pending', 'unassigned'].includes(item.status))
        .map((item) => item.workStartedAt ?? item.createdAt)
        .sort()[0];
  const activeIndex = currentNode ? nodes.indexOf(currentNode) : -1;
  const nextNode =
    activeIndex >= 0
      ? nodes.slice(activeIndex + 1).find((node) => node.status === 'todo')
      : undefined;
  // Approving inside a container moves nothing on by itself; the container decides when it ends.
  const inContainer = nodes.some(
    (node) =>
      node.containerId && node.tasks.some((item) => item.id === task?.id),
  );

  const chooseTask = async (id: string) => {
    if (busy) return;
    setFailure(null);
    direct.settle();
    if (stepTaskId) {
      setBusy('switch');
      try {
        await onSwitch(id);
      } catch (error) {
        // The page stays on the task whose fields it has.
        setFailure(errorMessage(t, error));
        return;
      } finally {
        setBusy(null);
      }
    }
    setErrors({});
    setSelectedId(id);
  };
  /** Tasks of one step differ by the seat, tasks of several steps by the step first. */
  const taskTitle = (item: ApprovalTaskView) => {
    const seat =
      firstAnswer(approvalClientSlots.taskLabels, item) ??
      t('center.detail.myTask');
    if (!stepTaskId) return seat;
    return pending.filter((other) => other.nodeKey === item.nodeKey).length > 1
      ? item.nodeName + t('center.flow.separator') + seat
      : item.nodeName;
  };

  // Without an approval page of its own, the fields this step fills in move into the task card (ui.md 4.4).
  const split = !document.ui && Boolean(task) && editable;
  const ownFields = split ? document.fields.filter(isEditable) : [];
  const otherFields = split
    ? document.fields.filter((field) => !isEditable(field))
    : document.fields;
  const formState: ApprovalFormState = {
    fields: document.fields,
    attachmentTarget: {
      documentId: document.id,
      approvalKey: document.approvalKey,
      ...(stepTaskId ? { taskId: stepTaskId } : {}),
    },
    changedFields: resubmitting
      ? returnedChanges(events, document.run?.id)
      : undefined,
    values,
    errors,
    readOnly:
      !editable ||
      (resubmitting && (resubmission.pending || busy === 'resubmit')),
    onChange: change,
    task: {
      nodeKey: resubmitting
        ? 'start'
        : (task?.nodeKey ?? document.run?.currentNodeKey ?? ''),
      mode: resubmitting ? 'resubmit' : task ? 'task' : 'view',
      task: task ?? null,
      document: {
        status: document.status,
        title: document.title,
        initiator: document.initiator,
        version: document.version,
      },
    },
  };
  const defaultForm = (
    fields: readonly ApprovalFieldView[],
    readOnly: boolean,
  ) => (
    <DefaultForm
      key={formKey}
      fields={fields}
      attachmentTarget={formState.attachmentTarget}
      changedFields={formState.changedFields}
      values={formState.values}
      errors={formState.errors}
      readOnly={readOnly}
      onChange={formState.onChange}
    />
  );

  const taskButtons = placed('task');
  const moreButtons = placed('taskMore');
  const resubmitButtons = placed('resubmit');
  const headerButtons = placed('header');
  const tuckedButtons = placed('more');
  const mobileButtons = buttons.filter((button) => button.place !== 'more');
  const hasMobileBar = mobile && mobileButtons.length > 0;

  let taskCard: ReactElement | null = null;
  if (task) {
    const title = extra?.title ?? t('center.detail.handle');
    const hint =
      extra?.hint ??
      (split
        ? t('center.detail.handleHintFields')
        : t('center.detail.handleHint', { node: task.nodeName }));
    taskCard = (
      <Card
        className='min-w-0 pt-0 ring-2 ring-primary/30'
        data-slot='approval-task-card'
      >
        <CardHeader className='border-b bg-primary/5 pt-3'>
          {pending.length > 1 ? (
            <Tabs
              value={task.id}
              className='min-w-0 overflow-x-auto'
              onValueChange={(value) => void chooseTask(String(value))}
            >
              <TabsList>
                {pending.map((item) => (
                  <TabsTrigger
                    key={item.id}
                    value={item.id}
                    disabled={busy !== null}
                  >
                    {taskTitle(item)}
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>
          ) : null}
          <div className='flex flex-wrap items-center gap-x-3 gap-y-1'>
            <CardTitle>{title}</CardTitle>
            <Badge
              variant='outline'
              className='border-transparent bg-(--status-warning-background) text-(--status-warning)'
            >
              {task.nodeName}
            </Badge>
            {extra?.badge}
            <CardDescription className='basis-full'>{hint}</CardDescription>
          </div>
        </CardHeader>
        <CardContent className='flex flex-col gap-4 py-2'>
          {extra?.notice}
          {split ? defaultForm(ownFields, false) : null}
          <Field>
            <FieldLabel htmlFor='approval-opinion'>
              {t('center.detail.opinionLabel')}
            </FieldLabel>
            <Textarea
              id='approval-opinion'
              value={opinion}
              placeholder={t('center.detail.opinionPlaceholder')}
              onChange={(event) => setOpinion(event.target.value)}
            />
          </Field>
        </CardContent>
        {!mobile && (taskButtons.length || moreButtons.length) ? (
          <CardFooter className='flex flex-wrap gap-2'>
            {nextNode && !inContainer && task.allowed?.includes('approve') ? (
              <span className='min-w-0 text-xs text-muted-foreground'>
                {t('center.detail.nextStep', { node: nextNode.name })}
              </span>
            ) : null}
            {moreButtons.length ? (
              <DropdownMenu>
                <DropdownMenuTrigger
                  render={<Button variant='ghost' disabled={busy !== null} />}
                >
                  {t('center.detail.more')}
                  <ChevronDown aria-hidden />
                </DropdownMenuTrigger>
                <DropdownMenuContent align='start' className='w-64'>
                  {moreButtons.map((button) => (
                    <DropdownMenuItem
                      key={button.id}
                      className='flex-col items-start gap-0.5'
                      onClick={() => run(button.id)}
                    >
                      <span>{button.label}</span>
                      <span className='text-xs text-muted-foreground'>
                        {moreHint(button.id)}
                      </span>
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            ) : null}
            <div className='ml-auto flex flex-wrap items-center gap-2'>
              <ActionButtons
                buttons={[...taskButtons].reverse()}
                busy={busy}
                onRun={run}
              />
            </div>
          </CardFooter>
        ) : null}
      </Card>
    );
  } else if (resubmitButtons.length) {
    taskCard = (
      <Card
        className='min-w-0 gap-0 pt-0 ring-2 ring-primary/30'
        data-slot='approval-task-card'
      >
        <CardHeader className='bg-primary/5 py-3'>
          <CardTitle>{t('center.detail.resubmit')}</CardTitle>
          <CardDescription>
            {t(
              document.revisionCause === 'withdraw'
                ? 'center.detail.resubmitHintWithdrawn'
                : 'center.detail.resubmitHint',
            )}
          </CardDescription>
        </CardHeader>
        {!mobile ? (
          <CardFooter className='flex gap-2'>
            <ActionButtons
              buttons={resubmitButtons.filter(
                (button) => button.variant !== 'default',
              )}
              busy={busy}
              onRun={run}
            />
            <div className='ml-auto'>
              <ActionButtons
                buttons={resubmitButtons.filter(
                  (button) => button.variant === 'default',
                )}
                busy={busy}
                onRun={run}
              />
            </div>
          </CardFooter>
        ) : null}
      </Card>
    );
  }

  const contentDescription =
    !task && !resubmitting && document.actions.manage
      ? t('center.detail.adminView')
      : null;

  const copies = document.myCopies ?? [];
  const documentHref = useHref(documentPagePath(document.id));
  const Print = approvalClientSlots.documentPrint ?? PrintDocument;
  const slotProps = {
    document,
    loadAllEvents,
    busy,
    setBusy,
    toast: (title: string) => toaster.show({ type: 'error', title }),
  };
  const extensionActions =
    document.run && approvalClientSlots.documentHeaderActions.length
      ? approvalClientSlots.documentHeaderActions.map((Action) => (
          <Action {...slotProps} key={Action.displayName || Action.name} />
        ))
      : null;

  return (
    <article ref={pageRef} className='@container/detail w-full'>
      {/* The title and the facts below it are one block, so actions that wrap go under both, never between them. On a
          phone the document's tools stay beside the title and the facts take the full width. */}
      <header className='grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-4 gap-y-2 border-b bg-background px-4 py-4 md:flex md:flex-wrap md:px-6'>
        <div
          data-slot='approval-document-heading'
          className='contents md:flex md:min-w-[min(20rem,100%)] md:flex-1 md:flex-col md:gap-2'
        >
          <div className='col-start-1 row-start-1 flex min-w-0 flex-wrap items-center gap-2'>
            <h1 className='min-w-0 text-lg leading-snug font-semibold break-words sm:text-xl'>
              {document.title}
            </h1>
            <StatusBadge status={documentStatusKey(document)} />
          </div>
          {/* Each divider belongs to the group after it, so one that starts a wrapped line is clipped with it. */}
          <div className='col-span-2 flex flex-wrap items-center gap-x-2.5 gap-y-1.5 overflow-x-clip text-xs text-muted-foreground sm:gap-x-5'>
            <span className='inline-flex max-w-full min-w-0 items-center gap-1.5'>
              <span
                className='inline-flex h-5 min-w-0 items-center rounded border border-border px-1.5 text-xs font-normal text-foreground'
                title={document.name}
              >
                <span className='truncate'>{document.name}</span>
              </span>
              <span className='shrink-0 font-mono'>
                {documentReference(document)}
              </span>
            </span>
            {document.initiator || document.run ? (
              <div className={META_GROUP}>
                {document.initiator ? (
                  <span className='inline-flex items-center gap-1.5 text-foreground'>
                    <Avatar person={document.initiator} />
                    <People people={[document.initiator]} />
                  </span>
                ) : null}
                {document.run ? (
                  <span>
                    {t('center.detail.submittedAt', {
                      time: formatTime(document.run.startedAt, i18n.language)
                        .text,
                    })}
                  </span>
                ) : null}
              </div>
            ) : null}
            {currentNode || waitingSince ? (
              <div className={META_GROUP}>
                {currentNode ? (
                  <span>
                    {t('center.list.field', {
                      label: t('center.info.current'),
                      value: currentNode.name,
                    })}
                    {unassigned ? (
                      <span className='text-(--status-warning)'>
                        {t('center.flow.separator') +
                          t('center.status.unassigned')}
                      </span>
                    ) : null}
                  </span>
                ) : null}
                {waitingSince ? (
                  <span className='text-(--status-warning)'>
                    {t('center.wait.label', {
                      duration: formatWaited(t, waitingSince),
                    })}
                  </span>
                ) : null}
              </div>
            ) : null}
          </div>
        </div>
        <div className='col-start-2 row-start-1 flex items-center justify-end gap-1.5 md:ml-auto md:max-w-full md:flex-wrap md:gap-2'>
          {!mobile ? (
            <ActionButtons
              buttons={headerButtons}
              busy={busy}
              size='sm'
              onRun={run}
            />
          ) : null}
          {document.run ? <Print {...slotProps} /> : null}
          {!mobile ? extensionActions : null}
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button
                  variant='ghost'
                  size='icon-sm'
                  aria-label={t('center.detail.moreActions')}
                />
              }
            >
              <MoreHorizontal aria-hidden />
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align='end'
              className='w-auto max-w-[calc(100vw-2rem)] min-w-44 whitespace-nowrap'
            >
              <DropdownMenuItem
                onClick={() => {
                  // The document's own address works for everyone who may see it, whichever list it is open in.
                  void copyText(
                    new URL(documentHref, window.location.href).href,
                  ).then((ok) => {
                    if (ok)
                      toaster.show({
                        type: 'success',
                        title: t('center.detail.linkCopied'),
                      });
                  });
                }}
              >
                <Link2 aria-hidden />
                <span>{t('center.detail.copyLink')}</span>
              </DropdownMenuItem>
              {document.run
                ? approvalClientSlots.documentDetailActions.map((Action) => (
                    <Action
                      {...slotProps}
                      key={Action.displayName || Action.name}
                    />
                  ))
                : null}
              {copy ? (
                <DropdownMenuItem
                  disabled={marking}
                  onClick={() => onMark(copy)}
                >
                  <CopyMarkLabel copy={copy} />
                </DropdownMenuItem>
              ) : null}
              {tuckedButtons.length ? (
                <>
                  <DropdownMenuSeparator />
                  {tuckedButtons.map((button) => (
                    <DropdownMenuItem
                      key={button.id}
                      disabled={busy !== null}
                      variant={
                        button.variant === 'destructive'
                          ? 'destructive'
                          : 'default'
                      }
                      onClick={() => run(button.id)}
                    >
                      <span className='truncate'>{button.label}</span>
                    </DropdownMenuItem>
                  ))}
                </>
              ) : null}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        {mobile && extensionActions ? (
          <div className='col-span-2 flex flex-wrap items-center gap-1.5'>
            {extensionActions}
          </div>
        ) : null}
      </header>
      <div
        className={cn(
          'flex flex-col gap-4 p-4 md:p-6',
          hasMobileBar && 'pb-28',
        )}
      >
        {approvalClientSlots.documentBanners.map(
          ({ component: Banner, key }) => (
            <Banner key={key} document={document} />
          ),
        )}
        {!mobile ? <DisabledReasons buttons={headerButtons} align /> : null}
        {changed ? (
          <Alert variant='destructive'>
            <AlertDescription>
              {t('center.errors.DOCUMENT_CHANGED')}
            </AlertDescription>
            <AlertAction>
              <Button
                size='sm'
                variant='outline'
                onClick={() => {
                  setRefused(undefined);
                  onReload();
                }}
              >
                {t('center.detail.refresh')}
              </Button>
            </AlertAction>
          </Alert>
        ) : null}
        {updated && !changed && busy === null ? (
          <DocumentUpdated onRefresh={onReload} />
        ) : null}
        {resubmission.pending && busy !== 'resubmit' && resubmitting ? (
          <Alert>
            <AlertDescription>
              {t('center.form.uncertain')}
              <Button
                className='mt-2 w-fit'
                size='sm'
                variant='outline'
                onClick={onReload}
              >
                {t('center.form.check')}
              </Button>
            </AlertDescription>
          </Alert>
        ) : null}
        {failure && !changed ? (
          <Alert variant='destructive' role='alert'>
            <AlertDescription>{failure}</AlertDescription>
          </Alert>
        ) : null}
        {!task ? extra?.readOnlyNotice : null}
        <Outcome document={document} returned={returned} />
        <div className='grid grid-cols-1 items-start gap-4 lg:@[860px]/detail:grid-cols-[minmax(0,1fr)_20rem] lg:@[1100px]/detail:grid-cols-[minmax(0,1fr)_22.5rem]'>
          <div className='flex min-w-0 flex-col gap-4'>
            {taskCard}
            {copies.length > 1 ? (
              <Card>
                <CardHeader className='border-b'>
                  <CardTitle>{t('center.tabs.cc')}</CardTitle>
                </CardHeader>
                <CardContent className='divide-y'>
                  {copies.map((item) => (
                    <CopyStatus
                      key={item.taskId + item.status}
                      copy={item}
                      documentId={document.id}
                    />
                  ))}
                </CardContent>
              </Card>
            ) : null}
            {!split || otherFields.length ? (
              <Card className='min-w-0'>
                <CardHeader className='border-b'>
                  <CardTitle>{t('center.detail.content')}</CardTitle>
                  {contentDescription ? (
                    <CardDescription>{contentDescription}</CardDescription>
                  ) : null}
                </CardHeader>
                <CardContent className='@container/content overflow-x-auto'>
                  {split ? (
                    defaultForm(otherFields, true)
                  ) : (
                    <ApprovalForm
                      key={formKey}
                      ui={document.ui}
                      uiUnavailable={document.uiUnavailable}
                      state={formState}
                    />
                  )}
                </CardContent>
              </Card>
            ) : null}
          </div>
          <ProcessCard
            document={document}
            events={events}
            currentNode={currentNode?.name ?? null}
            note={note}
            busy={busy === 'comment'}
            onNote={setNote}
            onSend={sendNote}
          />
        </div>
      </div>
      {hasMobileBar ? (
        <MobileBar buttons={mobileButtons} busy={busy} onRun={run} />
      ) : null}
      {selected ? (
        <ExtensionDialog
          key={selected.action.key}
          {...selected}
          document={document}
          onClose={() => setSelectedAction(undefined)}
          onSuccess={settle}
        />
      ) : null}
      <ActionDialog
        operation={operation}
        document={document}
        contexts={liveContexts}
        onClose={() => setOperation(null)}
        onConfirm={async (input) => {
          if (!operation) return;
          await perform(
            operation.kind,
            input,
            operation.task,
            operation.decision,
          );
          setOperation(null);
        }}
      />
      {guard.dialog}
    </article>
  );
}

/** Why the document came back, or how it ended (ui.md 4.4). */
function Outcome({
  document,
  returned,
}: {
  document: ApprovalDocument;
  returned: ApprovalTaskView | undefined;
}): ReactElement | null {
  const { t, i18n } = useApprovalFlowsTranslation();
  const { nodeTypes } = useApprovalSlots();
  if (document.revisionCause === 'withdraw')
    return (
      <Alert data-slot='approval-outcome'>
        <Undo2 aria-hidden />
        <AlertDescription>
          {t('center.detail.withdrawnBy', {
            name: document.initiator?.nickname ?? t('center.flow.applicant'),
          })}
          {t('center.flow.separator') +
            formatTime(document.run?.endedAt, i18n.language).text}
        </AlertDescription>
      </Alert>
    );
  if (document.status === 'returned') {
    // An extension's step sends a document back without anybody's task; what it came to is the reason.
    const node = returned ? undefined : lastReached(document)?.item;
    const plugin = node && nodeTypes.find((item) => item.type === node.type);
    const caption =
      node && (plugin?.returnReason?.(node) ?? plugin?.step?.(node));
    return (
      <Alert variant='destructive' data-slot='approval-outcome'>
        <CornerUpLeft aria-hidden />
        <AlertDescription>
          {t('center.detail.returnedBy', {
            name:
              returned?.assignee?.nickname ??
              (plugin && (node.name || plugin.name)) ??
              t('center.flow.system'),
            comment: returned?.comment ?? caption ?? '',
          })}
          {returned?.actedAt || plugin
            ? t('center.flow.separator') +
              formatTime(
                returned?.actedAt ?? document.run?.endedAt,
                i18n.language,
              ).text
            : ''}
        </AlertDescription>
      </Alert>
    );
  }
  if (['draft', 'running'].includes(document.status)) return null;
  const approved = document.status === 'approved';
  return (
    <Alert
      data-slot='approval-outcome'
      className={cn(
        approved &&
          'border-transparent bg-(--status-success-background) text-(--status-success)',
      )}
    >
      {approved ? <CheckCircle2 aria-hidden /> : <CircleSlash aria-hidden />}
      <AlertDescription className={cn(approved && 'text-(--status-success)')}>
        {t('center.detail.ended', {
          status: t(`center.status.${document.status}`),
          time: formatTime(document.run?.endedAt, i18n.language).text,
        })}
      </AlertDescription>
    </Alert>
  );
}

function ActionButtons({
  buttons,
  busy,
  size = 'default',
  buttonClassName,
  onRun,
}: {
  buttons: readonly Button[];
  busy: string | null;
  size?: 'default' | 'sm' | 'lg';
  buttonClassName?: string;
  onRun: (id: string) => void;
}): ReactElement {
  return (
    <>
      {buttons.map((button) => (
        <Button
          key={button.id}
          variant={button.variant}
          size={size}
          className={buttonClassName}
          disabled={busy !== null || Boolean(button.disabledReason)}
          title={button.disabledReason}
          data-action={button.id}
          onClick={() => onRun(button.id)}
        >
          {busy === button.id ? <Spinner /> : null}
          <span className='truncate'>{button.label}</span>
        </Button>
      ))}
    </>
  );
}

function DisabledReasons({
  buttons,
  align = false,
}: {
  buttons: readonly Button[];
  /** Under the header's buttons: right-aligned. */
  align?: boolean;
}): ReactElement | null {
  const reasons = buttons.filter((button) => button.disabledReason);
  if (!reasons.length) return null;
  return (
    <ul
      className={cn(
        'w-full text-xs text-muted-foreground',
        align && '-mt-2 text-right',
      )}
    >
      {reasons.map((button) => (
        <li key={button.id}>
          {button.label}: {button.disabledReason}
        </li>
      ))}
    </ul>
  );
}

/**
 * Phone (ui.md 4.5): up to two full-width action buttons at the bottom, the main one rightmost; any extra actions
 * fold into a compact "More" menu on the left. Destructive "more"-only actions (terminate) live in the header's
 * "More actions" menu on both desktop and phone.
 */
function MobileBar({
  buttons,
  busy,
  onRun,
}: {
  buttons: readonly Button[];
  busy: string | null;
  onRun: (id: string) => void;
}): ReactElement {
  const { t } = useApprovalFlowsTranslation();
  const ordered = [
    ...buttons.filter((button) => button.variant === 'default'),
    ...buttons.filter(
      (button) => button.variant !== 'default' && !button.disabledReason,
    ),
    ...buttons.filter(
      (button) => button.variant !== 'default' && button.disabledReason,
    ),
  ];
  const shown = ordered.slice(0, 2);
  const rest = ordered.slice(2);
  return (
    <div
      className='fixed inset-x-0 bottom-0 z-20 flex flex-col gap-1.5 border-t bg-background px-3 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-2px_10px_rgba(0,0,0,0.04)] dark:shadow-[0_-2px_10px_rgba(0,0,0,0.25)]'
      data-slot='approval-action-bar'
    >
      <DisabledReasons buttons={buttons} />
      <div className='flex items-center gap-2'>
        {rest.length ? (
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button
                  variant='ghost'
                  size='lg'
                  className='h-10 shrink-0 px-2.5 text-muted-foreground hover:text-foreground'
                />
              }
            >
              <MoreHorizontal aria-hidden />
              {t('center.detail.more')}
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align='start'
              className='w-auto max-w-[calc(100vw-2rem)] min-w-44 whitespace-nowrap'
            >
              {rest.map((button) => (
                <DropdownMenuItem
                  key={button.id}
                  disabled={busy !== null || Boolean(button.disabledReason)}
                  variant={
                    button.variant === 'destructive' ? 'destructive' : 'default'
                  }
                  onClick={() => onRun(button.id)}
                >
                  <span className='truncate'>{button.label}</span>
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        ) : null}
        <ActionButtons
          buttons={[...shown].reverse()}
          busy={busy}
          size='lg'
          buttonClassName='h-10 min-w-0 flex-1'
          onRun={onRun}
        />
      </div>
    </div>
  );
}

const SIDES = ['progress', 'activity', 'info'] as const;

/** The right column: where the document stands step by step, what happened with a comment box, or its facts. */
function ProcessCard({
  document,
  events,
  currentNode,
  note,
  busy,
  onNote,
  onSend,
}: {
  document: ApprovalDocument;
  events: readonly ApprovalEventView[];
  currentNode: string | null;
  note: string;
  busy: boolean;
  onNote: (value: string) => void;
  onSend: () => void;
}): ReactElement {
  const { t } = useApprovalFlowsTranslation();
  const [side, setSide] = useState<(typeof SIDES)[number]>('progress');
  return (
    <Card className='min-w-0'>
      <CardHeader className='border-b'>
        <Tabs
          value={side}
          onValueChange={(value) => setSide(value as (typeof SIDES)[number])}
        >
          {/* As tall as the content card's title, so the two headers line up. */}
          <TabsList className='-my-1'>
            {SIDES.map((item) => (
              <TabsTrigger key={item} value={item} className='px-2.5'>
                {t(`center.detail.sides.${item}`)}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </CardHeader>
      <CardContent>
        {side === 'progress' ? (
          <FlowSteps document={document} />
        ) : side === 'activity' ? (
          <FlowTimeline document={document} events={events} />
        ) : (
          <InfoList document={document} currentNode={currentNode} />
        )}
      </CardContent>
      {side === 'activity' && document.actions.comment ? (
        <CardFooter className='gap-2 bg-transparent'>
          <Input
            aria-label={t('center.detail.commentLabel')}
            placeholder={t('center.detail.commentPlaceholder')}
            value={note}
            onChange={(event) => onNote(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
                event.preventDefault();
                onSend();
              }
            }}
          />
          <Button
            variant='outline'
            disabled={busy || note.trim() === ''}
            onClick={onSend}
          >
            {busy ? <Spinner /> : null}
            {t('center.detail.send')}
          </Button>
        </CardFooter>
      ) : null}
    </Card>
  );
}

function InfoList({
  document,
  currentNode,
}: {
  document: ApprovalDocument;
  currentNode: string | null;
}): ReactElement {
  const { t, i18n } = useApprovalFlowsTranslation();
  const rows: [string, string][] = [
    [t('center.info.number'), document.documentNo ?? document.id],
    [t('center.info.approval'), document.name],
    ...(document.version
      ? ([
          [
            t('center.info.version'),
            t('center.info.versionValue', { no: document.version.no }),
          ],
        ] as [string, string][])
      : []),
    ...(currentNode
      ? ([[t('center.info.current'), currentNode]] as [string, string][])
      : []),
    ...(document.run
      ? ([
          [
            t('center.info.submitted'),
            formatTime(document.run.startedAt, i18n.language).text,
          ],
        ] as [string, string][])
      : []),
    ...(document.run?.endedAt
      ? ([
          [
            t('center.info.ended'),
            formatTime(document.run.endedAt, i18n.language).text,
          ],
        ] as [string, string][])
      : []),
    [t('center.info.record'), document.refKey ?? ''],
    ...(document.writeBackResults ?? []).map(
      ({ path, collection, key }): [string, string] => [
        document.fields.find(({ name }) => name === path.split('.')[1])
          ?.title ?? path,
        collection + ', ' + key,
      ],
    ),
  ];
  return (
    <dl className='grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2 text-sm'>
      {rows.map(([label, value]) => (
        <div key={label} className='contents'>
          <dt className='text-muted-foreground'>{label}</dt>
          <dd className='min-w-0 break-words'>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
