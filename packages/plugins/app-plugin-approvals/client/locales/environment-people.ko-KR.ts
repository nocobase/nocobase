import type { LocaleResource } from '@nocobase/i18n';

import type admin from './admin.en-US.js';

const environmentPeople: LocaleResource<(typeof admin)['environmentPeople']> = {
  modified: '이 환경에서 수정됨',
  saving: '저장하는 중…',
  autoSaved: '자동 저장됨',
  unsaved: '저장되지 않은 변경 사항',
  saveFailed: '변경 사항이 저장되지 않았습니다.',
  restore: '기본값 복원',
  restored: '“{{step}}”의 담당자를 기본값으로 복원했습니다',
  restoreTitle: '“{{step}}”의 기본 담당자를 복원할까요?',
  restoreDescription:
    '이 환경에서 설정한 담당자가 제거되고 다음 담당자로 돌아갑니다:',
  discard: '변경 취소',
  everyoneLocked:
    '모든 사용자가 신청할 수 있게 하려면 흐름 정의를 변경해야 합니다.',
  applicantNote: '이 신청을 제출한 사람입니다.',
  needPeople: '조건을 하나 이상 추가하세요.',
  defaultsChanged:
    '흐름의 기본 담당자가 변경되었습니다. 이 환경은 계속 자체 설정을 사용합니다.',
  newDefault: '새 기본값',
  keep: '현재 설정 유지',
  kept: '“{{step}}”의 현재 담당자를 유지합니다',
  missingStep: '담당자를 선택해야 이 버전을 사용할 수 있습니다.',
  unavailableStep:
    '여기서 선택한 역할, 부서 또는 다른 항목이 더 이상 없습니다. 담당자를 다시 선택하세요.',
  copy: '새 버전으로 복사',
  copied: 'V{{no}}(으)로 복사했습니다. 아직 사용되지 않습니다.',
  frozenNotice:
    '이미 사용된 버전이라 흐름과 담당자를 변경할 수 없습니다. 새 버전에서는 담당자만 변경할 수 있으며, 사용을 시작하면 새 신청에 적용됩니다.',
  activeNotice:
    '사용 중인 버전이며 직접 변경하려면 게시 권한이 필요합니다. 새 버전에서는 담당자만 변경할 수 있으며, 게시 권한이 있는 사람이 사용을 시작하면 새 신청에 적용됩니다.',
  frozenDraftNotice:
    '이미 사용된 버전이라 흐름과 담당자를 변경할 수 없습니다. 이미 초안 V{{no}}이(가) 있으며 담당자를 계속 설정할 수 있습니다.',
  frozenImportedNotice:
    '이미 사용된 버전이라 흐름과 담당자를 변경할 수 없습니다. 가져온 버전 V{{no}}이(가) 사용 대기 중이며 담당자를 설정할 수 있습니다.',
  frozenDraftsNotice:
    '이미 사용된 버전이라 흐름과 담당자를 변경할 수 없습니다. 게시되지 않은 초안이 이미 {{total}}개 있으며 최신 버전은 V{{no}}입니다.',
  activeDraftNotice:
    '사용 중인 버전이며 직접 변경하려면 게시 권한이 필요합니다. 이미 초안 V{{no}}이(가) 있으며 담당자를 계속 설정할 수 있습니다.',
  activeImportedNotice:
    '사용 중인 버전이며 직접 변경하려면 게시 권한이 필요합니다. 가져온 버전 V{{no}}이(가) 사용 대기 중이며 담당자를 설정할 수 있습니다.',
  activeDraftsNotice:
    '사용 중인 버전이며 직접 변경하려면 게시 권한이 필요합니다. 게시되지 않은 초안이 이미 {{total}}개 있으며 최신 버전은 V{{no}}입니다.',
  openVersion: 'V{{no}} 열기',
  missingNotice: '이 버전을 사용하기 전에 다음 단계의 담당자를 선택하세요.',
  defaultsNotice:
    '다음 단계의 기본 담당자가 변경되었습니다. 이 환경은 계속 자체 설정을 사용합니다.',
  finishEditing: '먼저 담당자 변경을 완료하세요.',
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
