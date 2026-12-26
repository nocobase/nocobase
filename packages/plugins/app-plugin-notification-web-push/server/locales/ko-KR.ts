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
  'errors.expired.summary': '이 브라우저의 푸시 구독이 만료되었습니다',
  'errors.expired.action':
    '수신자에게 해당 브라우저에서 이 애플리케이션을 열고 브라우저 알림을 다시 켜도록 요청하세요.',
  'errors.deviceOff.summary':
    '이 기기의 브라우저 알림이 일시 중지되었거나 삭제되었습니다',
  'errors.deviceOff.action':
    '수신자에게 알림 설정에서 브라우저 알림을 다시 켜도록 요청하세요.',
  'errors.keyChanged.summary':
    '이 브라우저의 구독은 푸시 키가 변경되기 전의 것입니다',
  'errors.keyChanged.action':
    '수신자에게 해당 브라우저에서 이 애플리케이션을 한 번 열도록 요청하세요. 그러면 구독이 갱신됩니다.',
  'errors.notConfigured.summary': '브라우저 푸시에 VAPID 개인 키가 없습니다',
  'errors.notConfigured.action':
    '실행 설정에서 VAPID 개인 키를 생성한 뒤 수신자에게 브라우저 알림을 켜도록 요청하세요.',
  'errors.authRejected.summary':
    '푸시 서비스가 VAPID 키 또는 연락처를 거부했습니다',
  'errors.authRejected.action':
    'VAPID 개인 키를 확인하고, 연락처를 직접 확인하는 mailto: 주소나 https:// URL로 설정하세요.',
  'errors.rateLimited.summary': '푸시 서비스가 발송 빈도를 제한했습니다',
  'errors.rateLimited.action':
    '잠시 후 다시 시도하고, 같은 기기로 보내는 알림을 줄이세요.',
  'errors.contentInvalid.summary':
    '푸시 서비스가 내용 또는 링크를 허용하지 않았습니다',
  'errors.contentInvalid.action':
    '알림을 줄이고 링크가 이 애플리케이션의 페이지를 여는지 확인하세요.',
  'errors.unreachable.summary': '푸시 서비스에 연결할 수 없습니다',
  'errors.unreachable.action':
    '서버가 HTTPS로 브라우저의 푸시 서비스에 연결할 수 있는지 확인하세요. 프록시가 필요하면 WEB_PUSH_PROXY_URL을 설정하세요.',
  'errors.rejected.summary': '푸시 서비스가 알림을 받지 않았습니다',
  'errors.rejected.action':
    '나중에 다시 시도하세요. 계속 실패하면 수신자에게 브라우저 알림을 껐다가 다시 켜도록 요청하세요.',
};

export default koKR;
