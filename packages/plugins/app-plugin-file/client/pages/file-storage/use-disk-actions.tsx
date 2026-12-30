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

/** An entry of a disk's menu; `name` is its label as text. */
export interface DiskAction extends RowAction {
  readonly name: string;
}

/** What can be done with the disks, and the dialogs that do it. */
export interface FileStorageDiskActions {
  readonly add: () => void;
  readonly edit: (disk: StorageDisk) => void;
  /** The entries of a disk's menu; none for someone who may not configure disks. */
  readonly menu: (disk: StorageDisk) => readonly DiskAction[];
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

/** Disks that can never be deleted here, so the action is left out instead of always being disabled. */
const NEVER_DELETABLE: ReadonlySet<string | null> = new Set([
  'builtin',
  'code',
  'deployment',
]);

function diskMenu(
  disk: StorageDisk,
  view: FileStorageView,
  open: (dialog: OpenDialog) => void,
  t: Translate,
  locale: string,
): DiskAction[] {
  const { management } = disk;
  const action = (
    kind: Exclude<OpenDialog['kind'], 'add'>,
    icon: ReactNode,
    refusal: string | null,
  ): DiskAction => {
    const name = t(`storage.actions.${kind}`);
    return {
      key: kind,
      name,
      label: (
        <>
          {icon}
          {name}
        </>
      ),
      disabled: refusal !== null,
      disabledReason:
        refusal === null
          ? undefined
          : refusalText(refusal, management.references, t, locale),
      destructive: kind === 'delete',
      onClick: () => open({ kind, disk: disk.name }),
    };
  };
  const actions: DiskAction[] = [];
  // The application's code opens the disk, so it can never be changed here.
  if (management.readonlyReason !== 'code')
    actions.push(
      action('edit', <Pencil aria-hidden='true' />, management.readonlyReason),
    );
  if (!disk.isDefault)
    actions.push(
      action(
        'default',
        <Star aria-hidden='true' />,
        defaultRefusal(disk, view),
      ),
    );
  if (management.restorable)
    actions.push(
      action(
        'restore',
        <RotateCcw aria-hidden='true' />,
        disk.isDefault &&
          management.restoredVisibility === 'public' &&
          disk.visibility !== 'public'
          ? 'restorePublic'
          : null,
      ),
    );
  if (!NEVER_DELETABLE.has(management.deleteRefusal))
    actions.push(
      action('delete', <Trash2 aria-hidden='true' />, management.deleteRefusal),
    );
  return actions;
}

function defaultRefusal(
  disk: StorageDisk,
  view: FileStorageView,
): string | null {
  const { defaultWritable, readonlyReason } = view.configuration;
  if (!defaultWritable) return readonlyReason ?? 'notWritable';
  if (disk.visibility !== 'private') return 'notPrivate';
  if (!disk.complete) return 'notConfigured';
  // Only for someone who can check it again; for anyone else the server checks it when it is chosen.
  if (view.canCheck && disk.lastCheck?.ok === false) return 'checkFailed';
  return null;
}
