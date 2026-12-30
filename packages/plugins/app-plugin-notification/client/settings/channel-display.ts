import {
  BellIcon,
  InboxIcon,
  MailIcon,
  MegaphoneIcon,
  MessageSquareIcon,
  SmartphoneIcon,
  type LucideIcon,
} from 'lucide-react';
import type { ComponentType } from 'react';

import type { NotificationTemplateText } from '@nocobase/notification/shared';
import { useNotificationChannelTypes } from '../extensions.js';
import { useNotificationText } from '../text.js';

/** The message families, in the order the settings page lists them. */
export const CHANNEL_FAMILIES = [
  'in-app',
  'email',
  'web-push',
  'im',
  'sms',
] as const;

const FAMILY_ICONS: Readonly<Record<string, LucideIcon>> = {
  'in-app': InboxIcon,
  email: MailIcon,
  'web-push': BellIcon,
  im: MessageSquareIcon,
  sms: SmartphoneIcon,
};

/** A channel type as the server describes it: its configured type, its message family and its own name. */
export interface ChannelTypeLike {
  readonly type: string;
  readonly channelType: string;
  readonly typeLabel?: NotificationTemplateText;
}

/**
 * Names and icons of channel types and message families in the page's language. A type a plugin registered a client
 * display for uses it; a family's own type, such as `sms`, takes the family's name; an email service, such as `smtp`,
 * reads "Email · SMTP"; any other type takes the name the server gave it. A family this plugin has no name for takes the
 * one its plugin registered, on the client or, for one of `channels`, on the server.
 */
export function useChannelTypeDisplay(
  channels: readonly ChannelTypeLike[] = [],
): {
  readonly familyName: (family: string) => string;
  readonly typeName: (channel: ChannelTypeLike) => string;
  readonly icon: (
    channel: Pick<ChannelTypeLike, 'type' | 'channelType'>,
  ) => ComponentType<{ readonly className?: string }>;
} {
  const { t, text } = useNotificationText();
  const displays = useNotificationChannelTypes();
  const familyName = (
    family: string,
    label: NotificationTemplateText | undefined = channels.find(
      ({ type, channelType }) => type === family && channelType === family,
    )?.typeLabel,
  ): string => {
    const registered = displays.get(family)?.title ?? label;
    return registered &&
      !(CHANNEL_FAMILIES as readonly string[]).includes(family)
      ? text(registered)
      : t(`channelTypes.${family}`, { defaultValue: family });
  };
  return {
    familyName: (family) => familyName(family),
    typeName(channel) {
      const display = displays.get(channel.type);
      if (display) return text(display.title);
      if (channel.type === channel.channelType)
        return familyName(channel.channelType, channel.typeLabel);
      const label = channel.typeLabel ? text(channel.typeLabel) : channel.type;
      return channel.channelType === 'email'
        ? `${familyName('email')} · ${label}`
        : label;
    },
    icon: (channel) =>
      displays.get(channel.type)?.icon ??
      FAMILY_ICONS[channel.channelType] ??
      MegaphoneIcon,
  };
}

/** The icon of a message family. */
export function familyIcon(family: string): LucideIcon {
  return FAMILY_ICONS[family] ?? MegaphoneIcon;
}
