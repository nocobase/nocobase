import type { NotificationServerResource } from './en-US.js';

const koKR: NotificationServerResource = {
  errors: {
    invalidTemplate: '잘못된 템플릿 또는 알 수 없는 변수입니다.',
    templateChanged: '템플릿이 변경되었습니다. 다시 불러오세요.',
    logNotFound: '알림 로그를 찾을 수 없습니다.',
    kindNotFound: '알림 유형을 찾을 수 없습니다.',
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
      '"{{name}}" 채널이 비활성화되었거나 시작할 수 없습니다. config.yml의 설정과 서버 로그를 확인하세요.',
    deliveryChannelUnavailable:
      '이 전송의 채널이 비활성화되었거나 시작할 수 없어 지금은 다시 시도할 수 없습니다.',
    rateLimited:
      '요청이 너무 많습니다. {{retryAfterSeconds}}초 후에 다시 시도하세요.',
  },
  audit: {
    updateKindTemplate: '알림 종류의 문구 수정',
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
  },
  channelIssues: {
    unknownType:
      '이 채널 유형을 제공하는 플러그인이 설치되어 있지 않습니다. 제공하는 플러그인을 설치하거나 config.yml의 유형을 수정하세요.',
    startFailed:
      '현재 구성으로 채널을 시작할 수 없습니다. config.yml의 설정과 서버 로그를 확인하세요.',
  },
};

export default koKR;
