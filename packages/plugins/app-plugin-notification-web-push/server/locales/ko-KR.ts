import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const koKR: LocaleResource<typeof enUS> = {
  testNotification: '테스트 알림',
  'issues.unconfigured':
    'VAPID 개인 키가 설정되지 않아 푸시가 전송되지 않습니다. 실행 설정 › 브라우저 푸시에서 생성하거나 WEB_PUSH_PRIVATE_KEY를 설정한 뒤 다시 시작하세요.',
  'summary.privateKey': 'VAPID 개인 키',
  'summary.contact': '연락처',
  'summary.proxy': '프록시',
  'settings.title': '브라우저 푸시',
  'settings.privateKeyEffect':
    '고정된 P-256 키입니다. 변경하면 모든 브라우저에서 푸시를 다시 켜야 합니다.',
  'settings.contactEffect':
    '푸시 서비스가 연락할 때 사용할 mailto: 주소 또는 https:// URL입니다.',
  'issues.placeholderContact':
    '푸시 연락처가 아직 example.com입니다. 실행 설정 › 브라우저 푸시에서 확인하는 mailto: 주소나 https:// URL로 설정하세요.',
};

export default koKR;
