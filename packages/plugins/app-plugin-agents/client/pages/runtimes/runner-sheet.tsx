/**
 * A runtime's sheet. The header names it with its state, its host, system and runner version, and holds pausing or
 * resuming it and its other actions; four tabs follow: its overview (`runner-overview.tsx`), its coding tools
 * (`runner-tools-tab.tsx`), its working directories and its runs. The overview's and the tools' settings are one draft,
 * saved by the footer's button, beside revoking the runtime; sharing it with the team asks first.
 */
import { useTranslation } from '@nocobase/i18n/client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  BanIcon,
  MonitorIcon,
  MoreHorizontalIcon,
  PauseIcon,
  PlayIcon,
} from 'lucide-react';
import { useState, type ReactElement } from 'react';

import type {
  RunnerListItem,
  RunnerPatch,
  RunnerSummary,
} from '../../../shared/runners.js';
import { agentsKeys } from '../../api/keys.js';
import { AgLoadError } from '../../components/ag-states.js';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '../../components/ui/alert-dialog.js';
import { Badge } from '../../components/ui/badge.js';
import { Button } from '../../components/ui/button.js';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../../components/ui/dropdown-menu.js';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '../../components/ui/sheet.js';
import { Spinner } from '../../components/ui/spinner.js';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '../../components/ui/tabs.js';
import { useAgentsApi } from '../../hooks/use-agents-api.js';
import { useNotify } from '../../hooks/use-notify.js';
import { useQuotaClock } from '../../hooks/use-quota-expiry.js';
import { RunnerUpgradeRequired, RunnerVersionCell } from './runner-cells.js';
import {
  runnerDraftOf,
  runnerDraftPatch,
  type RunnerDraft,
  type RunnerDraftErrors,
} from './runner-draft.js';
import { osName } from './model.js';
import { RunnerOverview } from './runner-overview.js';
import { RunnerRuns } from './runner-runs.js';
import { RunnerToolsTab } from './runner-tools-tab.js';
import { RunnerWorkspaces } from './runner-workspaces.js';
import { RuntimeStateTag } from './runtime-cells.js';

export function RunnerSheet({
  runner,
  onClose,
  onRevoke,
}: {
  readonly runner: RunnerListItem | null;
  readonly onClose: () => void;
  readonly onRevoke: (runner: RunnerListItem) => void;
}): ReactElement {
  return (
    <Sheet
      open={runner !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <SheetContent
        className='w-full gap-0 data-[side=right]:w-full data-[side=right]:sm:max-w-[640px]'
        data-testid='runner-sheet'
      >
        {runner ? (
          <LoadRunnerDetail
            key={runner.id}
            runner={runner}
            onClose={onClose}
            onRevoke={() => onRevoke(runner)}
          />
        ) : (
          <SheetTitle className='sr-only'>Runtime</SheetTitle>
        )}
      </SheetContent>
    </Sheet>
  );
}

function LoadRunnerDetail({
  runner,
  onClose,
  onRevoke,
}: {
  readonly runner: RunnerListItem;
  readonly onClose: () => void;
  readonly onRevoke: () => void;
}): ReactElement {
  const api = useAgentsApi();
  const { t } = useTranslation();
  const detail = useQuery({
    queryKey: agentsKeys.runner(runner.id),
    queryFn: () => api.runner(runner.id),
  });
  if (detail.isPending || detail.isError)
    return (
      <>
        <SheetHeader>
          <SheetTitle>{runner.name}</SheetTitle>
          <SheetDescription>{t('runtimesPage.description')}</SheetDescription>
        </SheetHeader>
        {detail.isPending ? (
          <div className='p-4'>
            <Spinner />
          </div>
        ) : (
          <AgLoadError
            title={t('runtimes.loadFailed')}
            error={detail.error}
            onRetry={() => void detail.refetch()}
          />
        )}
      </>
    );
  return (
    <RunnerDetail runner={detail.data} onClose={onClose} onRevoke={onRevoke} />
  );
}

type SheetTab = 'overview' | 'tools' | 'workspaces' | 'runs';

function RunnerDetail({
  runner,
  onClose,
  onRevoke,
}: {
  readonly runner: RunnerSummary;
  readonly onClose: () => void;
  readonly onRevoke: () => void;
}): ReactElement {
  const { t } = useTranslation();
  const api = useAgentsApi();
  const notify = useNotify();
  const query = useQueryClient();
  const [tab, setTab] = useState<SheetTab>('overview');
  const [draft, setDraft] = useState<RunnerDraft>(() => runnerDraftOf(runner));
  const [errors, setErrors] = useState<RunnerDraftErrors>({});
  const [sharing, setSharing] = useState<RunnerPatch | null>(null);
  const now = useQuotaClock([
    ...(runner.unavailableModels ?? []).map((m) => m.resetsAt),
    ...(runner.quotaUsage ?? []).map((u) => u.resetsAt),
  ]);
  const marks = (runner.unavailableModels ?? []).filter(
    (m) =>
      m.reason === 'toolQuota' && (!m.resetsAt || Date.parse(m.resetsAt) > now),
  );
  const revoked = runner.status === 'revoked';
  const editable = runner.canManage && !revoked;
  const toolsEditable = !revoked && (runner.canManageTools ?? editable);
  const invalidate = () => {
    void query.invalidateQueries({ queryKey: agentsKeys.runners });
    void query.invalidateQueries({ queryKey: agentsKeys.agents });
  };
  const update = useMutation({
    mutationFn: (patch: RunnerPatch) => api.updateRunner(runner.id, patch),
    onSuccess: (saved) =>
      notify.success(t('runtimes.edit.saved', { name: saved.name })),
    onError: (error) => notify.error(error),
    onSettled: invalidate,
  });
  const pause = useMutation({
    mutationFn: (paused: boolean) => api.updateRunner(runner.id, { paused }),
    onSuccess: (saved) =>
      notify.success(
        t(
          saved.paused
            ? 'runtimesPage.pause.paused'
            : 'runtimesPage.pause.resumed',
          {
            name: saved.name,
          },
        ),
      ),
    onError: (error) => notify.error(error),
    onSettled: invalidate,
  });

  function save(): void {
    const result = runnerDraftPatch(runner, draft);
    if (result.errors) {
      setErrors(result.errors);
      // A wrong limit per tool sits on the tools tab, everything else on the overview.
      setTab(
        result.errors.toolSlots && !result.errors.name && !result.errors.slots
          ? 'tools'
          : 'overview',
      );
      return;
    }
    setErrors({});
    const { patch } = result;
    if (Object.keys(patch).length === 0) return;
    // Sharing with the team lets other people's runs onto it: it asks first.
    if (patch.trust === 'team') setSharing(patch);
    else update.mutate(patch);
  }

  const subtitle = [
    runner.hostname,
    `${osName(runner.os)} ${runner.arch}`,
  ].filter(Boolean);
  return (
    <>
      <SheetHeader className='shrink-0 gap-0 pr-12'>
        <div className='flex items-start gap-3'>
          <span
            aria-hidden='true'
            className='inline-flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted'
          >
            <MonitorIcon className='size-5' />
          </span>
          <div className='min-w-0 flex-1'>
            <div className='flex flex-wrap items-center gap-2'>
              <SheetTitle className='truncate text-lg'>
                {runner.name}
              </SheetTitle>
              <RuntimeStateTag runner={runner} />
              {marks.length ? (
                <Badge
                  variant='secondary'
                  data-size='sm'
                  className='bg-amber-500/10 text-amber-700 dark:text-amber-300'
                >
                  {t('runtimes.quota.marks', { count: marks.length })}
                </Badge>
              ) : null}
            </div>
            <SheetDescription className='flex flex-wrap items-center gap-x-1'>
              <span>{subtitle.join(' · ')}</span>
              {runner.version ? (
                <>
                  <span aria-hidden>·</span>
                  <RunnerVersionCell runner={runner} plain />
                </>
              ) : null}
            </SheetDescription>
          </div>
          <div className='flex shrink-0 items-center gap-1'>
            {editable && (runner.status === 'online' || runner.paused) ? (
              <Button
                type='button'
                variant='outline'
                size='sm'
                disabled={pause.isPending}
                onClick={() => pause.mutate(!runner.paused)}
              >
                {runner.paused ? (
                  <PlayIcon data-icon='inline-start' />
                ) : (
                  <PauseIcon data-icon='inline-start' />
                )}
                <span className='max-sm:sr-only'>
                  {runner.paused
                    ? t('runtimesPage.pause.resume')
                    : t('runtimesPage.pause.button')}
                </span>
              </Button>
            ) : null}
            {toolsEditable && runner.status === 'online' ? (
              <DropdownMenu>
                <DropdownMenuTrigger
                  render={
                    <Button
                      variant='ghost'
                      size='icon-sm'
                      aria-label={t('runtimesPage.sheet.more')}
                    />
                  }
                >
                  <MoreHorizontalIcon />
                </DropdownMenuTrigger>
                <DropdownMenuContent align='end' className='w-auto min-w-40'>
                  <DropdownMenuItem
                    disabled={update.isPending}
                    onClick={() => update.mutate({ redetectTools: true })}
                  >
                    {t('runtimesPage.sheet.redetect')}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : null}
          </div>
        </div>
      </SheetHeader>
      <Tabs
        value={tab}
        onValueChange={(value) => setTab(value as SheetTab)}
        className='min-h-0 flex-1 gap-0'
      >
        <div className='shrink-0 overflow-x-auto border-b px-4'>
          <TabsList variant='line' className='w-max'>
            <TabsTrigger value='overview'>
              {t('runtimesPage.sheet.tabs.overview')}
            </TabsTrigger>
            <TabsTrigger value='tools'>
              {t('runtimesPage.sheet.tabs.tools')}
            </TabsTrigger>
            <TabsTrigger value='workspaces'>
              {t('runtimesPage.sheet.tabs.workspaces')}{' '}
              <span aria-hidden className='text-xs text-muted-foreground'>
                {runner.workspaceUsage?.count ?? 0}
              </span>
            </TabsTrigger>
            <TabsTrigger value='runs'>
              {t('runtimesPage.sheet.tabs.runs')}{' '}
              <span aria-hidden className='text-xs text-muted-foreground'>
                {runner.recentRunsCount}
              </span>
            </TabsTrigger>
          </TabsList>
        </div>
        <TabsContent
          keepMounted
          value='overview'
          className='min-h-0 space-y-4 overflow-y-auto p-4'
        >
          {runner.status === 'upgrade_required' ? (
            <RunnerUpgradeRequired runner={runner} />
          ) : null}
          {!runner.canManage && !runner.canManageTools ? (
            <p className='text-sm text-muted-foreground'>
              {t('runtimes.detail.readOnly')}
            </p>
          ) : null}
          <RunnerOverview
            runner={runner}
            draft={draft}
            errors={errors}
            editable={editable}
            onChange={setDraft}
          />
        </TabsContent>
        <TabsContent
          keepMounted
          value='tools'
          className='min-h-0 overflow-y-auto p-4'
        >
          <RunnerToolsTab
            runner={runner}
            draft={draft}
            invalid={errors.toolSlots === true}
            editable={editable}
            now={now}
            onChange={setDraft}
          />
        </TabsContent>
        <TabsContent value='workspaces' className='min-h-0 overflow-y-auto p-4'>
          <RunnerWorkspaces runner={runner} />
        </TabsContent>
        <TabsContent value='runs' className='min-h-0 overflow-y-auto p-4'>
          <RunnerRuns runnerId={runner.id} onNavigate={onClose} />
        </TabsContent>
      </Tabs>
      {(editable || toolsEditable || runner.canRevoke) && !revoked ? (
        <div
          data-fixed-sheet-footer
          className='flex shrink-0 items-center justify-between gap-2 border-t bg-background p-4'
        >
          {runner.canRevoke ? (
            <Button
              type='button'
              variant='ghost'
              className='text-destructive hover:text-destructive'
              onClick={onRevoke}
            >
              <BanIcon data-icon='inline-start' />
              {t('runtimesPage.sheet.revoke')}
            </Button>
          ) : (
            <span />
          )}
          {editable || toolsEditable ? (
            <Button type='button' disabled={update.isPending} onClick={save}>
              {update.isPending ? <Spinner /> : null}
              {t('runtimesPage.sheet.save')}
            </Button>
          ) : null}
        </div>
      ) : null}
      <AlertDialog
        open={sharing !== null}
        onOpenChange={(open) => {
          if (!open) setSharing(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {t('runtimes.share.title', { name: runner.name })}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {t('runtimes.share.description')}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('actions.cancel')}</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (sharing) update.mutate(sharing);
                setSharing(null);
              }}
            >
              {t('runtimes.share.confirm')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
