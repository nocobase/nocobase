import type { LocaleResource } from '@nocobase/i18n';

import type admin from './admin.en-US.js';

const flowView: LocaleResource<(typeof admin)['flowView']> = {
  diagram: {
    label: '프로세스 다이어그램',
    zoom: '확대/축소',
    zoomIn: '확대',
    zoomOut: '축소',
    zoomReset: '배율 초기화',
    fit: '화면에 맞춤',
    applicant: '기안자',
    initiators: '기안 가능:',
    ccTo: '참조 대상',
    approvers: '결재자',
    handlers: '담당자',
    end: '종료',
    emptyBranch: '이 분기에는 처리할 단계가 없습니다',
    priority: '우선순위 {{n}}',
    fallback: '기본 분기',
    fallbackSummary: '그 외의 모든 경우',
  },
  nodeTypes: {
    start: '기안',
    approve: '결재',
    handle: '업무 처리',
    branch: '조건 분기',
    cc: '참조',
  },
  people: {
    allUsers: '모든 사용자',
    missing: '지정된 사용자 없음',
    roleEmpty: '이 역할에 구성원이 없습니다',
    rolesCount_one: '역할 {{count}}개',
    rolesCount_other: '역할 {{count}}개',
    usersCount_one: '사용자 {{count}}명',
    usersCount_other: '사용자 {{count}}명',
    role: '“{{role}}” 역할',
    specific: '지정: {{names}}',
    applicant: '기안자',
    subject: '기안자',
    andMore_one: '{{names}} 외 {{count}}명',
    andMore_other: '{{names}} 외 {{count}}명',
    separator: ', ',
  },
  modes: {
    any: '한 명만 처리',
    all: '전원 처리',
    seq: '순서대로 전원 처리',
  },
  tags: {
    draft: '임시 저장 가능',
    return: '돌려보내기 가능',
  },
  details: {
    branches: '분기',
    condition: '조건',
    steps_one: '{{count}}단계',
    steps_other: '{{count}}단계',
    noSteps: '단계 없음',
  },
  fields: {
    empty: '이 버전에는 양식 필드가 없습니다.',
  },
  notifications: {
    title: '알림',
    description:
      '어떤 상황에 누구에게 알리는지, 그리고 애플리케이션에 설정된 채널 중 무엇으로 보내는지 보여 줍니다.',
    event: '이벤트',
    recipients: '수신자',
    channels: '채널',
    customized:
      '이 버전은 notifications.json 또는 각 단계에서 별도의 채널을 설정했습니다. 이 설정은 결재 Pro를 설치하면 적용되며, 그전까지는 아래 채널을 사용합니다.',
    events: {
      todo: '처리할 문서 도착',
      cc: '참조 문서 도착',
      approved: '승인',
      rejected: '반려',
      returned: '보완 요청',
    },
    eventRecipients: {
      todo: '단계 담당자',
      cc: '참조자',
      approved: '기안자',
      rejected: '기안자',
      returned: '기안자',
    },
    channelNames: {
      'in-app': '앱 내 알림',
      email: '이메일',
      'web-push': '웹 푸시',
    },
  },
};

export default flowView;
