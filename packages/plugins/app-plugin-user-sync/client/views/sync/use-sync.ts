import { useService, useToaster } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import {
  useCallback,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
} from 'react';
import {
  useLocation,
  useNavigate,
  useParams,
  useSearchParams,
} from 'react-router';

import type {
  ReviewUser,
  RunCounts,
  RunReview,
  RunView,
} from '../../../shared/runs.js';
import { withoutEmbeddedTable } from '../../hooks/use-embedded-table-url.js';
import { useUserSyncApi, type ReviewChoices } from '../../lib/api.js';
import { describeError, type UserSyncFailure } from '../../lib/errors.js';
import { runWatcherToken } from '../../lib/run-watcher.js';
import { USER_SYNC_NAMESPACE } from '../../namespace.js';
import { wasInterrupted } from '../runs/run-text.js';
import { choicesToSend, presetChoices, type Choices } from './choices.js';
import {
  decidable,
  departmentsToSend,
  nameProblems,
  presetDepartments,
  reviewLines,
  type DepartmentChoices,
  type DepartmentReview,
} from './department-choices.js';

/** How often progress is asked for: every second at first, then less often. */
const POLL_MS = 1_000;
const SLOW_POLL_MS = 3_000;
const SLOW_AFTER_MS = 10_000;
/** After this long the page says that there is a lot to read. */
const LONG_READ_MS = 30_000;

/** Why the sync cannot go on. Nothing was changed. */
export type InvalidReason =
  | { readonly kind: 'superseded'; readonly actorName: string | null }
  | { readonly kind: 'sourceChanged' }
  | { readonly kind: 'sourceDeleted' };

/** The preview being shown. The numbers and the version always belong together. */
export interface Preview {
  readonly planVersion: string;
  readonly counts: RunCounts;
}

export type ReviewStage = 'departments' | 'users';

const NOTHING: RunReview = { departments: [], levels: [], users: [] };

/** Merges a change into what was chosen. Ignoring this time is what happens without a choice. */
function merged<T extends { readonly action: string }>(
  current: ReadonlyMap<number, T>,
  change: ReadonlyMap<number, T>,
): ReadonlyMap<number, T> {
  return new Map(
    [...current, ...change].filter(
      ([position, { action }]) =>
        (change.get(position)?.action ?? action) !== 'ignoreOnce',
    ),
  );
}

export interface SyncProcess {
  /** Unknown until the sync has started. */
  readonly run: RunView | undefined;
  /** Why it could not start. */
  readonly startFailure: UserSyncFailure | undefined;
  readonly invalid: InvalidReason | undefined;
  /** Progress could not be asked for; it is tried again by itself. */
  readonly disconnected: boolean;
  /** The server stopped reading, for instance because it restarted. */
  readonly readStopped: boolean;
  /** Reading has been going on for long. */
  readonly longRead: boolean;
  /** What is being reviewed; stays while the preview is shown. Without it nothing has to be reviewed. */
  readonly stage: ReviewStage | undefined;
  readonly departments: DepartmentReview;
  readonly departmentChoices: DepartmentChoices;
  readonly chooseDepartments: (change: DepartmentChoices) => void;
  /** Departments whose choice cannot be made. */
  readonly refusedDepartments: readonly number[];
  /** Counts the refusals of departments, so that each brings the first one into sight. */
  readonly attempt: number;
  readonly users: readonly ReviewUser[];
  readonly choices: Choices;
  readonly choose: (change: Choices) => void;
  /** Users whose choice the server refused. */
  readonly refused: readonly number[];
  readonly preview: Preview | undefined;
  /** Another tab made a newer preview, which is shown now. */
  readonly outdated: boolean;
  /** Reads the preview another tab made. */
  readonly reloadPreview: () => void;
  readonly pending: 'preview' | 'confirm' | undefined;
  /** What the last step was refused for. */
  readonly problem: string | undefined;
  readonly next: () => void;
  readonly back: () => void;
  readonly canGoBack: boolean;
  readonly confirm: () => void;
  /** Whether leaving ends the sync, because nothing was confirmed yet. */
  readonly cancellable: boolean;
  /** Whether leaving loses choices. */
  readonly touched: boolean;
  readonly cancel: () => void;
  /** `Always ignore` was chosen and nothing had to be written. */
  readonly savedAlways: boolean;
}

/** Takes one sync from its start to its end. The address names it once it was confirmed, so a reload shows it again. */
export function useSync(): SyncProcess {
  const { t } = useTranslation(USER_SYNC_NAMESPACE);
  const { sourceId = '' } = useParams();
  const [params, setParams] = useSearchParams();
  const confirmedId = params.get('run');
  const api = useUserSyncApi();
  const toaster = useToaster();
  const watcher = useService(runWatcherToken);
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const [runId, setRunId] = useState(confirmedId ?? undefined);
  const [run, setRun] = useState<RunView>();
  const [startFailure, setStartFailure] = useState<UserSyncFailure>();
  const [invalid, setInvalid] = useState<InvalidReason>();
  const [disconnected, setDisconnected] = useState(false);
  const [longRead, setLongRead] = useState(false);
  const [review, setReview] = useState<RunReview>();
  const [stage, setStage] = useState<ReviewStage>();
  const [departmentChoices, setDepartmentChoices] = useState<DepartmentChoices>(
    new Map(),
  );
  const [refusedDepartments, setRefusedDepartments] = useState<
    readonly number[]
  >([]);
  const [attempt, setAttempt] = useState(0);
  const [choices, setChoices] = useState<Choices>(new Map());
  const [touched, setTouched] = useState(false);
  const [refused, setRefused] = useState<readonly number[]>([]);
  const [preview, setPreview] = useState<Preview>();
  const [outdated, setOutdated] = useState(false);
  const [pending, setPending] = useState<'preview' | 'confirm'>();
  const [problem, setProblem] = useState<string>();
  const [savedAlways, setSavedAlways] = useState(false);
  const goneRef = useRef(false);
  /** Set from the request on, as the page can be hidden and shown again before the answer names the sync. */
  const startedRef = useRef(false);

  const describe = (error: unknown): UserSyncFailure & { text: string } => {
    const failure = describeError(error);
    return { ...failure, text: failure.message ?? t(failure.key) };
  };
  const cancelRun = (id: string) => {
    // Whatever stays behind is removed when the next sync starts.
    api.cancelRun(id).catch(() => {});
  };
  /** The page keeps the reason, so nothing of the sync is needed any more. */
  const endBySource = (kind: 'sourceChanged' | 'sourceDeleted') => {
    setInvalid({ kind });
    if (runId) cancelRun(runId);
  };
  /** Whether the failure means that this sync is over. */
  const invalidate = ({ reason, metadata }: UserSyncFailure): boolean => {
    if (reason === 'USER_SYNC_RUN_SOURCE_CHANGED')
      endBySource(
        metadata.sourceDeleted === true ? 'sourceDeleted' : 'sourceChanged',
      );
    else if (
      reason === 'USER_SYNC_RUN_SUPERSEDED' ||
      reason === 'USER_SYNC_RUN_NOT_FOUND'
    )
      setInvalid({
        kind: 'superseded',
        actorName:
          typeof metadata.actorName === 'string' ? metadata.actorName : null,
      });
    else return false;
    return true;
  };

  const start = useEffectEvent(async () => {
    startedRef.current = true;
    try {
      const { runId: id } = await api.startSync(sourceId);
      if (goneRef.current) {
        cancelRun(id);
        // The page may only be hidden: it starts over when it is shown again.
        startedRef.current = false;
      } else setRunId(id);
    } catch (error) {
      setStartFailure(describe(error));
    }
  });
  useEffect(() => {
    goneRef.current = false;
    // Not at once: rendering twice in development would start two syncs, of which the first replaces the second.
    const timer =
      confirmedId || startedRef.current
        ? undefined
        : setTimeout(() => void start(), 0);
    return () => {
      goneRef.current = true;
      clearTimeout(timer);
    };
    // Once for the page: confirming adds the sync to the address and must not start another one. Checking the
    // permissions again hides the page and runs this again with its state kept; another sync would replace its own.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const readStopped = run?.phase === 'reading' && run.overdue;
  const readEnded = readStopped || run?.phase === 'readFailed';
  const polling =
    runId !== undefined &&
    !invalid &&
    !readStopped &&
    (!run ||
      run.status === 'writing' ||
      run.phase === 'reading' ||
      // Until the next step is known. Without anything to review or to write, the server ends the sync itself.
      (run.phase === 'ready' && !review && !preview));
  /** What comes after reading: what has to be reviewed, or the preview when nothing has. */
  const prepare = async (view: RunView, active: () => boolean) => {
    if (!needsReview(view)) {
      const { planVersion, counts } = await api.preview(view.id, {
        departments: [],
        users: [],
      });
      if (active()) setPreview({ planVersion, counts });
      return;
    }
    const found = await api.review(view.id);
    if (!active()) return;
    setReview(found);
    setStage(found.departments.length ? 'departments' : 'users');
    setDepartmentChoices(presetDepartments(found.departments));
    setChoices(presetChoices(found.users));
  };

  const poll = useEffectEvent(async (id: string, active: () => boolean) => {
    try {
      const view = await api.run(id);
      const next =
        view.status === 'writing' && view.overdue
          ? await api.settleRun(id)
          : view;
      if (!active()) return;
      setDisconnected(false);
      setRun(next);
      // The reason stays on the page; nothing is left to go on with.
      if (
        next.phase === 'readFailed' ||
        (next.phase === 'reading' && next.overdue)
      )
        cancelRun(id);
      if (next.invalidReason) endBySource(next.invalidReason);
      else if (
        next.status === 'draft' &&
        next.phase === 'ready' &&
        (needsReview(next) || next.hasWrites)
      )
        await prepare(next, active);
    } catch (error) {
      if (active() && !invalidate(describe(error))) setDisconnected(true);
    }
  });
  useEffect(() => {
    if (!polling || runId === undefined) return;
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    const since = Date.now();
    const again = async () => {
      await poll(runId, () => active);
      if (!active) return;
      const waited = Date.now() - since;
      setLongRead(waited >= LONG_READ_MS);
      timer = setTimeout(
        () => void again(),
        waited >= SLOW_AFTER_MS ? SLOW_POLL_MS : POLL_MS,
      );
    };
    void again();
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [polling, runId]);

  const refuseDepartments = (items: readonly number[]) => {
    setStage('departments');
    setRefusedDepartments(items);
    setAttempt((count) => count + 1);
  };
  /** Sends what was chosen, and shows what cannot be. */
  const submit = async (send: () => Promise<() => void>) => {
    setPending('preview');
    setProblem(undefined);
    setRefused([]);
    setRefusedDepartments([]);
    try {
      const goOn = await send();
      if (!goneRef.current) goOn();
    } catch (error) {
      if (goneRef.current) return;
      const failure = describe(error);
      if (invalidate(failure)) return;
      const { items, kind } = failure.metadata;
      if (Array.isArray(items)) {
        const positions = items.filter((item) => typeof item === 'number');
        if (kind === 'department') refuseDepartments(positions);
        else setRefused(positions);
      }
      setProblem(failure.text);
    } finally {
      setPending(undefined);
    }
  };

  const showPreview = (id: string, chosen: ReviewChoices) =>
    submit(async () => {
      const { planVersion, counts } = await api.preview(id, chosen);
      return () => {
        setOutdated(false);
        setPreview({ planVersion, counts });
      };
    });
  const next = async () => {
    if (!run || !review) return;
    const counting = decidable(
      // The order does not matter here.
      reviewLines(review.departments, 'en'),
      departmentChoices,
    );
    const departments = departmentsToSend(departmentChoices, counting);
    if (stage === 'departments') {
      const problems = nameProblems(review, departmentChoices, counting);
      if (problems.size) {
        refuseDepartments([...problems.keys()]);
        return;
      }
      if (review.users.length) {
        await submit(async () => {
          await api.checkReview(run.id, departments);
          return () => setStage('users');
        });
        return;
      }
    }
    await showPreview(run.id, {
      departments,
      users: choicesToSend(review.users, choices),
    });
  };

  const reloadPreview = async () => {
    if (!run) return;
    try {
      const view = await api.run(run.id);
      setRun(view);
      if (view.invalidReason) endBySource(view.invalidReason);
      else if (view.status === 'draft' && view.planVersion) {
        setPreview({ planVersion: view.planVersion, counts: view.counts });
        setOutdated(true);
        // Another plan: from its first page.
        setParams((old) => withoutEmbeddedTable(old, 'items'), {
          replace: true,
        });
      }
    } catch (error) {
      const failure = describe(error);
      if (!invalidate(failure)) setProblem(failure.text);
    }
  };

  const confirm = async () => {
    if (!run || !preview || pending) return;
    setPending('confirm');
    setProblem(undefined);
    setOutdated(false);
    const confirmed = () => {
      setSavedAlways(
        [...choices.values(), ...departmentChoices.values()].some(
          ({ action }) => action === 'ignoreAlways',
        ),
      );
      // Known before the next answer, so that leaving now does not cancel it.
      const writing: RunView = { ...run, status: 'writing', phase: null };
      setRun(writing);
      if (goneRef.current) watch(writing);
      else
        setParams(
          (old) => {
            const next = new URLSearchParams(old);
            next.set('run', run.id);
            return next;
          },
          { replace: true },
        );
    };
    try {
      await api.confirmRun(run.id, preview.planVersion);
      confirmed();
    } catch (error) {
      const failure = describe(error);
      if (failure.reason === 'USER_SYNC_PLAN_OUTDATED') await reloadPreview();
      // The answer may have been lost on the way back after the sync was confirmed.
      else if (await isConfirmed(run.id)) confirmed();
      else if (!invalidate(failure)) setProblem(failure.text);
    } finally {
      setPending(undefined);
    }
  };

  const isConfirmed = async (id: string): Promise<boolean> => {
    try {
      return (await api.run(id)).status !== 'draft';
    } catch {
      return false;
    }
  };

  /** Says once that the sync has finished, wherever the administrator went. */
  const watch = ({ id, sourceName }: RunView) =>
    watcher.watch({
      runId: id,
      read: () => api.run(id),
      onFinished: (view) =>
        toaster.show({
          type: view.result === 'success' ? 'success' : 'warning',
          title: t(
            wasInterrupted(view)
              ? 'sync.interruptedTitle'
              : view.counts.errors
                ? 'sync.toastErrors'
                : view.result === 'partial'
                  ? 'sync.toastPartial'
                  : 'sync.toastFinished',
            { name: sourceName },
          ),
          action: {
            label: t('sync.viewDetails'),
            onClick: () => void navigate(recordPath(pathname, id)),
          },
        }),
    });
  const leave = useEffectEvent(() => {
    if (run?.status === 'writing') watch(run);
  });
  useEffect(() => () => leave(), []);
  useEffect(() => {
    if (runId) watcher.forget(runId);
  }, [runId, watcher]);

  const chooseDepartments = useCallback((change: DepartmentChoices) => {
    setDepartmentChoices((current) => merged(current, change));
    setTouched(true);
    setRefusedDepartments((items) => items.filter((item) => !change.has(item)));
    setProblem(undefined);
  }, []);

  return {
    run,
    startFailure,
    invalid,
    disconnected,
    readStopped,
    longRead: longRead && polling,
    stage,
    departments: review ?? NOTHING,
    departmentChoices,
    chooseDepartments,
    refusedDepartments,
    attempt,
    users: (review ?? NOTHING).users,
    choices,
    choose: (change) => {
      setChoices((current) => merged(current, change));
      setTouched(true);
      setRefused((items) => items.filter((item) => !change.has(item)));
      setProblem(undefined);
    },
    refused,
    preview,
    outdated,
    reloadPreview: () => void reloadPreview(),
    pending,
    problem,
    next: () => void next(),
    canGoBack: preview
      ? stage !== undefined
      : stage === 'users' && !!review?.departments.length,
    back: () => {
      if (preview) setPreview(undefined);
      else setStage('departments');
      setProblem(undefined);
      setOutdated(false);
    },
    confirm: () => void confirm(),
    cancellable:
      !invalid &&
      !startFailure &&
      !readEnded &&
      pending !== 'confirm' &&
      (!run || run.status === 'draft'),
    touched,
    cancel: () => {
      goneRef.current = true;
      if (runId) cancelRun(runId);
    },
    savedAlways,
  };
}

/** Whether anything has to be reviewed before the preview. */
const needsReview = ({ departmentReviewCount, reviewCount }: RunView) =>
  departmentReviewCount + reviewCount > 0;

/** The history, from the address of the page of a sync. */
export function recordsPath(pathname: string): string {
  return pathname.replace(/\/sources\/.*$/u, '/records');
}

/** The record of a sync, from the address of its page. */
export function recordPath(pathname: string, runId: string): string {
  return `${recordsPath(pathname)}/${runId}`;
}
