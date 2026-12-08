import { LockIcon } from 'lucide-react';
import { Fragment, type ReactElement } from 'react';

import type {
  NotificationPreferenceKind,
  NotificationPreferencesView,
} from '../../shared/preferences.js';
import { Switch } from '../components/ui/switch.js';
import { type Translate, type ResolveText } from '../text.js';

import type { PreferenceState } from './use-notification-preferences.js';

const textKey = (value: NotificationPreferenceKind['category']): string =>
  typeof value === 'string' ? value : `${value.ns}:${value.key}`;

/** Per-kind channel controls. Applications can replace this table independently of contributed sections. */
export function NotificationPreferenceTable({
  view,
  saving,
  error,
  toggle,
  t,
  text,
}: Pick<PreferenceState, 'saving' | 'error' | 'toggle'> & {
  view: NotificationPreferencesView;
  t: Translate;
  text: ResolveText;
}): ReactElement {
  const columns = [
    ...view.channelTypes.filter((type) => type === 'in-app'),
    ...view.channelTypes.filter((type) => type !== 'in-app'),
  ];
  const groups = [
    ...new Map(
      view.kinds.map((kind) => [textKey(kind.category), kind.category]),
    ),
  ].map(([key, category]) => ({
    key,
    label: text(category),
    kinds: view.kinds.filter((kind) => textKey(kind.category) === key),
  }));
  const columnName = (type: string) =>
    t(`channelTypes.${type}`, { defaultValue: type });
  return (
    <section className='space-y-2'>
      <div className='overflow-x-auto rounded-lg border'>
        <table className='w-full text-sm'>
          <thead className='text-xs text-muted-foreground'>
            <tr className='border-b'>
              <th className='px-3 py-2 text-left font-medium'>
                {t('preferences.notification')}
              </th>
              {columns.map((type) => (
                <th key={type} className='px-3 py-2 text-center font-medium'>
                  {columnName(type)}
                  {type === 'email' && view.email && (
                    <small className='block font-normal'>{view.email}</small>
                  )}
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
                    <th scope='row' className='px-3 py-2 text-left font-normal'>
                      <span className='font-medium'>{text(kind.name)}</span>
                      {kind.trigger && (
                        <p className='mt-0.5 text-xs text-muted-foreground'>
                          {text(kind.trigger)}
                        </p>
                      )}
                    </th>
                    {columns.map((type) => {
                      const channel = kind.channels.find(
                        (item) => item.type === type,
                      );
                      const label = `${text(kind.name)} · ${columnName(type)}`;
                      return (
                        <td key={type} className='px-3 py-2 text-center'>
                          {!channel ? (
                            <span className='text-muted-foreground'>—</span>
                          ) : channel.adjustable ? (
                            <Switch
                              aria-label={label}
                              checked={channel.enabled}
                              disabled={saving !== null}
                              onCheckedChange={(checked) =>
                                toggle(kind.id, type, checked)
                              }
                            />
                          ) : (
                            <span
                              className='inline-flex items-center gap-1 text-xs text-muted-foreground'
                              title={t('preferences.required')}
                            >
                              <LockIcon aria-hidden className='size-3' />
                              <span>{t('preferences.required')}</span>
                            </span>
                          )}
                          {error?.id === `${kind.id}:${type}` && (
                            <p
                              role='alert'
                              className='mt-1 text-xs text-destructive'
                            >
                              {error.message}
                            </p>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>
      <p className='text-xs text-muted-foreground'>
        {[
          t('preferences.requiredHint'),
          columns.includes('email') ? t('preferences.emailHint') : null,
          columns.includes('web-push') ? t('preferences.pushHint') : null,
        ]
          .filter(Boolean)
          .join(' ')}
      </p>
    </section>
  );
}
