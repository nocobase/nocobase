import type { TaskCenterUiLocale } from './en-US.js';

const koKR: TaskCenterUiLocale = {
  taskCenterUi: {
    nav: {
      label: '작업 분류',
      search: '작업 유형 검색',
      noMatches: '일치하는 작업 유형이 없습니다',
      clearSearch: '검색어 지우기',
      expand: '{{name}} 펼치기',
      collapse: '{{name}} 접기',
      subjects: '{{name}}의 작업 유형',
      pending: '처리 대기 {{count}}건',
    },
    tabs: {
      pending: '처리 대기',
      closed: '완료',
      all: '전체',
    },
    groups: {
      today: '오늘',
      yesterday: '어제',
      earlier: '이전',
    },
    time: {
      received: '{{time}} 도착',
      closed: '{{time}} 종료',
    },
    selection: {
      select: '“{{name}}” 선택',
      lockedTask:
        '“{{name}}” 항목은 선택할 수 없습니다. {{type}} 항목이 이미 선택되어 있으며 같은 유형만 함께 선택할 수 있습니다',
      otherType:
        '{{type}} 항목이 선택되어 있습니다. 같은 유형만 함께 선택할 수 있습니다',
      unsupportedTask: '“{{name}}” 항목은 일괄 처리할 수 없습니다',
      unsupported: '이 유형은 한 건씩 처리해야 합니다',
    },
    bulk: {
      label: '일괄 처리',
      selected: '{{count}}건 선택됨',
      clear: '선택 해제',
      cancel: '취소',
      skipped:
        '선택한 항목 중 {{count}}건은 이 기능을 지원하지 않아 그대로 유지됩니다.',
    },
    empty: {
      pending: {
        title: '모두 처리했습니다',
        description: '현재 처리할 항목이 없습니다.',
      },
      closed: {
        title: '완료된 항목이 없습니다',
        description: '처리를 마쳤거나 취소된 항목이 여기에 표시됩니다.',
      },
      all: {
        title: '항목이 없습니다',
        description: '이 유형의 항목이 도착하면 여기에 표시됩니다.',
      },
      showAll: '전체 보기',
    },
    loading: '항목을 불러오는 중',
    pagination: {
      label: '페이지',
      summary: '{{page}}/{{pages}}페이지, 총 {{total}}건',
      previous: '이전',
      next: '다음',
    },
  },
};

export default koKR;
