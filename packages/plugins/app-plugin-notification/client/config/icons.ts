import {
  BellIcon,
  InboxIcon,
  MailIcon,
  MessageSquareIcon,
  SmartphoneIcon,
  type LucideIcon,
} from 'lucide-react';

/** The icon of each channel type, on the built-in list and on the channel card's rows. */
export const CHANNEL_ICONS: Readonly<Record<string, LucideIcon>> = {
  'in-app': InboxIcon,
  'web-push': BellIcon,
  email: MailIcon,
  smtp: MailIcon,
  resend: MailIcon,
  sms: SmartphoneIcon,
  'feishu-webhook': MessageSquareIcon,
  'dingtalk-webhook': MessageSquareIcon,
  'wecom-webhook': MessageSquareIcon,
};
