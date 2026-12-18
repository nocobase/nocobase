import type { NotificationServerResource } from './en-US.js';

const koKR: NotificationServerResource = {
  errors: {
    invalidTemplate: '잘못된 템플릿 또는 알 수 없는 변수입니다.',
    templateChanged: '템플릿이 변경되었습니다. 다시 불러오세요.',
    logNotFound: '알림 로그를 찾을 수 없습니다.',
    kindNotFound: '알림 템플릿을 찾을 수 없습니다.',
    channelNotFound: '"{{name}}"(이)라는 사용 중인 알림 채널이 없습니다.',
    channelTestUnsupported:
      '"{{name}}" 채널은 테스트 메시지를 보낼 수 없습니다.',
    channelNoRecipient: '"{{name}}" 채널에 내 주소나 기기가 없습니다.',
    deliveryNotFound: '전송 기록을 찾을 수 없습니다.',
    deliveryNotRetryable:
      '이 전송은 다시 시도할 수 없습니다. 채널이 바뀌지 않은 실패한 전송만 다시 시도할 수 있습니다.',
    retryReasonRequired: '다시 시도하는 이유를 입력하세요.',
    preferenceUnknown: '이 알림에는 해당 채널이 없습니다.',
    preferenceRequired: '이 알림은 항상 이 채널로 보내지며 끌 수 없습니다.',
    channelUnavailable:
      '"{{name}}" 채널이 비활성화되었거나 시작하지 못했습니다. 설정과 서버 로그를 확인하세요.',
    deliveryChannelUnavailable:
      '이 전송의 채널이 비활성화되었거나 시작할 수 없어 지금은 다시 시도할 수 없습니다.',
    rateLimited:
      '요청이 너무 많습니다. {{retryAfterSeconds}}초 후에 다시 시도하세요.',
    settingsReadOnly: '이 애플리케이션의 구성은 여기에서 변경할 수 없습니다.',
    settingInvalid: '"{{field}}" 값이 올바르지 않습니다.',
    settingRequired: '"{{field}}"을(를) 입력하세요.',
    channelEntryTaken:
      '"{{name}}" 이름의 발신 서비스가 이미 있습니다. 다른 이름을 사용하세요.',
    channelEntryInUse:
      '"{{entry}}"을(를) {{users}}에서 사용 중이라 이 채널을 삭제할 수 없습니다. 먼저 다른 발신 서비스로 바꾸세요.',
    channelNameTaken: '"{{name}}" 이름의 채널이 이미 있습니다.',
    channelNotDeletable:
      '"{{name}}" 채널은 config.yml 또는 애플리케이션 코드에서 정의되어 비활성화만 할 수 있습니다.',
    settingsChanged:
      '연 후에 설정이 변경되었습니다. 최신 값을 불러왔으니 확인 후 다시 저장하세요.',
    settingsStoreDisabled:
      '이 애플리케이션에서는 여기에서 설정을 저장하는 기능이 꺼져 있습니다.',
    settingsSecretsUnavailable:
      '애플리케이션이 아직 비밀 값을 저장할 수 없어 여기에서 저장할 수 없습니다. config.yml 또는 환경 변수에서 설정하세요.',
    settingsLocked:
      '이 값은 config.yml 또는 환경 변수로 설정되어 여기에서 변경할 수 없습니다.',
    settingsRejected: '설정을 저장하지 못했습니다.',
  },
  audit: {
    updateKindTemplate: '알림 템플릿 문구 수정',
  },
  test: {
    title: '테스트 알림',
    body: '설정 › 알림에서 "{{channel}}" 채널로 보낸 테스트입니다.',
  },
  authorization: {
    section: '메시지',
    title: '알림',
    read: '보기',
    manage: '관리',
    configure: '구성',
  },
  channelIssues: {
    unknownType:
      '이 채널 유형을 제공하는 플러그인이 설치되어 있지 않습니다. 제공하는 플러그인을 설치하거나 유형을 수정하세요.',
    startFailed:
      '현재 구성으로 채널을 시작하지 못했습니다. 설정과 서버 로그를 확인하세요.',
    restartToStart:
      '저장했습니다. 애플리케이션을 다시 시작하면 채널이 동작합니다.',
    restartToApply:
      '저장한 변경 사항은 애플리케이션을 다시 시작하면 적용됩니다.',
    restartToRemove:
      '삭제했습니다. 애플리케이션을 다시 시작하면 채널이 사라집니다.',
  },
  settings: {
    usedByChannel: '알림 채널 {{name}}',
    runtime: {
      groups: {
        delivery: '전송',
        rateLimits: '요청 한도',
      },
      maxAttempts: '전송당 시도 횟수',
      attemptsUnit: '회',
      retryInterval: '시도 간격',
      secondsUnit: '초',
      jobs: '작업 큐',
      rateLimits: {
        channelTest: '채널 테스트',
        deliveryRetry: '전송 재시도',
        kindPreview: '템플릿 미리보기',
        preferencesUpdate: '환경설정 변경',
      },
    },
  },
};

export default koKR;
