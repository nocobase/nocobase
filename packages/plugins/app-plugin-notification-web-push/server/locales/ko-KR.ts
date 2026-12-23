import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const koKR: LocaleResource<typeof enUS> = {
  testNotification: '테스트 알림',
  'issues.runtimeLink': '실행 설정 › 브라우저 푸시',
  'issues.unconfigured':
    'VAPID 개인 키가 설정되지 않아 푸시가 전송되지 않습니다. {{link}}에서 생성하거나 WEB_PUSH_PRIVATE_KEY를 설정한 뒤 다시 시작하세요.',
  'summary.privateKey': 'VAPID 개인 키',
  'summary.contact': '연락처',
  'summary.proxy': '프록시',
  'settings.title': '브라우저 푸시',
  'issues.placeholderContact':
    '푸시 연락처가 아직 example.com입니다. {{link}}에서 실제로 수신 확인하는 mailto: 주소나 https:// URL로 설정하세요.',
};

export default koKR;
