import { useCan } from '@nocobase/app-plugin-authorization/client';
import {
  AlertTriangle,
  Check,
  Info,
  RotateCw,
  Server,
  ShieldCheck,
  SlidersHorizontal,
} from 'lucide-react';
import { useMemo, useState, type ReactElement } from 'react';
import { useSearchParams } from 'react-router';

import { Alert, AlertDescription, AlertTitle } from '#components/ui/alert';
import { Badge } from '#components/ui/badge';
import { Button } from '#components/ui/button';
import { Spinner } from '#components/ui/spinner';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '#components/ui/tabs';

import { configAccess } from '../../../shared/access.js';
import {
  readFailure,
  useConfigApi,
  type ConfigApiFailure,
  type ConfigUpdateResult,
  type RestartScope,
} from '../../lib/api.js';
import { useConfigTranslation, useLoad } from '../../lib/format.js';
import { RestartDialog, SaveDialog } from './dialogs.js';
import type { Draft } from './item-row.js';
import { NO_FILTERS, type ItemFilters } from './filters.js';
import { ItemsTab } from './items-tab.js';
import { NodesTab } from './nodes-tab.js';
import {
  buildReview,
  draftKey,
  restartTargets,
  staleDrafts,
  type Review,
} from './review.js';

type Tab = 'items' | 'nodes';

/**
 * System settings › Application configuration (`/settings/config`): every runtime setting with where its value comes
 * from, changes saved to the configuration store after a dry run, restarts for settings that wait for one, and the
 * sync state of each instance. Changing and restarting need «Application configuration · Change»; the server checks it
 * again and reports per item what the caller may do in `actions`.
 */
export default function ConfigPage(): ReactElement {
  const { t, i18n } = useConfigTranslation();
  const api = useConfigApi();
  const [params, setParams] = useSearchParams();
  const tab: Tab = params.get('tab') === 'nodes' ? 'nodes' : 'items';
  const list = useLoad(() => api.list());
  const status = useLoad(() => api.status());
  const access = useCan(configAccess('update'));
  const canUpdate = access.can;
  const [filters, setFilters] = useState<ItemFilters>(NO_FILTERS);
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
  const [notice, setNotice] = useState<string>();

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
  const nodes = status.error || !storeOn ? undefined : status.data;
  const pending = restartTargets(
    items,
    meta?.status.pendingRestartAll ?? [],
    nodes,
  );
  const pendingAll = pending.some((target) => target.all);
  const canEdit = canUpdate && storeOn;
  const canRestart = canEdit && pending.length > 0;
  const draftCount = Object.keys(drafts).length;
  const invalid = Object.values(drafts).some(
    (draft) => draft.op === 'set' && draft.invalid === true,
  );
  const stalePaths = staleDrafts(drafts, byPath);
  const currentKey = draftKey(drafts, revision);
  const reviewStale = review !== undefined && review.key !== currentKey;

  const refresh = () => {
    setNotice(undefined);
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
  const setDraft = (path: string, draft: Draft | undefined) => {
    if (draft && !canEdit) return;
    // A draft remembers whether its setting was secret, so what was typed is never shown even if the list changes.
    const secret = byPath.get(path)?.secret === true;
    setDrafts((previous) => {
      const next = { ...previous };
      if (draft) next[path] = { ...draft, secret };
      else delete next[path];
      return next;
    });
  };
  const check = async () => {
    if (!canEdit || stalePaths.length || invalid || draftCount === 0) return;
    // The dialog shows and saves exactly what this dry run checks, at this revision.
    const checked = buildReview(drafts, byPath, revision);
    setNotice(undefined);
    setSaveFailure(undefined);
    setPreview(undefined);
    setReview(checked);
    setChecking(true);
    setSaveOpen(true);
    try {
      setPreview(
        await api.update({
          expectedRevision: checked.revision,
          dryRun: true,
          changes: checked.entries.map((entry) => entry.change),
        }),
      );
    } catch (error) {
      setSaveFailure(readFailure(error));
    } finally {
      setChecking(false);
    }
  };
  const save = async () => {
    if (!review || reviewStale || !canEdit) return;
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
      setNotice(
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
    setRestarting(true);
    setRestartFailure(undefined);
    try {
      const result = await api.restart(scope);
      setRestartOpen(false);
      setNotice(t('restart.requested', { scope: result.scope }));
      status.reload();
    } catch (error) {
      setRestartFailure(readFailure(error));
    } finally {
      setRestarting(false);
    }
  };

  return (
    <section className='w-full space-y-4 p-4 pb-24 sm:p-6 sm:pb-24 md:p-8 md:pb-24'>
      <header className='flex flex-wrap items-start justify-between gap-3'>
        <div className='min-w-0 space-y-1'>
          <h1 className='flex flex-wrap items-center gap-2 font-heading text-2xl font-semibold tracking-[-0.035em]'>
            {t('page.title')}
            {meta && (
              <Badge
                variant={storeOn ? 'secondary' : 'outline'}
                className='font-mono'
              >
                <span
                  className={`size-1.5 rounded-full ${storeOn ? 'bg-emerald-500' : 'bg-muted-foreground/50'}`}
                  aria-hidden
                />
                {storeOn
                  ? t('page.storeBadge', { store: storeName, revision })
                  : t('page.noStoreBadge')}
              </Badge>
            )}
          </h1>
          <p className='max-w-4xl text-sm leading-6 text-muted-foreground'>
            {t('page.precedence')}
          </p>
        </div>
        <Button
          type='button'
          variant='outline'
          onClick={refresh}
          disabled={list.loading}
        >
          <RotateCw aria-hidden />
          {t('page.refresh')}
        </Button>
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
          {notice && (
            <Alert role='status'>
              <Check aria-hidden />
              <AlertDescription>{notice}</AlertDescription>
            </Alert>
          )}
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
            <Alert className='border-amber-500/40 bg-amber-500/5'>
              <AlertTriangle aria-hidden className='text-amber-600' />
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
                    onClick={() => {
                      selectTab('items');
                      setFilters({ ...NO_FILTERS, status: 'pendingRestart' });
                    }}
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
                  {status.data
                    ? `${status.data.nodes.online}/${status.data.nodes.total}`
                    : storeOn
                      ? ''
                      : t('page.single')}
                </span>
              </TabsTrigger>
            </TabsList>
            <TabsContent value='items' className='pt-3'>
              <ItemsTab
                items={items}
                filters={filters}
                onFilters={setFilters}
                drafts={drafts}
                onDraft={setDraft}
                canEdit={canEdit}
                lockedReason={storeOn ? 'noPermission' : 'storeDisabled'}
                t={t}
              />
            </TabsContent>
            <TabsContent value='nodes' className='pt-3'>
              <NodesTab
                status={status}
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

      {draftCount > 0 && canEdit && (
        <div className='sticky bottom-3 z-10 flex flex-col gap-2 rounded-lg border border-primary/30 bg-background/95 p-3 shadow-lg backdrop-blur sm:flex-row sm:items-center sm:justify-between'>
          <div className='flex min-w-0 flex-wrap items-center gap-2 text-xs text-muted-foreground'>
            <Badge variant='secondary'>
              {t('draft.count', { count: draftCount })}
            </Badge>
            <span>
              {stalePaths.length
                ? t('draft.stale', { paths: stalePaths.join(', ') })
                : t('draft.note')}
            </span>
          </div>
          <div className='flex shrink-0 gap-2 self-end sm:self-auto'>
            <Button
              type='button'
              size='sm'
              variant='outline'
              onClick={() => setDrafts({})}
            >
              {t('draft.discard')}
            </Button>
            <Button
              type='button'
              size='sm'
              disabled={checking || invalid || stalePaths.length > 0}
              onClick={() => void check()}
            >
              {checking
                ? t('draft.checking')
                : t('draft.review', { count: draftCount })}
            </Button>
          </div>
        </div>
      )}

      <SaveDialog
        open={saveOpen}
        review={review}
        stale={reviewStale}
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
        t={t}
      />
      <RestartDialog
        open={restartOpen}
        targets={pending}
        scope={scope}
        onScope={setScope}
        restarting={restarting}
        failure={restartFailure}
        onClose={() => setRestartOpen(false)}
        onConfirm={() => void restart()}
        t={t}
      />
    </section>
  );
}
