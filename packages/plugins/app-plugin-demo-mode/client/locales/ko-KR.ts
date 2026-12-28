import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const koKR: LocaleResource<typeof enUS> = {
  authorization: {
    title: '데모 데이터',
    read: '보기',
    manage: '생성 및 삭제',
    configuration: '데모 설정',
    configure: '설정 변경',
  },
  menu: {
    label: '데모 모드',
    shortLabel: '데모',
    switchAccount: '계정 전환',
    title: '데모 환경입니다',
    description:
      '데이터는 매일 자동으로 초기화되며 변경 사항은 저장되지 않습니다.',
    accountsDescription:
      '아래 계정으로 전환하면 역할마다 무엇을 볼 수 있는지 확인할 수 있습니다.',
    loading: '계정을 불러오는 중…',
  },
  accounts: {
    title: '계정',
    description:
      '원하는 계정으로 데모에 들어가 계정마다 화면이 어떻게 다른지 확인하세요.',
    enter: '들어가기',
    current: '사용 중',
    entering: '들어가는 중…',
    failed: '이 계정으로 들어가지 못했습니다.',
    unavailable: '지금 들어갈 수 있는 계정이 없습니다',
    password: '비밀번호로 로그인',
  },
  refused: {
    title: '데모 환경에서는 변경 사항을 저장할 수 없습니다.',
    description: '그 밖의 기능은 그대로 사용할 수 있습니다.',
  },
  settings: {
    title: '데모 환경',
    refresh: '새로 고침',
    retry: '다시 시도',
    busy: '데모 데이터를 생성하거나 삭제하는 중입니다',
    busyHelp: '진행 중인 데이터 처리가 끝날 때까지 기다려 주세요.',
    disabled: {
      title: '데모용 애플리케이션이 아닙니다',
      help: '데모 모드가 꺼져 있습니다. 배포할 때 NOCOBASE_DEMO_MODE=true로 설정하면 켜집니다.',
    },
    errors: {
      failed: '요청을 처리하지 못했습니다. 다시 시도해 주세요.',
      demoModeRequired: '데모 모드가 켜져 있을 때만 사용할 수 있습니다.',
      signedOut: '세션이 만료되었습니다. 다시 로그인해 주세요.',
      denied: '데모 설정을 볼 권한이 없습니다.',
    },
    data: {
      reset: '데모 데이터 초기화',
      warning: '모든 데모 데이터를 초기 샘플 데이터로 교체합니다.',
      passphrase: '초기화 암호',
      passphraseRequired: '초기화 암호를 입력하세요.',
      confirm: '초기화 확인',
      cancel: '취소',
      invalid: '초기화 암호가 올바르지 않습니다.',
      locked:
        '시도 횟수가 너무 많아 사이트 전체에서 암호를 통한 초기화가 15분 동안 차단됩니다.',
      viewOnly: '읽기 전용',
      title: '데모 데이터',
      state: {
        importing: '생성 중',
        clearing: '삭제 중',
        resetting: '초기화 중',
        failed: '실패',
        ready: '준비됨',
        none: '생성 안 됨',
      },
      presentSummary: '생성 언어: {{language}} · {{time}}',
      resettingSummary:
        '현재 데이터를 삭제한 후 다시 생성합니다. 언어: {{language}}.',
      phase: {
        clearing: '삭제 중',
        generating: '다시 생성 중',
      },
      absentSummary: '생성된 데모 데이터가 없습니다',
      failed: '마지막 처리가 완료되지 않았습니다',
      unavailable: '데모 데이터 없음',
      unavailableHelp:
        '이 애플리케이션에는 데모 데이터 세트가 등록되어 있지 않습니다.',
      failures: {
        DEMO_DATA_INTERRUPTED: '작업이 중단되었습니다. 다시 실행해 주세요.',
        DEMO_DATA_CLEAR_FAILED:
          '데모 데이터를 모두 지우지 못했습니다. 삭제를 완료하려면 다시 시도해 주세요.',
      },
    },
    visitors: {
      unavailable: '지금 들어갈 수 있는 계정이 없습니다',
      title: '계정',
      username: '사용자 이름: {{username}}',
      copyLink: '링크 복사',
      copyLinkFor: '“{{name}}” 계정의 데모 링크 복사',
      openFor: '“{{name}}” 계정으로 데모 열기',
      copied: '복사했습니다',
      copyFailed: '복사하지 못했습니다. 주소 표시줄에서 링크를 복사해 주세요.',
    },
    schedule: {
      title: '일일 초기화',
      description:
        '데모 데이터는 매일 자동으로 초기화됩니다. 초기화 시간은 환경 변수로 설정합니다.',
      time: '시각',
      language: '언어',
      timezone: '시간대',
      next: '다음 초기화: {{time}}',
    },
  },
};

export default koKR;
