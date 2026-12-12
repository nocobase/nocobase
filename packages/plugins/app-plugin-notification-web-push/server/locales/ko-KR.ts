import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const koKR: LocaleResource<typeof enUS> = {
  testNotification: '테스트 알림',
  'issues.unconfigured':
    'VAPID 개인 키가 설정되지 않아 푸시가 전송되지 않습니다. WEB_PUSH_PRIVATE_KEY(push.privateKey)를 고정 키로 설정한 후 다시 시작하세요.',
  'issues.placeholderContact':
    '푸시 연락처가 아직 example.com입니다. WEB_PUSH_CONTACT(push.contact)를 확인하는 mailto: 주소나 https:// URL로 설정하세요.',
};

export default koKR;
