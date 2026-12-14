import { useClientApplication, useToaster } from '@nocobase/app-client';
import {
  configFormRegistryToken,
  type ConfigChangeInput,
  type ConfigFormRegistry,
  type ConfigFormText,
} from '@nocobase/app-client/config';
import { useCan } from '@nocobase/app-plugin-authorization/client';
import {
  AlertTriangle,
  CircleHelp,
  Info,
  RotateCw,
  Server,
  ShieldCheck,
  SlidersHorizontal,
} from 'lucide-react';
import {
  useCallback,
  useMemo,
  useRef,
  useState,
  type ReactElement,
} from 'react';
import { useSearchParams } from 'react-router';

import { StatusBadge } from '#components/status-badge';
import { Alert, AlertDescription, AlertTitle } from '#components/ui/alert';
import { Button } from '#components/ui/button';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '#components/ui/popover';
import { Spinner } from '#components/ui/spinner';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '#components/ui/tabs';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '#components/ui/tooltip';

import { configAccess } from '../../../shared/access.js';
import {
  readFailure,
  useConfigApi,
  type ConfigApiFailure,
  type ConfigUpdateResult,
  type RestartScope,
} from '../../lib/api.js';
import { registerBuiltinForms } from '../../lib/builtin.js';
import {
  useConfigTranslation,
  useLoad,
  type Labels,
} from '../../lib/format.js';
import { createConfigFormRegistry } from '../../lib/registry.js';
import { RestartDialog, SaveDialog } from './dialogs.js';
import { DraftBar } from './draft-bar.js';
import { PageLeaveContext, useLeaveGuard } from './use-leave-guard.js';
import type { Draft, DraftChange } from './item-row.js';
import { NO_FILTERS, withFilters } from './filters.js';
import { fieldRegistrationOf, sectionOf } from './model.js';
import { NodesTab } from './nodes-tab.js';
import { SettingsView } from './settings-view.js';
import { ConfigShellProvider, formText, type ConfigShell } from './shell.js';
import {
  buildReview,
  draftKey,
  evaluateDrafts,
  restartTargets,
  type Review,
} from './review.js';

type Tab = 'items' | 'nodes';

/** The registry the plugin binds; a page rendered without it, as an overridden page may be, uses the built-in one. */
function useFormRegistry(): ConfigFormRegistry {
  const app = useClientApplication();
  return useMemo(() => {
    if (app.services.has(configFormRegistryToken))
      return app.services.resolve(configFormRegistryToken);
    const registry = createConfigFormRegistry();
    registerBuiltinForms(registry);
    return registry;
  }, [app]);
}

/**
 * System settings › Application configuration (`/settings/config`): every top-level configuration section with its
 * settings and named entries, where each value comes from, changes saved to the configuration store after a dry run,
 * restarts for settings that wait for one, and the sync state of each instance. Changing and restarting need
 * «Application configuration · Change»; the server checks it again and reports per item what the caller may do in
 * `actions`. Plugins and the application extend the panels through `configFormRegistryToken`.
 */
export default function ConfigPage(): ReactElement {
  const { t, i18n } = useConfigTranslation();
  const api = useConfigApi();
  const [params, setParams] = useSearchParams();
  const tab: Tab = params.get('tab') === 'nodes' ? 'nodes' : 'items';
  const registry = useFormRegistry();
  const list = useLoad(() => api.list());
  const status = useLoad(() => api.status());
  const access = useCan(configAccess('manage'));
  const canUpdate = access.can;
  const [drafts, setDrafts] = useState<Readonly<Record<string, Draft>>>({});
  const [saveOpen, setSaveOpen] = useState(false);
  const [review, setReview] = useState<Review>();
  const [preview, setPreview] = useState<ConfigUpdateResult>();
  const [checking, setChecking] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveFailure, setSaveFailure] = useState<ConfigApiFailure>();
  const [restartOpen, setRestartOpen] = useState(false);
  const [scope, setScope] = useState<RestartScope>('auto');
  const [restarting, setRestarting] = useState(false);
  const [restartFailure, setRestartFailure] = useState<ConfigApiFailure>();
  const toaster = useToaster();
  const notify = (title: string) => toaster.show({ type: 'success', title });
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(new Set());
  // Only the latest dry run may fill the dialog; a slower, earlier one is dropped.
  const checkSeq = useRef(0);

  const items = useMemo(() => list.data?.items ?? [], [list.data]);
  const byPath = useMemo(
    () => new Map(items.map((item) => [item.path, item] as const)),
    [items],
  );
  const meta = list.data?.meta;
  const storeName = meta?.status.store.name ?? 'none';
  const storeOn = storeName !== 'none';
  const revision = meta?.revision.store ?? '0';
  // Node status loaded before a refresh failed or the store was turned off no longer decides what a restart does.
  // A failed request keeps its earlier answer out until a retry succeeds, also while that retry is under way.
  const nodes = status.failed || !storeOn ? undefined : status.data;
  // One set of waiting settings for the banner, the filter, the rows and the restart dialog.
  const pending = restartTargets(
    items,
    {
      pendingRestart: meta?.status.pendingRestart ?? [],
      pendingRestartAll: meta?.status.pendingRestartAll ?? [],
    },
    nodes,
  );
  const pendingAll = pending.some((target) => target.all);
  const canEdit = canUpdate && storeOn;
  const canRestart = canEdit && pending.length > 0;
  const draftCount = Object.keys(drafts).length;
  // The one check every way of sending the drafts goes through: the buttons and the requests alike.
  const draftEval = evaluateDrafts(drafts, byPath, canEdit);
  const stalePaths = [...draftEval.staleByPath.keys()];
  const currentKey = draftKey(drafts, revision);
  const reviewStale = review !== undefined && review.key !== currentKey;

  const refresh = () => {
    setSaveFailure(undefined);
    list.reload();
    status.reload();
  };
  const selectTab = (next: Tab) =>
    setParams(
      (previous) => {
        const query = new URLSearchParams(previous);
        if (next === 'items') query.delete('tab');
        else query.set('tab', next);
        return query;
      },
      { replace: true },
    );
  const setDraft = (path: string, change: DraftChange | undefined) => {
    const item = byPath.get(path);
    if (change && (!canEdit || !item)) return;
    setDrafts((previous) => {
      const next = { ...previous };
      if (!change) delete next[path];
      else {
        // What the setting was when the draft was made stays with it, so a typed secret is never shown later.
        const origin = previous[path] ?? {
          originSecret: item!.secret,
          originType: item!.type,
        };
        next[path] = {
          ...change,
          originSecret: origin.originSecret,
          originType: origin.originType,
        };
      }
      return next;
    });
  };
  const discardStale = () =>
    setDrafts((previous) =>
      Object.fromEntries(
        Object.entries(previous).filter(
          ([path]) => !draftEval.staleByPath.has(path),
        ),
      ),
    );
  // Writes whole named entries at the revision shown; drafts inside a written entry go, the others stay.
  const commit: ConfigShell['onCommit'] = async (changes, options) => {
    const result = await api.update({
      expectedRevision: revision,
      ...(options?.dryRun ? { dryRun: true } : {}),
      changes,
    });
    if (!options?.dryRun) {
      const written = (path: string) =>
        changes.some(
          (change: ConfigChangeInput) =>
            path === change.path || path.startsWith(change.path + '.'),
        );
      setDrafts((previous) =>
        Object.fromEntries(
          Object.entries(previous).filter(([path]) => !written(path)),
        ),
      );
      notify(
        !result.changed
          ? t('save.unchanged')
          : result.takesEffect === 'now'
            ? t('save.savedNow', { revision: result.revision })
            : result.takesEffect === 'shadowed'
              ? t('save.savedShadowed', { revision: result.revision })
              : t('save.savedRestart', { revision: result.revision }),
      );
      list.reload();
      status.reload();
    }
    return result;
  };
  const text = useCallback(
    (value: ConfigFormText | undefined) => formText(value, t),
    [t],
  );
  const bootstrapSections = useMemo(
    () =>
      new Set(
        (meta?.sections ?? [])
          .filter((entry) => entry.bootstrap)
          .map((entry) => entry.section),
      ),
    [meta],
  );
  const fieldOf = useCallback(
    (path: string) =>
      fieldRegistrationOf(
        path,
        registry,
        meta?.namedEntries ?? [],
        items,
        (section) => bootstrapSections.has(section),
      ),
    [registry, meta, items, bootstrapSections],
  );
  const labels: Labels = useMemo(
    () => ({
      title: (path) => text(fieldOf(path)?.title) ?? path,
      description: (path) => text(fieldOf(path)?.description),
    }),
    [fieldOf, text],
  );
  const shell: ConfigShell | undefined = meta && {
    items,
    byPath,
    meta,
    registry,
    canEdit,
    lockedReason: storeOn ? 'noPermission' : 'storeDisabled',
    drafts,
    onDraft: setDraft,
    stale: draftEval.staleByPath,
    pending: new Map(pending.map((target) => [target.path, target] as const)),
    onCommit: commit,
    labels,
    fieldOf,
    text,
    expanded,
    toggleExpanded: (path) =>
      setExpanded((previous) => {
        const next = new Set(previous);
        if (!next.delete(path)) next.add(path);
        return next;
      }),
    t,
  };
  const check = async () => {
    if (!draftEval.canCheck) return;
    const seq = ++checkSeq.current;
    // The dialog shows and saves exactly what this dry run checks, at this revision.
    const checked = buildReview(drafts, byPath, revision);
    setSaveFailure(undefined);
    setPreview(undefined);
    setReview(checked);
    setChecking(true);
    setSaveOpen(true);
    try {
      const result = await api.update({
        expectedRevision: checked.revision,
        dryRun: true,
        changes: checked.entries.map((entry) => entry.change),
      });
      if (seq === checkSeq.current) setPreview(result);
    } catch (error) {
      if (seq === checkSeq.current) setSaveFailure(readFailure(error));
    } finally {
      if (seq === checkSeq.current) setChecking(false);
    }
  };
  const save = async () => {
    if (!review || reviewStale || !draftEval.canCheck) return;
    const saved = review;
    setSaving(true);
    setSaveFailure(undefined);
    try {
      const result = await api.update({
        expectedRevision: saved.revision,
        changes: saved.entries.map((entry) => entry.change),
      });
      setSaveOpen(false);
      setReview(undefined);
      // Only the saved drafts go; one made or changed meanwhile stays.
      setDrafts((previous) => {
        const next = { ...previous };
        for (const { change } of saved.entries) {
          const draft = next[change.path];
          if (
            draft &&
            draft.op === change.op &&
            (change.op === 'unset' ||
              (draft.op === 'set' &&
                JSON.stringify(draft.value) === JSON.stringify(change.value)))
          )
            delete next[change.path];
        }
        return next;
      });
      notify(
        !result.changed
          ? t('save.unchanged')
          : result.takesEffect === 'now'
            ? t('save.savedNow', { revision: result.revision })
            : result.takesEffect === 'shadowed'
              ? t('save.savedShadowed', { revision: result.revision })
              : t('save.savedRestart', { revision: result.revision }),
      );
      list.reload();
      status.reload();
    } catch (error) {
      setSaveFailure(readFailure(error));
    } finally {
      setSaving(false);
    }
  };
  const openRestart = () => {
    setRestartFailure(undefined);
    setRestartOpen(true);
  };
  const restart = async () => {
    if (!canRestart) return;
    setRestarting(true);
    setRestartFailure(undefined);
    try {
      const result = await api.restart(scope);
      setRestartOpen(false);
      notify(t('restart.requested', { scope: result.scope }));
      status.reload();
    } catch (error) {
      setRestartFailure(readFailure(error));
    } finally {
      setRestarting(false);
    }
  };

  const showPending = () =>
    setParams(
      (previous) => {
        const query = withFilters(previous, {
          ...NO_FILTERS,
          status: 'pendingRestart',
        });
        query.delete('tab');
        return query;
      },
      { replace: true },
    );
  // Opens the section of a change and brings its row into view once the panel shows it.
  const jumpTo = (path: string) => {
    setParams(
      (previous) => {
        const query = withFilters(previous, NO_FILTERS);
        query.delete('tab');
        query.set('section', sectionOf(path));
        return query;
      },
      { replace: true },
    );
    window.setTimeout(() => {
      document
        .querySelector<HTMLElement>(`[data-path="${CSS.escape(path)}"]`)
        ?.scrollIntoView?.({ behavior: 'smooth', block: 'center' });
    }, 50);
  };
  const leave = useLeaveGuard(draftCount > 0, t);

  return (
    <PageLeaveContext.Provider value={leave.scope}>
      <section className='w-full space-y-4 p-4 pb-24 sm:p-6 sm:pb-24 md:p-8 md:pb-24'>
        <header className='flex items-start justify-between gap-3'>
          <div className='min-w-0 space-y-1'>
            <h1 className='flex flex-wrap items-center gap-2 font-heading text-2xl font-semibold tracking-tight'>
              {t('page.title')}
              {meta && (
                <StatusBadge
                  tone={storeOn ? 'success' : 'neutral'}
                  className='font-mono'
                >
                  {storeOn
                    ? t('page.storeBadge', { store: storeName, revision })
                    : t('page.noStoreBadge')}
                </StatusBadge>
              )}
            </h1>
            <div className='flex items-center gap-1 text-sm text-muted-foreground'>
              <p className='min-w-0'>{t('workspace.summary')}</p>
              <Popover>
                <PopoverTrigger
                  render={
                    <Button
                      type='button'
                      size='icon-xs'
                      variant='ghost'
                      aria-label={t('workspace.help')}
                    />
                  }
                >
                  <CircleHelp aria-hidden />
                </PopoverTrigger>
                <PopoverContent className='w-80 text-sm'>
                  {t('page.precedence')}
                </PopoverContent>
              </Popover>
            </div>
          </div>
          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  type='button'
                  size='icon'
                  variant='outline'
                  aria-label={t('page.refresh')}
                  onClick={refresh}
                  disabled={list.loading}
                />
              }
            >
              <RotateCw aria-hidden />
            </TooltipTrigger>
            <TooltipContent>{t('page.refresh')}</TooltipContent>
          </Tooltip>
        </header>

        {list.data !== undefined && list.error !== undefined && (
          <Alert variant='destructive' role='alert'>
            <AlertTriangle aria-hidden />
            <AlertDescription className='flex flex-wrap items-center justify-between gap-2'>
              {t('page.refreshFailed')}
              <Button
                type='button'
                size='sm'
                variant='outline'
                onClick={list.reload}
              >
                {t('page.retry')}
              </Button>
            </AlertDescription>
          </Alert>
        )}
        {!list.data ? (
          list.error ? (
            <Alert variant='destructive' role='alert'>
              <AlertTriangle aria-hidden />
              <AlertDescription className='flex flex-wrap items-center justify-between gap-2'>
                {t('page.loadFailed')}
                <Button
                  type='button'
                  size='sm'
                  variant='outline'
                  onClick={list.reload}
                >
                  {t('page.retry')}
                </Button>
              </AlertDescription>
            </Alert>
          ) : (
            <div className='flex items-center gap-2 text-sm text-muted-foreground'>
              <Spinner />
              {t('common.loading')}
            </div>
          )
        ) : (
          <>
            {!storeOn && (
              <Alert>
                <Info aria-hidden />
                <AlertTitle>{t('page.noStore.title')}</AlertTitle>
                <AlertDescription>
                  {t('page.noStore.description')}
                </AlertDescription>
              </Alert>
            )}
            {!access.isPending && !canUpdate && (
              <Alert>
                <ShieldCheck aria-hidden />
                <AlertTitle>{t('page.readOnly.title')}</AlertTitle>
                <AlertDescription>
                  {t('page.readOnly.description')}
                </AlertDescription>
              </Alert>
            )}
            {pending.length > 0 && (
              <Alert data-pending-banner>
                <AlertTriangle
                  aria-hidden
                  className='text-(--status-warning)'
                />
                <AlertTitle>
                  {t('page.pending.title', { count: pending.length })}
                  {pendingAll ? t('page.pending.all') : ''}
                </AlertTitle>
                <AlertDescription className='space-y-2'>
                  <p className='font-mono text-xs break-all'>
                    {t('page.pending.paths', {
                      paths: pending.map((target) => target.path).join(', '),
                    })}
                  </p>
                  <div className='flex flex-wrap gap-2'>
                    <Button
                      type='button'
                      size='sm'
                      variant='outline'
                      onClick={showPending}
                    >
                      {t('page.pending.showOnly')}
                    </Button>
                    {canRestart && (
                      <Button type='button' size='sm' onClick={openRestart}>
                        <RotateCw aria-hidden />
                        {t('page.pending.restart')}
                      </Button>
                    )}
                  </div>
                </AlertDescription>
              </Alert>
            )}
            {meta && meta.status.errors.length > 0 && (
              <Alert variant='destructive'>
                <AlertTriangle aria-hidden />
                <AlertDescription className='font-mono text-xs break-all'>
                  {t('page.storeErrors', {
                    paths: meta.status.errors
                      .map((error) => error.path)
                      .join(', '),
                  })}
                </AlertDescription>
              </Alert>
            )}

            <Tabs
              value={tab}
              onValueChange={(value) => selectTab(value as Tab)}
            >
              <TabsList
                variant='line'
                className='w-full justify-start border-b'
              >
                <TabsTrigger value='items' className='flex-none'>
                  <SlidersHorizontal aria-hidden />
                  {t('page.tabs.items')}
                  <span className='font-mono text-xs text-muted-foreground'>
                    {items.length}
                  </span>
                </TabsTrigger>
                <TabsTrigger value='nodes' className='flex-none'>
                  <Server aria-hidden />
                  {t('page.tabs.nodes')}
                  <span className='font-mono text-xs text-muted-foreground'>
                    {nodes
                      ? `${nodes.nodes.online}/${nodes.nodes.total}`
                      : storeOn
                        ? ''
                        : t('page.single')}
                  </span>
                </TabsTrigger>
              </TabsList>
              <TabsContent value='items' className='pt-3'>
                {shell && (
                  <ConfigShellProvider value={shell}>
                    <SettingsView />
                  </ConfigShellProvider>
                )}
              </TabsContent>
              <TabsContent value='nodes' className='pt-3'>
                <NodesTab
                  status={status}
                  nodes={nodes}
                  storeOn={storeOn}
                  canRestart={canRestart}
                  onRestart={openRestart}
                  locale={i18n.language || 'en-US'}
                  t={t}
                />
              </TabsContent>
            </Tabs>
          </>
        )}

        {/* Unmounted once no change is left, however that happens, so its list never reopens by itself. */}
        {shell && draftCount > 0 && (
          <ConfigShellProvider value={shell}>
            <DraftBar
              stalePaths={stalePaths}
              canCheck={draftEval.canCheck}
              checking={checking}
              onDiscard={() => setDrafts({})}
              onDiscardStale={discardStale}
              onCheck={() => void check()}
              onJump={jumpTo}
            />
          </ConfigShellProvider>
        )}
        {leave.dialog}

        <SaveDialog
          open={saveOpen}
          review={review}
          stale={reviewStale}
          canCheck={draftEval.canCheck}
          checking={checking}
          preview={preview}
          saving={saving}
          failure={saveFailure}
          onClose={() => setSaveOpen(false)}
          onConfirm={() => void save()}
          onRecheck={() => void check()}
          onRefresh={() => {
            setSaveOpen(false);
            refresh();
          }}
          labels={labels}
          t={t}
        />
        <RestartDialog
          open={restartOpen}
          targets={pending}
          canRestart={canRestart}
          scope={scope}
          onScope={setScope}
          restarting={restarting}
          failure={restartFailure}
          onClose={() => setRestartOpen(false)}
          onConfirm={() => void restart()}
          labels={labels}
          t={t}
        />
      </section>
    </PageLeaveContext.Provider>
  );
}
