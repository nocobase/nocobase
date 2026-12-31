import type { NotificationServerResource } from './en-US.js';

const koKR: NotificationServerResource = {
  errors: {
    invalidTemplate:
      '알 수 없는 변수가 있거나 템플릿 형식이 올바르지 않습니다.',
    templateChanged: '템플릿이 변경되었습니다. 다시 불러온 후 저장해 주세요.',
    logNotFound: '알림 로그를 찾을 수 없습니다.',
    kindNotFound: '알림 템플릿을 찾을 수 없습니다.',
    channelNotFound: '“{{name}}” 알림 채널이 없거나 활성화되어 있지 않습니다.',
    channelTestUnsupported:
      '“{{name}}” 채널은 테스트 메시지를 지원하지 않습니다.',
    channelNoRecipient: '“{{name}}” 채널에서 사용할 내 주소나 기기가 없습니다.',
    deliveryNotFound: '전송 기록을 찾을 수 없습니다.',
    deliveryNotRetryable:
      '이 전송은 다시 시도할 수 없습니다. 채널이 바뀌지 않은 실패한 전송만 다시 시도할 수 있습니다.',
    retryReasonRequired: '다시 시도하는 사유를 입력해 주세요.',
    preferenceUnknown: '이 알림에서 사용할 수 없는 채널입니다.',
    preferenceRequired: '이 알림은 항상 이 채널로 전송되며 끌 수 없습니다.',
    channelUnavailable:
      '“{{name}}” 채널이 비활성화되었거나 시작되지 않았습니다. 채널 설정과 서버 로그를 확인해 주세요.',
    deliveryChannelUnavailable:
      '전송에 사용된 채널이 비활성화되었거나 시작되지 않아 지금은 다시 시도할 수 없습니다.',
    rateLimited:
      '요청이 너무 많습니다. {{retryAfterSeconds}}초 후에 다시 시도해 주세요.',
    settingsReadOnly: '이 애플리케이션의 설정은 여기에서 변경할 수 없습니다.',
    settingInvalid: '“{{field}}” 값이 올바르지 않습니다.',
    settingRequired: '“{{field}}” 항목을 입력해 주세요.',
    channelEntryTaken:
      '이름이 “{{name}}”인 발신 서비스가 이미 있습니다. 다른 이름을 사용해 주세요.',
    channelEntryInUse:
      '“{{entry}}” 발신 서비스를 사용하는 곳이 있어 채널을 삭제할 수 없습니다: {{users}}. 먼저 다른 발신 서비스로 바꿔 주세요.',
    channelNameTaken: '이름이 “{{name}}”인 채널이 이미 있습니다.',
    channelNotDeletable:
      '“{{name}}” 채널은 config.yml 또는 애플리케이션 코드에 정의되어 있어 비활성화만 할 수 있습니다.',
    smtpConfigLoadFailed:
      '현재 구성을 불러오지 못해 메일 서버를 변경할 수 없습니다. 서버 로그를 확인하고 구성을 수정한 후 다시 시도하세요.',
    settingsChanged:
      '페이지를 연 뒤에 설정이 변경되었습니다. 최신 값을 불러왔으니 확인한 후 다시 저장해 주세요.',
    settingsStoreDisabled:
      '이 애플리케이션에서는 이 페이지에서 설정을 저장할 수 없습니다.',
    settingsSecretsUnavailable:
      '이 애플리케이션은 아직 비밀 값을 저장할 수 없습니다. config.yml 또는 환경 변수에서 설정해 주세요.',
    settingsLocked:
      '이 값은 config.yml 또는 환경 변수에서 설정한 값이므로 여기에서 변경할 수 없습니다.',
    settingsRejected: '설정을 저장하지 못했습니다.',
  },
  audit: {
    previewTemplate: '알림 템플릿 미리 보기',
    updateKindTemplate: '알림 템플릿 문구 변경',
    resetTemplate: '알림 템플릿을 기본 문구로 복원',
  },
  test: {
    title: '테스트 알림',
    body: '시스템 설정 › 알림에서 “{{channel}}” 채널로 보낸 테스트 알림입니다.',
  },
  authorization: {
    section: '메시지',
    title: '알림',
    read: '보기',
    manage: '관리',
    configure: '설정',
  },
  channelIssues: {
    unknownType:
      '이 채널 유형을 제공하는 플러그인이 없습니다. 해당 플러그인을 설치하거나 유형을 수정해 주세요.',
    startFailed:
      '현재 설정으로 채널을 시작하지 못했습니다. 채널 설정과 서버 로그를 확인해 주세요.',
    restartToStart:
      '저장했습니다. 애플리케이션을 다시 시작하면 채널이 작동합니다.',
    restartToApply:
      '저장한 변경 사항은 애플리케이션을 다시 시작하면 적용됩니다.',
    restartToRemove:
      '삭제했습니다. 애플리케이션을 다시 시작하면 채널이 제거됩니다.',
  },
  settings: {
    usedByChannel: '알림 채널 {{name}}',
    runtime: {
      groups: {
        delivery: '전송',
        logs: '전송 기록',
        rateLimits: '요청 한도',
      },
      maxAttempts: '전송당 시도 횟수',
      attemptsUnit: '회',
      retryInterval: '시도 간격',
      secondsUnit: '초',
      jobs: '작업 큐',
      retentionDays: '기록 보관 기간',
      retentionDaysHint:
        '이 기간이 지난 완료된 알림은 자동으로 삭제됩니다. 0을 입력하면 계속 보관합니다.',
      daysUnit: '일',
      pruneBatchSize: '한 번에 삭제하는 알림 수',
      pruneBatchSizeHint:
        '정리 작업으로 데이터베이스가 느려지면 값을 낮추세요.',
      rateLimits: {
        channelTest: '채널 테스트',
        deliveryRetry: '전송 재시도',
        kindPreview: '템플릿 미리 보기',
        preferencesUpdate: '수신 설정 변경',
      },
    },
  },
};

export default koKR;
