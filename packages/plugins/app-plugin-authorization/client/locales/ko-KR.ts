import auditLabels from '../../locales/ko-KR.js';
import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';
import components from './components-en-US.js';
import settings from './settings-en-US.js';

const koKR: LocaleResource<typeof enUS> = {
  audit: auditLabels.audit,
  // The Roles and permissions pages are not translated into this language yet and show in English.
  ...components,
  formFeedback: {
    ...components.formFeedback,
    required: '이 필드를 입력하세요.',
    invalidValue: '이 값을 확인하세요.',
  },
  settings: {
    ...settings,
    members: {
      ...settings.members,
      onlyTypes: '이 역할은 다음에만 부여할 수 있습니다: {{types}}.',
      typeNotAllowed: '이 역할은 다음에 부여할 수 없습니다: {{type}}.',
    },
  },
  permissionSets: {
    builtIn: {
      root: '시스템 관리자',
      member: '구성원',
    },
  },
  sections: {
    pages: '페이지 접근',
    page: '페이지',
    business: '업무 작업',
    administration: '시스템 및 도구',
    other: '기타',
  },
  options: {
    roles: auditLabels.options.roles,
    defaultAndSharing: '기본 데이터 범위 사용',
    actions: {
      assign: '할당 관리',
      configure: '설정',
      read: '읽기',
      create: '생성',
      update: '수정',
      delete: '삭제',
      access: '접근',
    },
    settingsModules: {
      authorization: '권한 부여',
    },
    pages: {
      all: '모든 페이지',
      allDescription:
        '나중에 추가되는 페이지를 포함해 모든 페이지에 접근을 허용합니다.',
    },
    settings: {
      'permission-sets': '권한 세트',
      'authentication-settings': '로그인 및 인증',
    },
    subjectTypes: {
      authenticated: '로그인한 모든 사용자',
      authenticatedDescription:
        '유효한 로그인 세션이 있는 모든 사용자에게 적용됩니다.',
      user: '사용자',
    },
    recordAccessPolicies: {
      allRecords: '모든 레코드',
      recordsIOwn: '내가 소유한 레코드',
      recordsICreated: '내가 만든 레코드',
      customFilter: '사용자 정의 필터',
      customFilterHint: '사용자 정의 필터 조건으로 레코드를 선택합니다.',
    },
  },
};

export default koKR;
