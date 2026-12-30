import type { LocaleResource } from '@nocobase/i18n';

import type admin from './admin.en-US.js';

const environmentPeople: LocaleResource<(typeof admin)['environmentPeople']> = {
  modified: '이 환경에서 수정됨',
  edit: '담당자 변경',
  save: '저장',
  restore: '기본값 복원',
  restored: '“{{step}}”의 담당자를 기본값으로 복원했습니다',
  restoreTitle: '“{{step}}”의 기본 담당자를 복원할까요?',
  restoreDescription:
    '이 환경에서 설정한 담당자가 제거되고 다음 담당자로 돌아갑니다:',
  saved: '“{{step}}”의 담당자를 저장했습니다',
  discardTitle: '변경 사항을 취소할까요?',
  keepEditing: '계속 편집',
  discard: '변경 취소',
  liveHint: '사용 중인 버전입니다. 저장하면 새 신청에 바로 적용됩니다.',
  everyoneLocked:
    '모든 사용자가 신청할 수 있게 하려면 흐름 정의를 변경해야 합니다.',
  applicantReplaced:
    '이 단계는 기본적으로 신청자가 처리합니다. 여기서 선택한 사람이 신청자를 대신합니다.',
  applicantNote: '이 신청을 제출한 사람입니다.',
  needPeople: '조건을 하나 이상 추가하세요.',
  incomplete: '완료되지 않은 조건을 완성하거나 제거하세요.',
  defaultsChanged:
    '흐름의 기본 담당자가 변경되었습니다. 이 환경은 계속 자체 설정을 사용합니다.',
  newDefault: '새 기본값',
  keep: '현재 설정 유지',
  kept: '“{{step}}”의 현재 담당자를 유지합니다',
  missingStep: '담당자를 선택해야 이 버전을 사용할 수 있습니다.',
  unavailableStep:
    '여기서 선택한 역할, 부서 또는 다른 항목이 더 이상 없습니다. 담당자를 다시 선택하세요.',
  adjust: '담당자 조정',
  adjusted: 'V{{no}}을(를) 만들었습니다. 담당자를 변경한 다음 사용하세요.',
  frozenNotice:
    '이미 사용된 버전이라 변경할 수 없습니다. 흐름이 같은 새 버전에서 담당자를 조정하세요. 진행 중인 신청은 원래 버전의 담당자를 유지합니다.',
  frozenStep: '이미 사용된 버전입니다. 새 버전에서 담당자를 조정하세요.',
  activeNotice:
    '사용 중인 버전이며 직접 변경하려면 게시 권한이 필요합니다. 새 버전에서 담당자를 조정한 다음 게시 권한이 있는 사람에게 사용을 요청하세요.',
  activeStep: '사용 중인 버전입니다. 새 버전에서 담당자를 조정하세요.',
  missingNotice: '이 버전을 사용하기 전에 다음 단계의 담당자를 선택하세요.',
  defaultsNotice:
    '다음 단계의 기본 담당자가 변경되었습니다. 이 환경은 계속 자체 설정을 사용합니다.',
  finishEditing: '먼저 담당자 변경을 저장하거나 취소하세요.',
  group_subject: '신청자 관련',
  group_fixed: '특정 담당자',
  group_variables: '양식에서',
  previewFor: '미리 볼 신청자',
  on: '켜짐',
  off: '꺼짐',
  replace: '담당자 일괄 교체',
  replaceTitle: '담당자 교체',
  replaceDescription:
    '이 버전에서 해당 사용자를 지정한 모든 단계에서 다른 사람으로 교체합니다. 역할, 부서 등 다른 조건은 그대로 유지됩니다.',
  replaceFrom: '기존 담당자',
  replaceTo: '새 담당자',
  replaceSteps: '{{name}} 지정 단계: {{steps}}',
  replaceAction: '교체',
  replaced: '{{from}}을(를) {{to}}(으)로 교체했습니다',
  useTitle: 'V{{no}}을(를) 사용할까요?',
  useDescription:
    '새 신청에는 V{{no}}이(가) 사용됩니다. 진행 중인 신청은 원래 버전과 담당자를 유지합니다.',
  samePeople: '담당자만 변경됨, 흐름은 V{{no}}과(와) 같음',
};

export default environmentPeople;
