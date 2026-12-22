import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const koKR: LocaleResource<typeof enUS> = {
  audit: {
    operations: {
      createPermissionSet: '권한 세트 만들기',
      assignPermissionSet: '권한 세트 할당',
      unassignPermissionSet: '권한 세트 할당 해제',
      updatePermissionSet: '권한 세트 편집',
      deletePermissionSet: '권한 세트 삭제',
    },
  },
  sections: {
    pages: '페이지 접근',
    page: '페이지',
    business: '업무 기능',
    administration: '시스템 및 도구',
    other: '기타',
  },
  options: {
    roles: {
      title: '역할 및 권한',
      view: '보기',
      create: '만들기',
      edit: '편집',
      delete: '삭제',
      assign: '구성원 할당',
      humanOnly:
        '역할을 변경하면 구성원의 권한이 달라지므로 로그인한 사용자만 변경할 수 있습니다.',
    },
    defaultAndSharing: '기본 데이터 범위 사용',
    actions: {
      assign: '할당 관리',
      configure: '설정',
      read: '읽기',
      create: '만들기',
      update: '수정',
      delete: '삭제',
      access: '접근',
    },
    settingsModules: {
      authorization: '권한 관리',
    },
    pages: {
      all: '모든 페이지',
      allDescription:
        '나중에 추가되는 페이지를 포함해 모든 페이지에 대한 접근을 허용합니다.',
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
      recordsIOwn: '내 소유 레코드',
      recordsICreated: '내가 만든 레코드',
      customFilter: '사용자 지정 필터',
      customFilterHint: '직접 지정한 필터 조건으로 레코드를 선택합니다.',
    },
  },
};

export default koKR;
