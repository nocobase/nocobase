import { LoaderCircleIcon, LockIcon } from 'lucide-react';
import { Fragment, type ReactElement } from 'react';

import type {
  NotificationPreferenceChannel,
  NotificationPreferenceKind,
  NotificationPreferencesView,
} from '@nocobase/notification/shared';
import { Switch } from '../components/ui/switch.js';
import { type Translate, type ResolveText } from '../text.js';
import {
  inboxFirst,
  useMediaQuery,
  useNotificationChannelTypePresentation,
  type NotificationChannelTypePresentation,
} from './channel-types.js';
import type { PreferenceState } from './use-notification-preferences.js';

interface Column extends NotificationChannelTypePresentation {
  /** A line under the column's name, such as the account email. */
  readonly note?: string;
}

interface CellProps {
  readonly kind: NotificationPreferenceKind;
  readonly column: Column;
  readonly saving: ReadonlySet<string>;
  readonly toggle: PreferenceState['toggle'];
  readonly t: Translate;
  readonly text: ResolveText;
}

/** One kind's choice on one channel type: a switch saved on its own, "Always sent", or nothing to choose. */
function PreferenceCell({
  kind,
  column,
  saving,
  toggle,
  t,
  text,
}: CellProps): ReactElement {
  const channel: NotificationPreferenceChannel | undefined = kind.channels.find(
    (item) => item.type === column.type,
  );
  if (!channel)
    return (
      <span className='text-muted-foreground'>
        <span aria-hidden>—</span>
        <span className='sr-only'>{t('preferences.notSent')}</span>
      </span>
    );
  if (!channel.adjustable)
    return (
      <span className='inline-flex items-center gap-1 text-xs text-muted-foreground'>
        <LockIcon aria-hidden className='size-3' />
        {t('preferences.required')}
      </span>
    );
  const busy = saving.has(`${kind.id}:${column.type}`);
  return (
    <span className='inline-flex items-center gap-1.5'>
      <Switch
        aria-label={`${text(kind.name)} · ${column.title}`}
        aria-busy={busy || undefined}
        checked={channel.enabled}
        disabled={busy}
        onCheckedChange={(checked) => toggle(kind.id, column.type, checked)}
      />
      {/* The spinner's place is kept, so switches stay in line while one saves. */}
      <LoaderCircleIcon
        aria-hidden
        className={
          busy
            ? 'size-3 animate-spin text-muted-foreground'
            : 'invisible size-3'
        }
      />
    </span>
  );
}

function ColumnName({ column }: { readonly column: Column }): ReactElement {
  const { Icon, title, note, display } = column;
  const Note = display?.PreferenceNote;
  return (
    <span className='inline-flex max-w-full flex-col items-center'>
      <span className='inline-flex items-center gap-1.5 font-medium text-foreground'>
        {Icon ? <Icon aria-hidden className='size-4' /> : null}
        {title}
      </span>
      {note ? (
        <small className='block max-w-48 truncate font-normal' title={note}>
          {note}
        </small>
      ) : null}
      {Note ? (
        <small className='block font-normal'>
          <Note />
        </small>
      ) : null}
    </span>
  );
}

/**
 * The person's choices per notification kind, one switch per channel type a kind can use, grouped by category. Each
 * switch saves on its own; on a narrow screen each kind becomes a card. Applications can replace this table
 * independently of contributed sections.
 */
export function NotificationPreferenceTable({
  view,
  saving,
  toggle,
  t,
  text,
}: Pick<PreferenceState, 'saving' | 'toggle'> & {
  view: NotificationPreferencesView;
  t: Translate;
  text: ResolveText;
}): ReactElement {
  const present = useNotificationChannelTypePresentation();
  const narrow = useMediaQuery('(max-width: 639px)');
  // Only the channel types a kind uses get a column, so a configured channel nothing sends on adds none.
  const columns: Column[] = inboxFirst(view.channelTypes)
    .filter((type) =>
      view.kinds.some((kind) =>
        kind.channels.some((item) => item.type === type),
      ),
    )
    .map((type) => ({
      ...present(type),
      note: type === 'email' ? view.email : undefined,
    }));
  // In order of first appearance, each named as its first kind names it.
  const categories = new Map<string, NotificationPreferenceKind['category']>();
  for (const kind of view.kinds)
    if (!categories.has(kind.categoryKey))
      categories.set(kind.categoryKey, kind.category);
  const groups = [...categories].map(([key, category]) => ({
    key,
    label: text(category),
    kinds: view.kinds.filter((kind) => kind.categoryKey === key),
  }));
  const anyRequired = view.kinds.some((kind) =>
    kind.channels.some((channel) => !channel.adjustable),
  );
  const cell = { saving, toggle, t, text };
  const kindName = (kind: NotificationPreferenceKind) => (
    <>
      <span className='font-medium'>{text(kind.name)}</span>
      {kind.trigger && (
        <span className='mt-0.5 block text-xs font-normal text-muted-foreground'>
          {text(kind.trigger)}
        </span>
      )}
    </>
  );
  return (
    <section
      aria-labelledby='notification-preferences-title'
      className='overflow-hidden rounded-xl border bg-card text-sm text-card-foreground'
    >
      <header className='space-y-0.5 border-b px-4 py-3'>
        <h2
          id='notification-preferences-title'
          className='text-base font-semibold'
        >
          {t('preferences.tableTitle')}
        </h2>
        {view.kinds.length ? (
          <p className='text-xs text-muted-foreground'>
            {t('preferences.tableDescription')}
          </p>
        ) : null}
      </header>
      {!view.kinds.length ? (
        <div role='status' className='space-y-1 px-4 py-8 text-center'>
          <p className='font-medium'>{t('preferences.empty')}</p>
          <p className='text-muted-foreground'>{t('preferences.emptyHint')}</p>
        </div>
      ) : narrow ? (
        <div className='divide-y'>
          {groups.map((group) => (
            <Fragment key={group.key}>
              <h3 className='bg-muted/40 px-4 py-1.5 text-xs font-medium text-muted-foreground'>
                {group.label}
              </h3>
              {group.kinds.map((kind) => (
                <div key={kind.id} className='space-y-2 px-4 py-3'>
                  <p>{kindName(kind)}</p>
                  <ul className='space-y-2'>
                    {columns
                      .filter((column) =>
                        kind.channels.some((item) => item.type === column.type),
                      )
                      .map((column) => (
                        <li
                          key={column.type}
                          className='flex items-center justify-between gap-3'
                        >
                          <span className='inline-flex min-w-0 items-center gap-1.5 text-muted-foreground'>
                            {column.Icon ? (
                              <column.Icon
                                aria-hidden
                                className='size-4 shrink-0'
                              />
                            ) : null}
                            <span className='truncate'>{column.title}</span>
                          </span>
                          <PreferenceCell
                            kind={kind}
                            column={column}
                            {...cell}
                          />
                        </li>
                      ))}
                  </ul>
                </div>
              ))}
            </Fragment>
          ))}
        </div>
      ) : (
        <div className='overflow-x-auto'>
          <table className='w-full'>
            {/* A plain table, for its row and group headings; its column headings carry the table primitive's slots, so they take the shared heading style. */}
            <thead data-slot='table-header' className='bg-hover'>
              <tr className='border-b'>
                <th
                  scope='col'
                  data-slot='table-head'
                  className='h-12 px-3 text-left font-semibold text-foreground'
                >
                  {t('preferences.notification')}
                </th>
                {columns.map((column) => (
                  <th
                    key={column.type}
                    scope='col'
                    data-slot='table-head'
                    className='h-12 px-3 text-center font-semibold text-foreground'
                  >
                    <ColumnName column={column} />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {groups.map((group) => (
                <Fragment key={group.key}>
                  <tr className='border-b bg-muted/40'>
                    <th
                      scope='rowgroup'
                      colSpan={columns.length + 1}
                      className='px-3 py-1.5 text-left text-xs font-medium text-muted-foreground'
                    >
                      {group.label}
                    </th>
                  </tr>
                  {group.kinds.map((kind) => (
                    <tr key={kind.id} className='border-b last:border-b-0'>
                      <th
                        scope='row'
                        className='px-3 py-3 text-left font-normal'
                      >
                        {kindName(kind)}
                      </th>
                      {columns.map((column) => (
                        <td key={column.type} className='px-3 py-3 text-center'>
                          <PreferenceCell
                            kind={kind}
                            column={column}
                            {...cell}
                          />
                        </td>
                      ))}
                    </tr>
                  ))}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {view.kinds.length && anyRequired ? (
        <p className='border-t px-4 py-3 text-xs text-muted-foreground'>
          {t('preferences.requiredHint')}
        </p>
      ) : null}
    </section>
  );
}
