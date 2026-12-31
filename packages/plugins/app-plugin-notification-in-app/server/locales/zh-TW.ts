import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const zhTW: LocaleResource<typeof enUS> = {
  channels: {
    inApp: '站內通知',
  },
  providers: {
    builtIn: '內建',
  },
  errors: {
    authenticationRequired: '需要登入。',
    invalidPageToken: 'pageToken 不是此列表傳回的權杖。',
    notFound: '找不到通知訊息。',
  },
};

export default zhTW;
