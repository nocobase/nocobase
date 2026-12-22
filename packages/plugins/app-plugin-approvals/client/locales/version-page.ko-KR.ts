import type { LocaleResource } from '@nocobase/i18n';

import type admin from './admin.en-US.js';

const versionPage: LocaleResource<(typeof admin)['versionPage']> = {
  tabs: {
    flow: '프로세스',
  },
  enable: '활성화',
  flowSwitch: '결재 프로세스 활성화',
  invalidVersion: '“{{version}}” 버전이 존재하지 않습니다',
  versionFailed: '이 버전을 불러오지 못했습니다',
  noVersion: '등록된 버전이 없습니다',
  noVersionHint: '저장소에서 정의를 가져와 첫 번째 버전을 만드세요.',
  versions: {
    activate: '이 버전 사용',
    activated: 'V{{no}} 버전을 현재 버전으로 설정했습니다',
    history: '버전 기록',
    viewing: '보는 중',
    view: '보기',
    actionsOf: 'V{{no}} 관리',
    remove: '버전 삭제',
    deleteCurrent: '이 버전을 삭제하려면 먼저 다른 버전을 활성화하세요.',
  },
};

export default versionPage;
