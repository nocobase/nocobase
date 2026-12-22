import type { LocaleResource } from '@nocobase/i18n';

import type componentsEnUS from './components-en-US.js';

const components: LocaleResource<typeof componentsEnUS> = {
  actions: {
    close: '닫기',
    done: '완료',
  },
  dataTable: {
    noResults: '결과 없음',
    sortAscending: '오름차순',
    sortDescending: '내림차순',
    sort: '정렬',
    sortBy: '정렬 기준',
    filters: '필터',
    filtersApplied: '필터 ({{count}})',
    selectPage: '이 페이지 모두 선택',
    hideColumn: '숨기기',
    view: '표시 설정',
    toggleColumns: '표시할 열',
    selectedCount: '{{total}}행 중 {{selected}}행 선택됨',
    rowsPerPage: '페이지당 행 수',
    pageOf: '{{page}} / {{pageCount}} 페이지',
    firstPage: '첫 페이지로 이동',
    previousPage: '이전 페이지로 이동',
    nextPage: '다음 페이지로 이동',
    lastPage: '마지막 페이지로 이동',
  },
  formFeedback: {
    required: '이 항목을 입력해 주세요.',
    invalidValue: '이 값을 확인해 주세요.',
    field: '이 값은 사용할 수 없습니다. 확인한 후 다시 시도해 주세요.',
    invalid: '표시된 항목을 확인한 후 다시 시도해 주세요.',
    failed:
      '저장하지 못했습니다. 입력한 내용은 그대로 있습니다. 다시 시도해 주세요.',
    network:
      '연결할 수 없습니다. 네트워크 연결을 확인한 후 다시 시도해 주세요. 입력한 내용은 그대로 있습니다.',
    denied:
      '현재 권한으로는 이 양식을 제출할 수 없습니다. 입력한 내용은 그대로 있습니다.',
  },
  listFeedback: {
    loading: '불러오는 중',
    empty: '데이터가 없습니다',
    noResults: '결과 없음',
    forbidden: '접근 권한이 없습니다',
    unauthenticated: '세션이 만료되었습니다',
    failed: '목록을 불러오지 못했습니다',
    refreshFailed: '새로 고치지 못해 이전 데이터를 표시합니다',
    retry: '다시 시도',
    retrying: '다시 시도하는 중…',
    clear: '필터 초기화',
    signIn: '로그인',
  },
  status: {
    loading: '불러오는 중',
    refreshing: '새로 고치는 중',
  },
  pendingFeedback: {
    working: '처리 중…',
    longWait: '평소보다 오래 걸리고 있습니다. 조금 더 기다리셔도 됩니다.',
  },
};

export default components;
