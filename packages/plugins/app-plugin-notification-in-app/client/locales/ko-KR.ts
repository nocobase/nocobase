import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const koKR: LocaleResource<typeof enUS> = {
  inbox: {
    title: '알림함',
    views: {
      all: '전체',
      unread: '읽지 않음',
      todo: '처리 대기',
    },
    categories: '카테고리',
    notificationCategories: '알림 카테고리',
    readAll: '모두 읽음으로 표시',
    readAllFailed:
      '모두 읽음으로 표시하지 못했습니다. 잠시 후 다시 시도해 주세요.',
    open: '열기',
    actions: {
      read: '읽음으로 표시',
      unread: '읽지 않음으로 표시',
      delete: '삭제',
    },
    tabs: {
      today: '오늘',
      info: '이전',
      decision: '처리 대기',
    },
    actionsFor: '{{title}} 관리',
    allRead: '모두 읽음으로 표시했습니다',
    back: '목록으로 돌아가기',
    cancel: '취소',
    clearFilter: '필터 지우기',
    count: '×{{count}}',
    deleted: '삭제했습니다',
    description: '나에게 전송된 알림과 요청입니다.',
    empty: {
      decision: '결정할 항목이 없습니다',
      info: '알림이 없습니다',
      todo: '처리할 항목이 없습니다',
      unread: '읽지 않은 알림이 없습니다',
    },
    emptyAll: '표시할 항목이 없습니다',
    emptyDescription: '나에게 전송된 알림과 요청이 여기에 표시됩니다.',
    filters: '알림함 필터',
    forbidden: '이 기능을 사용할 권한이 없습니다.',
    keyMove: '이동',
    keyOpen: '열기',
    kinds: {
      all: '모든 유형',
      decision: '결정',
      info: '이전',
      label: '유형',
      today: '오늘',
    },
    detailsUnavailable: '알림함의 일부 세부 정보를 불러오지 못했습니다.',
    loadFailed: '알림함을 불러오지 못했습니다',
    loadFailedDescription: '연결을 확인한 후 다시 시도해 주세요.',
    loadMore: '더 불러오기',
    loading: '불러오는 중',
    noMatchDescription: '모든 유형을 보려면 필터를 지우세요.',
    nothingSelected: '항목을 선택해 확인하세요',
    notification: '알림',
    outcomes: { approved: '승인됨', rejected: '반려됨', withdrawn: '회수됨' },
    pendingDecisions: '처리 대기 {{count}}개',
    request: {
      approve: '승인',
      commentFor: '{{action}}: {{title}}',
      commentPlaceholder: '내용을 입력하세요…',
      newLine: '줄 바꿈',
      quickSend: '보내기',
      reject: '반려',
    },
    requestFailed: '요청에 실패했습니다. 다시 시도해 주세요.',
    resolved: '처리됨',
    retry: '다시 시도',
    unread: '읽지 않음',
    unreadCount: '읽지 않음 {{count}}개',
  },
  inboxButton: {
    title: '알림함',
    viewAll: '알림함 열기',
    empty: '메시지가 없습니다',
    pending: '알림함, 처리 대기 {{count}}개',
    recent: '최근 메시지',
    unread: '알림함, 읽지 않음 {{count}}개',
  },
  nav: {
    inbox: '알림함',
  },
  common: { loading: '불러오는 중' },
};

export default koKR;
