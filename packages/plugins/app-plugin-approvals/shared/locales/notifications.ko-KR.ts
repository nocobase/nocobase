import type { LocaleResource } from '@nocobase/i18n';

import type notificationsEnUS from './notifications.en-US.js';

const notificationsKoKR: LocaleResource<typeof notificationsEnUS> = {
  noticeKinds: {
    contributor: '결재',
    category: '결재',
    todo: {
      name: '결재 요청',
      trigger:
        '처리할 결재 문서가 있거나 담당자를 지정해야 하는 단계가 있을 때.',
    },
    cc: {
      name: '결재 참조',
      trigger: '결재 문서에 참조자로 지정되었을 때.',
    },
    result: {
      name: '결재 결과',
      trigger:
        '내가 기안한 문서가 승인, 반려되거나 보완 요청을 받거나 강제 종료되었을 때.',
    },
    recipients:
      '담당자, 참조자 또는 기안자. 담당자를 찾지 못한 경우에는 관리자.',
    businessRule:
      '각 작업 또는 결재 결과에 대해 결재 관리자가 선택한 채널로 한 번씩 알림을 보냅니다.',
    languagePolicy: '수신자마다 선호하는 언어로 알림을 받습니다.',
    variables: {
      title: '이벤트 요약',
      body: '알림 내용',
    },
  },
  audit: {
    operations: {
      executeAction: '사용자 지정 결재 기능 실행',
      terminate: '결재 강제 종료',
      handover: '결재 업무 인계',
      publish: '결재 프로세스 게시',
      createVersion: '결재 버전 만들기',
      editVersion: '결재 버전 편집',
      deleteVersion: '결재 버전 삭제',
      activate: '결재 버전 사용',
      rollback: '결재 프로세스 롤백',
      deleteFlow: '결재 프로세스 삭제',
      settings: '결재 프로세스 설정 변경',
      copyVersion: '결재 버전 복사',
      versionEnv: '결재 버전의 담당자 지정',
      importPackages: '결재 패키지 가져오기',
      retryExternalSync: '결재 외부 동기화 재시도',
    },
  },
};

export default notificationsKoKR;
