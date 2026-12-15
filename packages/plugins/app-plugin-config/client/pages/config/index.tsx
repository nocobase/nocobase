import { useClientApplication } from '@nocobase/app-client';
import {
  configFormRegistryToken,
  type ConfigFormRegistry,
  type ConfigFormText,
} from '@nocobase/app-client/config';
import {
  AlertTriangle,
  CircleHelp,
  Info,
  RotateCw,
  Server,
  SlidersHorizontal,
} from 'lucide-react';
import { useCallback, useMemo, useState, type ReactElement } from 'react';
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

import { useConfigApi } from '../../lib/api.js';
import { registerBuiltinForms } from '../../lib/builtin.js';
import {
  useConfigTranslation,
  useLoad,
  type Labels,
} from '../../lib/format.js';
import { createConfigFormRegistry } from '../../lib/registry.js';
import { NO_FILTERS, withFilters } from './filters.js';
import { fieldRegistrationOf } from './model.js';
import { NodesTab } from './nodes-tab.js';
import { SettingsView } from './settings-view.js';
import { ConfigShellProvider, formText, type ConfigShell } from './shell.js';
import { restartTargets } from './restart-targets.js';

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
 * Application configuration (`/settings/config`), a read-only view no menu links to: every top-level configuration
 * section with its settings and named entries, where each value comes from, what waits for a restart and the sync
 * state of each instance. Settings change through the routes of the plugin that owns them, or with
 * `nocobase config set`. Plugins and the application extend the panels through `configFormRegistryToken`.
 */
export default function ConfigPage(): ReactElement {
  const { t, i18n } = useConfigTranslation();
  const api = useConfigApi();
  const [params, setParams] = useSearchParams();
  const tab: Tab = params.get('tab') === 'nodes' ? 'nodes' : 'items';
  const registry = useFormRegistry();
  const list = useLoad(() => api.list());
  const status = useLoad(() => api.status());
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(new Set());
  const items = useMemo(() => list.data?.items ?? [], [list.data]);
  const byPath = useMemo(
    () => new Map(items.map((item) => [item.path, item] as const)),
    [items],
  );
  const meta = list.data?.meta;
  const storeName = meta?.status.store.name ?? 'none';
  const storeOn = storeName !== 'none';
  const revision = meta?.revision.store ?? '0';
  // Node status loaded before a refresh failed or the store was turned off is no longer shown as current.
  // A failed request keeps its earlier answer out until a retry succeeds, also while that retry is under way.
  const nodes = status.failed || !storeOn ? undefined : status.data;
  // One set of waiting settings for the banner, the filter and the rows.
  const pending = restartTargets(
    items,
    {
      pendingRestart: meta?.status.pendingRestart ?? [],
      pendingRestartAll: meta?.status.pendingRestartAll ?? [],
    },
    nodes,
  );
  const pendingAll = pending.some((target) => target.all);
  const refresh = () => {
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
    canEdit: false,
    lockedReason: storeOn ? 'noPermission' : 'storeDisabled',
    drafts: {},
    onDraft: () => undefined,
    stale: new Map(),
    pending: new Map(pending.map((target) => [target.path, target] as const)),
    onCommit: () =>
      Promise.reject(new Error('The configuration page is read-only.')),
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
  return (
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
          {storeOn && (
            <Alert>
              <Info aria-hidden />
              <AlertTitle>{t('page.readOnly.title')}</AlertTitle>
              <AlertDescription>
                {t('page.readOnly.description')}
              </AlertDescription>
            </Alert>
          )}
          {pending.length > 0 && (
            <Alert data-pending-banner>
              <AlertTriangle aria-hidden className='text-(--status-warning)' />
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

          <Tabs value={tab} onValueChange={(value) => selectTab(value as Tab)}>
            <TabsList variant='line' className='w-full justify-start border-b'>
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
                locale={i18n.language || 'en-US'}
                t={t}
              />
            </TabsContent>
          </Tabs>
        </>
      )}
    </section>
  );
}
