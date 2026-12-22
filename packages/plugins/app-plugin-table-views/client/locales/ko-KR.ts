import type { TableViewsResource } from './en-US.js';

const koKR: TableViewsResource = {
  tableViews: {
    permissions: {
      section: '표 설정',
      title: '표 설정',
      description:
        '표 설정을 지원하는 목록에서 열, 정렬, 기본 필터를 내게 맞게 바꾸고 데이터를 내보냅니다.',
      customize: '표 설정 사용',
      publish: '모든 사용자의 표 기본값 설정',
    },
    settings: '표 설정',
    settingsCustomized: '표 설정(내 설정 적용 중)',
    search: '검색',
    export: '내보내기',
    exporting: '내보내는 중…',
    exportFailed: '내보내지 못했습니다. 다시 시도해 주세요.',
    loadFailed: '표 설정을 불러오지 못했습니다.',
    retry: '다시 시도',
    defaultRange: '기본 필터: {{conditions}}',
    and: '; ',
    me: '나',
    ops: {
      eq: '다음과 같음',
      ne: '다음과 같지 않음',
      contains: '다음을 포함',
      gte: '다음 이상',
      lte: '다음 이하',
      empty: '비어 있음',
      notEmpty: '비어 있지 않음',
      within: '다음 기간 내',
    },
    ranges: {
      today: '오늘',
      thisWeek: '이번 주',
      thisMonth: '이번 달',
      lastNDays: '최근 N일',
      lastDays_one: '최근 {{count}}일',
      lastDays_other: '최근 {{count}}일',
    },
    errors: {
      pending:
        '이전 저장이 끝나지 않았을 수 있습니다. 다시 시도하거나 페이지를 새로 고쳐 확인해 주세요.',
      forbidden: '이 설정을 변경할 권한이 없습니다.',
      notFound: '이 표에서는 더 이상 설정을 사용할 수 없습니다.',
      fieldNotAllowed:
        '이 표에서는 해당 조건으로 필터링하거나 정렬할 수 없습니다.',
      failed: '설정을 저장하지 못했습니다. 다시 시도해 주세요.',
    },
    drawer: {
      title: '표 설정',
      description:
        '내 화면에만 적용됩니다. 변경 사항은 즉시 반영되고 자동으로 저장됩니다.',
      saving: '저장 중…',
      saved: '저장했습니다',
      tabs: {
        columns: '열',
        sort: '정렬',
        filters: '기본 필터',
        display: '표시',
      },
      show: '“{{name}}” 표시',
      label: '“{{name}}” 열의 표시 이름',
      rename: '“{{name}}” 이름 바꾸기',
      confirmLabel: '이름 저장',
      originalName: '원래 이름: {{name}}',
      drag: '끌거나 화살표 키를 눌러 “{{name}}” 순서 바꾸기',
      freeze: '앞쪽 열 고정',
      freezeNone: '없음',
      freezeCount_one: '앞쪽 {{count}}개 열',
      freezeCount_other: '앞쪽 {{count}}개 열',
      widthHint:
        '표 머리글에서 열 경계를 끌면 너비를 바꿀 수 있고, 두 번 클릭하면 내용에 맞게 조정됩니다.',
      addSort: '정렬 필드 추가',
      noSort: '정렬 필드가 없어 표의 기본 순서로 표시합니다.',
      sortField: '정렬 필드',
      direction: '정렬 순서',
      ascending: '오름차순',
      descending: '내림차순',
      remove: '제거',
      filtersHint:
        '표를 열면 모든 조건을 충족하는 행만 표시됩니다. 표에서 필터를 사용하면 이 범위 안에서 다시 걸러집니다.',
      addFilter: '조건 추가',
      noFilters: '조건이 없어 모든 행을 표시합니다.',
      filterField: '필드',
      operator: '조건',
      value: '값',
      days: '일수',
      density: '행 높이',
      densities: {
        compact: '낮게',
        standard: '보통',
        comfortable: '높게',
      },
      pageSize: '페이지당 행 수',
      reset: '기본값 복원',
      done: '완료',
      close: '닫기',
      cancel: '취소',
      setEveryoneDefault: '모든 사용자의 기본값으로 설정',
      publishTitle: '이 설정을 모든 사용자의 기본값으로 지정하시겠습니까?',
      publishDescription:
        '개인 설정이 없는 사용자에게는 이 열, 정렬, 기본 필터, 표시 방식이 적용됩니다. 이미 개인 설정이 있는 사용자에게는 영향이 없습니다.',
      publishConfirm: '기본값으로 설정',
      restoreOwnDefault: '표의 원래 기본값 복원',
      restoreTitle:
        '모든 사용자의 기본값을 표의 원래 기본값으로 복원하시겠습니까?',
      restoreDescription:
        '개인 설정이 없는 사용자에게는 애플리케이션에 정의된 원래 표가 표시됩니다. 개인 설정이 있는 사용자에게는 영향이 없습니다.',
      restoreConfirm: '복원',
    },
  },
};

export default koKR;
