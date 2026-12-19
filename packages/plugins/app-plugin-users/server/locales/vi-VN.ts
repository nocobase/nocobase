import auditLabels from '../../locales/vi-VN.js';
import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const viVN: LocaleResource<typeof enUS> = {
  ...auditLabels,
  invitationEmail: {
    subject: '{{inviter}} mời bạn tham gia {{app}}',
    intro: '{{inviter}} đã mời bạn tham gia {{app}}.',
    summary: 'Bạn cũng sẽ tham gia: {{items}}.',
    separator: ', ',
    action: 'Chấp nhận lời mời',
    validity:
      'Mở liên kết để đặt tên và mật khẩu của bạn. Liên kết chỉ dùng được một lần, có hiệu lực đến {{date}}.',
    fallback:
      'Nếu liên kết không mở được, hãy sao chép và dán vào trình duyệt:',
  },
};

export default viVN;
