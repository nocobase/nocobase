import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const koKR: LocaleResource<typeof enUS> = {
  'push.deviceCount': '등록 {{total}}대 · 활성 {{active}}대',
  'push.active': '활성',
  'push.paused': '일시 중지됨',
  'push.pause': '일시 중지',
  'push.resume': '다시 시작',
  'push.title': '푸시 알림을 받는 기기',
  'push.name': '기기 이름',
  'push.empty': '등록된 기기가 없습니다',
  'push.unavailable':
    '푸시가 설정되지 않았습니다. 관리자에게 VAPID와 비밀 값 암호화 키 설정을 요청해 주세요.',
  'push.current': '이 기기',
  'push.more': '기기 관리',
  'push.remove': '삭제',
  'push.removeTitle': '“{{name}}” 기기를 삭제하시겠습니까?',
  'push.removeHint':
    '이 기기는 더 이상 푸시 알림을 받지 않습니다. 해당 기기에서 푸시를 다시 켤 수 있습니다.',
  'push.cancel': '취소',
  'push.saved': '기기 설정을 저장했습니다',
  'push.saving': '기기 설정 저장 중',
  'push.testSent': '푸시 서비스가 테스트 알림을 접수했습니다',
  'push.invalid':
    '브라우저가 잘못된 등록 정보를 반환했습니다. 푸시를 다시 켜 주세요.',
  'push.endpoint': '서버에서 이 브라우저의 푸시 서비스를 지원하지 않습니다.',
  'push.owned':
    '이 브라우저의 푸시는 다른 계정에 등록되어 있습니다. 해당 계정에서 삭제한 후 다시 켜 주세요.',
  'push.browserFailed':
    '브라우저에서 푸시를 등록하지 못했습니다. 알림 설정과 인터넷 연결을 확인해 주세요.',
  'push.expired':
    '이 기기의 등록이 만료되었거나 삭제되었습니다. 해당 기기에서 푸시를 다시 켜 주세요.',
  'push.testPaused':
    '테스트 알림을 보내기 전에 이 기기의 푸시를 다시 켜 주세요.',
  'push.testLimited': '테스트 알림을 다시 보내려면 30초 동안 기다려 주세요.',
  'push.testNetwork':
    '서버가 푸시 서비스에 연결하지 못했습니다. 관리자에게 네트워크 및 Web Push 프록시 확인을 요청해 주세요.',
  'push.testGatewayAuth':
    '푸시 서비스가 서버 인증 정보를 거부했습니다. 관리자에게 VAPID 키 확인을 요청해 주세요.',
  'push.testGatewayLimited':
    '푸시 서비스가 요청을 제한하고 있습니다. 나중에 다시 시도해 주세요.',
  'push.testGateway':
    '푸시 서비스가 테스트 알림을 접수하지 못했습니다. 나중에 다시 시도해 주세요.',
  'push.deviceLimit':
    '등록할 수 있는 기기 수에 도달했습니다. 더 이상 사용하지 않는 기기를 삭제한 후 다시 시도해 주세요.',
  'push.failed': '푸시 알림을 업데이트하지 못했습니다. 다시 시도해 주세요.',
  'push.loadingFailed': '기기를 불러오지 못했습니다. 다시 시도해 주세요.',
  'push.retry': '다시 시도',
  'push.description':
    '푸시를 받을 기기마다 따로 켜세요. 켜면 앱을 닫아도 알림을 받습니다.',
  'push.subscribe': '이 기기에서 푸시 켜기',
  'push.test': '테스트 보내기',
  'push.emptyHint':
    '위에서 이 기기를 켜거나, 다른 기기에서 이 페이지를 열어 켜세요.',
  'push.nameHint': '이름을 비우면 브라우저와 시스템 이름을 사용합니다',
  'push.subscribed': '이 기기에서 푸시를 켰습니다',
  'push.removed': '기기를 삭제했습니다',
  'push.subscribedAt': '{{date}} 등록',
  'push.emptyBlocked': '알림을 허용하면 이 기기에서 푸시를 켤 수 있습니다.',
  'push.recheck': '다시 확인',
  'push.blocked.unconfigured.title': '푸시가 설정되지 않음',
  'push.blocked.unconfigured.hint':
    '관리자에게 config.yml에서 브라우저 푸시 채널(VAPID와 비밀 값 암호화 키)을 설정해 달라고 요청하세요.',
  'push.blocked.unsupported.title': '이 브라우저는 푸시를 받을 수 없음',
  'push.blocked.unsupported.hint':
    '푸시에는 HTTPS와 Web Push를 지원하는 브라우저가 필요합니다. 최신 브라우저에서 HTTPS로 이 페이지를 여세요.',
  'push.blocked.ios.title': '먼저 앱을 홈 화면에 추가하세요',
  'push.blocked.ios.hint':
    'iPhone 또는 iPad(iOS 16.4 이상)에서는 Safari 공유 메뉴에서 홈 화면에 추가를 선택한 뒤 홈 화면 아이콘으로 앱을 열어 푸시를 켜세요.',
  'push.blocked.denied.title': '이 브라우저가 알림을 차단함',
  'push.blocked.denied.hint':
    '브라우저의 사이트 설정에서 알림을 허용한 다음 페이지를 새로 고치세요. iPhone 또는 iPad에서는 먼저 앱을 홈 화면에 추가하고 거기서 여세요.',
  'push.status.unavailable': '사용할 수 없음',
  'push.status.unavailableDetail': '관리자가 푸시를 설정하지 않음',
  'push.status.denied': '이 브라우저가 알림을 차단함',
  'push.status.unsupported': '이 브라우저는 푸시를 지원하지 않음',
  'push.status.otherDevices': '푸시를 켠 다른 기기에는 영향이 없습니다',
  'push.status.active': '켜진 기기 {{n}}대',
  'push.status.none': '켜진 기기 없음',
  'push.status.thisDevice': '이 기기 포함',
  'push.status.notThisDevice': '이 기기는 꺼짐',
  'push.status.notOnThisBrowser': '이 브라우저에서는 받을 수 없음',
  'channelType.title': '브라우저 푸시',
  'channelType.testHint':
    '푸시를 켠 브라우저로 테스트 알림을 보냅니다. 먼저 개인 설정 › 알림에서 켜세요.',
};

export default koKR;
