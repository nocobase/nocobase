import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const viVN: LocaleResource<typeof enUS> = {
  channels: {
    inApp: 'Trong ứng dụng',
  },
  providers: {
    builtIn: 'Tích hợp sẵn',
  },
  errors: {
    authenticationRequired: 'Bạn cần đăng nhập.',
    invalidPageToken: 'pageToken không phải là token do danh sách này trả về.',
    notFound: 'Không tìm thấy thông báo.',
  },
};

export default viVN;
