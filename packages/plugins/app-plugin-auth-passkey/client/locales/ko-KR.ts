import type { PasskeyLocaleResource } from './en-US.js';

const koKR: PasskeyLocaleResource = {
  title: '패스키',
  signIn: '패스키로 로그인',
  description:
    '지문, 얼굴, 보안 키로 로그인합니다. 패스키는 사용자가 “{{link}}”에서 직접 추가합니다.',
  errors: {
    cancelled:
      '패스키 요청이 취소되었거나 시간이 초과되었습니다. 다시 시도하세요.',
    notSupported:
      '이 브라우저에서는 패스키를 사용할 수 없습니다. 최신 브라우저에서 HTTPS로 여세요.',
    address:
      '이 주소에서는 패스키를 사용할 수 없습니다. 관리자에게 패스키 도메인과 애플리케이션의 공개 주소를 확인해 달라고 요청하세요.',
    alreadyAdded: '이 기기에는 이미 계정의 패스키가 있습니다.',
    notFound:
      '등록되지 않은 패스키입니다. 다른 방법으로 로그인한 후 다시 추가하세요.',
    verification: '패스키를 확인할 수 없습니다. 다시 시도하세요.',
  },
  panel: {
    title: '패스키',
    intro: '비밀번호 대신 지문, 얼굴, 보안 키로 로그인하세요.',
    empty: '아직 패스키가 없습니다.',
    add: '패스키 추가',
    addTitle: '패스키 추가',
    addDescription:
      '어디에 있는 패스키인지 알 수 있는 이름을 입력한 다음 브라우저의 안내를 따르세요.',
    name: '이름',
    placeholder: '업무용 노트북',
    added: '패스키를 추가했습니다',
    rename: '이름 변경',
    renameTitle: '패스키 이름 변경',
    save: '저장',
    renamed: '패스키 이름을 변경했습니다',
    delete: '삭제',
    deleteTitle: '{{name}} 항목을 삭제할까요?',
    deleteDescription:
      '이 패스키로 더 이상 로그인할 수 없습니다. 기기나 비밀번호 관리자에 남아 있으면 그곳에서도 삭제하세요.',
    deleted: '패스키를 삭제했습니다',
    unnamed: '이름 없는 패스키',
    actions: '{{name}} 작업',
    single: '이 기기 전용',
    multi: '기기 간 동기화 가능',
    backedUp: '백업됨',
    notBackedUp: '백업되지 않음',
    addedAt: '{{date}} 추가',
    cancel: '취소',
    loadFailed: '패스키를 불러올 수 없습니다.',
    retry: '다시 시도',
  },
};

export default koKR;
