import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const koKR: LocaleResource<typeof enUS> = {
  testNotification: '테스트 알림',
  'issues.unconfigured':
    'VAPID 개인 키가 설정되지 않아 푸시가 전송되지 않습니다. WEB_PUSH_PRIVATE_KEY(push.privateKey)를 고정 키로 설정한 후 다시 시작하세요.',
  'issues.keyStore':
    '비밀 저장소가 준비되지 않아 브라우저 구독을 저장하거나 읽을 수 없습니다. SECRETS_KEYS(secrets.keys)를 설정한 후 다시 시작하세요.',
  'summary.privateKey': 'VAPID 개인 키',
  'summary.keyStore': '구독 암호화',
  'summary.contact': '연락처',
  'summary.proxy': '프록시',
  'issues.placeholderContact':
    '푸시 연락처가 아직 example.com입니다. WEB_PUSH_CONTACT(push.contact)를 확인하는 mailto: 주소나 https:// URL로 설정하세요.',
};

export default koKR;
