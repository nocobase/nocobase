import auditLabels from '../../locales/ko-KR.js';
import type { LocaleResource } from '@nocobase/i18n';

import enUS from './en-US.js';
import { untranslated } from './untranslated.js';

// Apart from where the key rules come from and how they are saved, the API keys pages are not translated into this
// language yet and show in English.
const resource: LocaleResource<typeof enUS> = {
  ...untranslated(enUS, 'ko-KR', {
    rules: {
      restored: '규칙을 복원했습니다',
      allowed: '허용',
      notAllowed: '허용 안 함',
      sourceLabel: '출처:',
      source: {
        default: '기본값',
        config: 'config.yml',
        environment: '환경 변수',
        store: '이 페이지에서 저장',
        code: '애플리케이션 코드',
      },
      reason: {
        environment: '이 규칙을 바꾸려면 {{name}}을(를) 변경하세요.',
        locked: '배포에서 잠겨 있습니다(config.locked).',
        notWritable: '배포에서 설정되었습니다. config.yml에서 변경하세요.',
      },
      restoreConfig: 'config.yml 값으로 복원({{value}})',
      restoreDefault: '기본값으로 복원({{value}})',
      storeDisabled:
        '이 애플리케이션은 실행 중에 설정을 저장하지 않습니다(config.store.type: none). config.yml 또는 API_KEYS_* 환경 변수에서 규칙을 변경한 뒤 다시 시작하세요.',
      shadowed: '저장했지만 환경 변수의 값이 계속 사용됩니다: {{names}}.',
      errors: {
        conflict:
          '다른 사람이 먼저 설정을 변경했습니다. 최신 규칙을 불러왔으니 확인 후 다시 저장하세요.',
        conflictPending:
          '다른 사람이 먼저 설정을 변경했지만 이 서버가 아직 그 변경을 읽지 못했습니다. 변경 내용은 그대로 있으니 잠시 후 다시 저장하세요.',
        readOnly: '이 애플리케이션은 실행 중에 규칙을 저장할 수 없습니다.',
        locked: '변경한 규칙이 배포에서 잠겨 있습니다.',
        invalid:
          '허용 범위를 벗어난 규칙이 있습니다. 값을 확인하고 다시 저장하세요.',
        forbidden: '규칙을 변경할 권한이 없습니다.',
        failed: '규칙을 저장하지 못했습니다.',
      },
      leave: {
        title: '저장하지 않은 변경 사항을 버릴까요?',
        description: '키 규칙 변경 사항이 저장되지 않았습니다.',
        keep: '계속 편집',
        discard: '변경 사항 버리기',
      },
    },
  }),
  ...auditLabels,
};

export default resource;
