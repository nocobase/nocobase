import { useToaster } from '@nocobase/app-client';
import { Pencil, RotateCcw, Star, Trash2 } from 'lucide-react';
import { useState, type ReactElement, type ReactNode } from 'react';

import type { DiskChange } from '../../../shared/storage.js';
import type { RowAction } from '../../components/row-actions.js';
import {
  ConfirmDiskDialog,
  type ConfirmedDiskAction,
} from './confirm-disk-dialog.js';
import type { FileStorageView, StorageDisk } from './data.js';
import { DiskFormDialog } from './disk-form-dialog.js';
import { refusalText, type Translate } from './disk-text.js';

type OpenDialog =
  | { readonly kind: 'add' }
  | { readonly kind: 'edit' | ConfirmedDiskAction; readonly disk: string };

/** What can be done with the disks, and the dialogs that do it. */
export interface FileStorageDiskActions {
  readonly add: () => void;
  readonly edit: (disk: StorageDisk) => void;
  /** The entries of a disk's menu; none for someone who may not configure disks. */
  readonly menu: (disk: StorageDisk) => readonly RowAction[];
  /** Render once. */
  readonly dialogs: ReactElement | null;
}

export function useDiskActions({
  view,
  reload,
  onDeleted,
  t,
  locale,
}: {
  readonly view: FileStorageView | undefined;
  readonly reload?: () => void;
  readonly onDeleted?: () => void;
  readonly t: Translate;
  readonly locale: string;
}): FileStorageDiskActions {
  const toaster = useToaster();
  const [open, setOpen] = useState<OpenDialog>();
  const close = () => setOpen(undefined);
  const done = (title: string, change?: DiskChange) => {
    close();
    const later = change && change.takesEffect !== 'now';
    toaster.show({
      type: later ? 'warning' : 'success',
      title,
      ...(later && {
        description: t(
          change.takesEffect === 'shadowed'
            ? 'storage.saved.shadowed'
            : 'storage.saved.later',
        ),
      }),
    });
    reload?.();
  };
  const disk =
    open && open.kind !== 'add'
      ? view?.disks.find((item) => item.name === open.disk)
      : undefined;
  let dialogs: ReactElement | null = null;
  if (view && open && (open.kind === 'add' || (open.kind === 'edit' && disk)))
    dialogs = (
      <DiskFormDialog
        disk={disk}
        view={view}
        onClose={close}
        onSaved={(change) =>
          done(
            t(disk ? 'storage.saved.updated' : 'storage.saved.added', {
              disk: change.disk,
            }),
            change,
          )
        }
        onOutdated={() => reload?.()}
        t={t}
        locale={locale}
      />
    );
  else if (view && disk && open && open.kind !== 'add' && open.kind !== 'edit')
    dialogs = (
      <ConfirmDiskDialog
        key={`${open.kind}:${disk.name}`}
        action={open.kind}
        disk={disk}
        view={view}
        onClose={close}
        onDone={(change) => {
          done(t(`storage.saved.${open.kind}`, { disk: disk.name }), change);
          if (open.kind === 'delete') onDeleted?.();
        }}
        onOutdated={() => reload?.()}
        t={t}
        locale={locale}
      />
    );
  return {
    add: () => setOpen({ kind: 'add' }),
    edit: (item) => setOpen({ kind: 'edit', disk: item.name }),
    menu: (item) =>
      view?.configuration.canConfigure
        ? diskMenu(item, view, setOpen, t, locale)
        : [],
    dialogs,
  };
}

function diskMenu(
  disk: StorageDisk,
  view: FileStorageView,
  open: (dialog: OpenDialog) => void,
  t: Translate,
  locale: string,
): RowAction[] {
  const { management } = disk;
  const reason = (code: string | null) =>
    code === null
      ? undefined
      : refusalText(code, management.references, t, locale);
  const action = (
    kind: Exclude<OpenDialog['kind'], 'add'>,
    icon: ReactNode,
    refusal: string | undefined,
  ): RowAction => ({
    key: kind,
    label: (
      <>
        {icon}
        <span className='grid'>
          {t(`storage.actions.${kind}`)}
          {refusal ? (
            <span className='max-w-56 text-xs whitespace-normal'>
              {refusal}
            </span>
          ) : null}
        </span>
      </>
    ),
    disabled: refusal !== undefined,
    destructive: kind === 'delete',
    onClick: () => open({ kind, disk: disk.name }),
  });
  const defaultRefusal = !view.configuration.defaultWritable
    ? (view.configuration.readonlyReason ?? 'notWritable')
    : disk.visibility !== 'private'
      ? 'notPrivate'
      : disk.complete
        ? null
        : 'notConfigured';
  return [
    action(
      'edit',
      <Pencil aria-hidden='true' />,
      reason(management.readonlyReason),
    ),
    ...(disk.isDefault
      ? []
      : [
          action(
            'default',
            <Star aria-hidden='true' />,
            reason(defaultRefusal),
          ),
        ]),
    ...(management.restorable
      ? [action('restore', <RotateCcw aria-hidden='true' />, undefined)]
      : []),
    action(
      'delete',
      <Trash2 aria-hidden='true' />,
      reason(management.deleteRefusal),
    ),
  ];
}
