import {
  BellIcon,
  InboxIcon,
  MailIcon,
  MessageSquareIcon,
  SmartphoneIcon,
} from 'lucide-react';
import { useSyncExternalStore, type ComponentType } from 'react';

import {
  useNotificationChannelTypes,
  type NotificationChannelTypeDisplay,
} from '../extensions.js';
import { useNotificationText } from '../text.js';

type Icon = ComponentType<{ readonly className?: string }>;

/** Icons of the message types the notification runtime knows, used when no plugin registered a display for one. */
const BUILT_IN_ICONS: Readonly<Record<string, Icon>> = {
  'in-app': InboxIcon,
  email: MailIcon,
  'web-push': BellIcon,
  sms: SmartphoneIcon,
  im: MessageSquareIcon,
};

/** How the personal notification page names a channel type and what it shows for it. */
export interface NotificationChannelTypePresentation {
  readonly type: string;
  readonly title: string;
  readonly Icon?: Icon;
  /** What the type's plugin registered, when it did. */
  readonly display?: NotificationChannelTypeDisplay;
}

/** Names and icons of channel types: a registered display first, then the plugin's own names and icons. */
export function useNotificationChannelTypePresentation(): (
  type: string,
) => NotificationChannelTypePresentation {
  const types = useNotificationChannelTypes();
  const { t, text } = useNotificationText();
  return (type) => {
    const display = types.get(type);
    return {
      type,
      display,
      title: display
        ? text(display.title)
        : t(`channelTypes.${type}`, { defaultValue: type }),
      Icon: display?.icon ?? BUILT_IN_ICONS[type],
    };
  };
}

/** `types` with the inbox first, the rest in the order given. */
export function inboxFirst(types: readonly string[]): string[] {
  return [
    ...types.filter((type) => type === 'in-app'),
    ...types.filter((type) => type !== 'in-app'),
  ];
}

/** Whether `query` matches, following changes; false where there is no `matchMedia`. */
export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      if (typeof window === 'undefined' || !window.matchMedia) return () => {};
      const list = window.matchMedia(query);
      list.addEventListener('change', onChange);
      return () => list.removeEventListener('change', onChange);
    },
    () =>
      typeof window !== 'undefined' && !!window.matchMedia
        ? window.matchMedia(query).matches
        : false,
    () => false,
  );
}
