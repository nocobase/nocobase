import { useToaster } from '@nocobase/app-client';
import { useQueryClient } from '@tanstack/react-query';
import { cn } from 'cn';
import { Check, Ellipsis, Trash2, Upload } from 'lucide-react';
import { useState, type ReactElement } from 'react';

import { Badge } from '#components/ui/badge';
import { Button } from '#components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogTitle,
} from '#components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '#components/ui/dropdown-menu';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '#components/ui/sheet';
import { useFlowAccess } from '#hooks/use-flow-access';
import { useManagementApi } from '#hooks/use-management-api';
import { errorMessage } from '#lib/errors';
import { formatTime } from '#lib/format';
import { useApprovalFlowsTranslation } from '#lib/i18n';
import type { ApprovalVersionView } from '../../../shared/management-views.js';
import { versionStatusLabel } from '../../designer/version-status.js';

export interface VersionHistoryDrawerProps {
  readonly flowKey: string;
  readonly versions: readonly ApprovalVersionView[];
  readonly versionNo: number;
  readonly approvalEnabled: boolean;
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly onView: (no: number) => void;
  /** Asks whether to use the version. */
  readonly onActivate: (version: ApprovalVersionView) => void;
}

export function VersionHistoryDrawer({
  flowKey,
  versions,
  versionNo,
  approvalEnabled,
  open,
  onOpenChange,
  onView,
  onActivate,
}: VersionHistoryDrawerProps): ReactElement {
  const { t, i18n } = useApprovalFlowsTranslation();
  const api = useManagementApi();
  const access = useFlowAccess();
  const toaster = useToaster();
  const queryClient = useQueryClient();
  const [remove, setRemove] = useState<number>();
  const [busy, setBusy] = useState(false);

  const sorted = [...versions].sort((a, b) => b.no - a.no);

  const run = async (work: () => Promise<void | number>): Promise<void> => {
    setBusy(true);
    try {
      const nextVersion = await work();
      await queryClient.invalidateQueries({ queryKey: ['approvalFlows'] });
      if (nextVersion !== undefined) {
        onOpenChange(false);
        onView(nextVersion);
      }
    } catch (error) {
      toaster.show({ type: 'error', title: errorMessage(t, error) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent
          side='right'
          className='flex w-full flex-col gap-0 p-0 data-[side=right]:w-full data-[side=right]:sm:max-w-xl'
        >
          <SheetHeader className='border-b px-5 py-4 pr-12'>
            <SheetTitle>{t('admin.versionPage.versions.history')}</SheetTitle>
          </SheetHeader>
          <ol className='min-h-0 flex-1 divide-y overflow-y-auto'>
            {sorted.map((version) => {
              const viewing = version.no === versionNo;
              const status = versionStatusLabel(t, version, approvalEnabled);
              const meta = [
                version.createdAt &&
                  formatTime(version.createdAt, i18n.language).text,
                version.inFlight > 0 &&
                  t('admin.designer.inFlight', { count: version.inFlight }),
              ]
                .filter(Boolean)
                .join(t('center.flow.separator'));
              const canActivate =
                access.publish &&
                (!version.current || version.state === 'pendingActivation');
              const deleteReason = version.referenced
                ? t('center.errors.HAS_DOCUMENTS')
                : version.current
                  ? t('admin.versionPage.versions.deleteCurrent')
                  : undefined;
              const hasMenu = canActivate || access.remove;

              return (
                <li
                  key={version.id}
                  aria-current={viewing || undefined}
                  className={cn(
                    'flex items-start justify-between gap-3 px-5 py-4',
                    viewing && 'bg-accent/40',
                  )}
                >
                  <div className='min-w-0 space-y-1.5'>
                    <div className='flex flex-wrap items-center gap-2'>
                      <span
                        className='font-semibold tabular-nums'
                        title={t('admin.designerView.revision', {
                          revision: version.revision,
                        })}
                      >
                        V{version.no}
                      </span>
                      {version.current ? (
                        <Badge
                          variant='secondary'
                          className={
                            approvalEnabled
                              ? 'bg-(--status-success-background) text-(--status-success)'
                              : undefined
                          }
                        >
                          {status.label}
                        </Badge>
                      ) : (
                        <span className='text-xs text-muted-foreground'>
                          {status.label}
                        </span>
                      )}
                      {version.origin?.unresolvedConflicts === true ? (
                        <Badge variant='outline' className='text-destructive'>
                          {t('admin.review.conflictBadge')}
                        </Badge>
                      ) : null}
                    </div>
                    {version.message ? (
                      <p className='break-words text-sm'>{version.message}</p>
                    ) : null}
                    {version.sameDefinitionAs !== undefined ? (
                      <p className='text-xs break-words text-muted-foreground'>
                        {t('admin.environmentPeople.samePeople', {
                          no: version.sameDefinitionAs,
                        })}
                      </p>
                    ) : null}
                    {meta ? (
                      <p className='text-xs leading-relaxed break-words text-muted-foreground'>
                        {meta}
                      </p>
                    ) : null}
                  </div>
                  <div className='flex shrink-0 items-center gap-1'>
                    {viewing ? (
                      <span className='inline-flex h-7 items-center gap-1 px-1 text-xs text-muted-foreground'>
                        <Check className='size-3.5' aria-hidden />
                        {t('admin.versionPage.versions.viewing')}
                      </span>
                    ) : (
                      <Button
                        size='sm'
                        variant='outline'
                        onClick={() => {
                          onOpenChange(false);
                          onView(version.no);
                        }}
                      >
                        {t('admin.versionPage.versions.view')}
                      </Button>
                    )}
                    {hasMenu ? (
                      <DropdownMenu>
                        <DropdownMenuTrigger
                          render={
                            <Button
                              variant='ghost'
                              size='icon-sm'
                              aria-label={t(
                                'admin.versionPage.versions.actionsOf',
                                { no: version.no },
                              )}
                            />
                          }
                        >
                          <Ellipsis aria-hidden />
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align='end' className='w-52'>
                          {canActivate ? (
                            <DropdownMenuItem
                              disabled={busy}
                              onClick={() => onActivate(version)}
                            >
                              <Upload aria-hidden />
                              {t('admin.versionPage.versions.activate')}
                            </DropdownMenuItem>
                          ) : null}
                          {access.remove ? (
                            <>
                              {canActivate ? <DropdownMenuSeparator /> : null}
                              <DropdownMenuItem
                                variant='destructive'
                                aria-describedby={
                                  deleteReason
                                    ? `community-delete-reason-${version.id}`
                                    : undefined
                                }
                                disabled={busy || Boolean(deleteReason)}
                                onClick={() => setRemove(version.no)}
                              >
                                <Trash2 aria-hidden />
                                {t('admin.versionPage.versions.remove')}
                              </DropdownMenuItem>
                              {deleteReason ? (
                                <p
                                  id={`community-delete-reason-${version.id}`}
                                  className='px-2 pb-1.5 text-xs leading-relaxed text-muted-foreground'
                                >
                                  {deleteReason}
                                </p>
                              ) : null}
                            </>
                          ) : null}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ol>
        </SheetContent>
      </Sheet>
      <Dialog
        open={remove !== undefined}
        onOpenChange={(next) => {
          if (!next) setRemove(undefined);
        }}
      >
        <DialogContent>
          <DialogTitle>
            {t('admin.versionPage.versions.remove')} V{remove}
          </DialogTitle>
          <DialogFooter>
            <Button variant='outline' onClick={() => setRemove(undefined)}>
              {t('center.dialog.cancel')}
            </Button>
            <Button
              variant='destructive'
              disabled={busy}
              onClick={() =>
                void run(async () => {
                  if (remove === undefined) return;
                  await api.deleteVersion(flowKey, remove);
                  setRemove(undefined);
                  const other = sorted.find((v) => v.no !== remove);
                  if (versionNo === remove && other) return other.no;
                })
              }
            >
              {t('admin.versionPage.versions.remove')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
