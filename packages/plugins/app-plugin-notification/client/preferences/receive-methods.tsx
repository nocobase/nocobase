import type { ReactElement, ReactNode } from 'react';

import type { NotificationPreferencesView } from '@nocobase/notification/shared';
import { useNotificationText } from '../text.js';
import {
  inboxFirst,
  useNotificationChannelTypePresentation,
} from './channel-types.js';
import { NotificationMethodStatus } from './method-status.js';

/**
 * Where the person can be reached, one tile per channel type an enabled channel reaches them on: the inbox, their
 * account email, and what other plugins report through their display's `PreferenceStatus`, such as push devices.
 */
export function NotificationReceiveMethods({
  view,
}: {
  readonly view: NotificationPreferencesView;
}): ReactElement | null {
  const { t } = useNotificationText();
  const present = useNotificationChannelTypePresentation();
  const tiles = inboxFirst(view.channelTypes).flatMap((type) => {
    const presentation = present(type);
    const Status = presentation.display?.PreferenceStatus;
    const body: ReactNode =
      type === 'in-app' ? (
        <NotificationMethodStatus
          value={t('preferences.methods.inApp')}
          detail={t('preferences.methods.inAppDetail')}
        />
      ) : type === 'email' ? (
        <NotificationMethodStatus
          value={view.email || t('preferences.methods.noEmail')}
          tone={view.email ? 'default' : 'muted'}
          detail={t('preferences.methods.emailDetail')}
        />
      ) : Status ? (
        <Status />
      ) : null;
    return body ? [{ presentation, body }] : [];
  });
  if (!tiles.length) return null;
  return (
    <ul
      aria-label={t('preferences.methods.title')}
      className='grid grid-cols-[repeat(auto-fit,minmax(12rem,1fr))] gap-3'
    >
      {tiles.map(({ presentation: { type, title, Icon }, body }) => (
        <li
          key={type}
          className='min-w-0 rounded-xl border bg-card px-4 py-3 text-sm text-card-foreground'
        >
          <div className='flex items-center justify-between gap-2 text-xs text-muted-foreground'>
            <span>{title}</span>
            {Icon ? <Icon aria-hidden className='size-4' /> : null}
          </div>
          {body}
        </li>
      ))}
    </ul>
  );
}
