import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const koKR: LocaleResource<typeof enUS> = {
  listFeedback: {
    clear: '필터 지우기',
    loading: '불러오는 중',
    refreshFailed: '새로 고치지 못했습니다. 이전 데이터를 표시합니다.',
    retry: '다시 시도',
    retrying: '다시 시도 중…',
    signIn: '로그인',
    forbidden: '접근 권한이 없습니다',
    unauthenticated: '세션이 만료되었습니다',
  },
  pendingFeedback: {
    longWait: '평소보다 오래 걸리고 있습니다. 조금 더 기다려 주세요.',
    working: '처리 중…',
  },
  status: { loading: '불러오는 중', refreshing: '새로 고치는 중' },
  storage: {
    title: '파일 스토리지',
    navDescription:
      '업로드한 파일의 저장 위치와 파일을 저장하는 기능을 확인합니다.',
    description: '파일의 저장 위치를 관리하고 디스크별 사용 기능을 확인합니다.',
    checkAction: '스토리지 점검',
    configureAction: '스토리지 설정',
    separator: ', ',
    refresh: '새로 고침',
    refreshErrors: {
      failed: '새로 고치지 못했습니다. 마지막으로 불러온 데이터를 표시합니다.',
      forbidden:
        '파일 스토리지를 볼 권한이 없어졌습니다. 마지막으로 불러온 데이터를 표시합니다.',
      unauthenticated:
        '세션이 만료되었습니다. 새로 고치려면 다시 로그인해 주세요. 마지막으로 불러온 데이터를 표시합니다.',
    },
    justNow: '방금',
    back: '파일 스토리지로 돌아가기',
    tabs: { disks: '스토리지', usages: '사용 기능' },
    hints: {
      title_one: '확인할 사항 {{count}}건',
      title_other: '확인할 사항 {{count}}건',
      incomplete:
        '“{{disk}}” 디스크의 설정이 완료되지 않았습니다({{problems}}). 사용하지 않는 동안에는 문제가 없지만 저장 위치로 선택하면 오류가 발생합니다.',
    },
    columns: {
      name: '이름',
      type: '유형 및 위치',
      visibility: '공개 범위',
      maxFileSize: '최대 파일 크기',
      usages: '사용 기능',
      status: '상태',
      feature: '기능',
      collection: '파일 테이블',
      disk: '저장 위치',
      download: '다운로드',
      files: '파일',
      actions: '관리',
    },
    default: '기본값',
    builtin: '내장',
    builtinHelp:
      '시스템 내장 스토리지입니다. 보호되어 있어 삭제할 수 없습니다.',
    usageCount_one: '기능 {{count}}개',
    usageCount_other: '기능 {{count}}개',
    drivers: { custom: '사용자 정의 드라이버' },
    location: {
      inApp: '{{path}}(애플리케이션 디렉터리 내)',
      outsideApp: '애플리케이션 디렉터리 외부',
      bucketMissing: 'bucket 미설정',
      endpoint: '엔드포인트 {{host}}',
      domain: '도메인 {{host}}',
      unknown: '코드에서 설정',
      notDescribed: '플러그인에서 제공한 설명 없음',
    },
    visibility: {
      private: '비공개',
      public: '공개',
      privateLong: '비공개: 애플리케이션을 통해서만 다운로드할 수 있습니다',
      publicLong: '공개: URL을 아는 사람은 누구나 다운로드할 수 있습니다',
      unknown: '드라이버에 따라 다름',
    },
    urls: {
      application: '애플리케이션을 통해 제공(스트림)',
      public: '공개 URL',
      signed: '유효 기간이 있는 서명된 URL',
    },
    status: {
      ok: '읽기 및 쓰기 정상',
      failed: '점검 실패',
      incomplete: '설정 미완료',
      unchecked: '점검 안 함',
      checkedAgo: '마지막 점검: {{time}}',
    },
    problems: {
      LOCATION_MISSING: 'location 미설정',
      BUCKET_MISSING: 'bucket 미설정',
      REGION_MISSING: 'region 미설정',
      CREDENTIALS_MISSING: '자격 증명 미설정',
      REGION_INVALID: 'region은 oss-<region> 형식이어야 함',
      CREDENTIALS_INVALID: '자격 증명이 잘못되었거나 두 가지 방식이 섞여 있음',
      SETTINGS_INVALID: 'timeout 또는 domain 값이 잘못됨',
      NOT_LOADED: '애플리케이션에서 불러오지 못함',
      DRIVER_NOT_REGISTERED:
        '이 스토리지 유형을 제공하는 플러그인이 설치되지 않았거나 사용 설정되지 않음',
    },
    sources: {
      code: '코드',
      config: '설정 파일',
      default: '기본값',
      store: '설정 페이지',
    },
    settings: {
      driver: '유형',
      location: '위치',
      visibility: '공개 범위',
      maxFileSize: '최대 파일 크기',
      urls: '다운로드 링크',
    },
    backToList: '파일 스토리지',
    defaultSubtitle: '새로 업로드하는 파일은 기본적으로 여기에 저장됩니다.',
    notDefaultSubtitle: '이 디스크를 지정한 기능만 사용합니다.',
    notFound: '“{{disk}}” 디스크가 설정되어 있지 않습니다.',
    configuration: '기본 설정',
    rowActions: '“{{disk}}” 작업',
    viewDetails: '설정 및 진단 보기',
    unavailableActions: '현재 사용할 수 없는 작업',
    howToChange: '변경 방법',
    howToChangeIntro:
      '`config.yml`에서 `drive.disks.{{disk}}`을(를) 설정한 후 애플리케이션을 다시 배포하세요.',
    howToChangeNote:
      'Alibaba Cloud OSS(`oss`)와 사용자 정의 드라이버도 사용할 수 있습니다. 변경한 후 다시 배포하고, 리버스 프록시의 요청 본문 크기 제한도 최대 파일 크기 이상으로 설정하세요.',
    snippet: {
      copy: '복사',
      copied: '복사했습니다',
      copyFailed: '복사하지 못했습니다',
      default: '새 파일의 저장 위치. 기존 파일은 옮기지 않습니다',
      location: '디렉터리(애플리케이션 디렉터리 기준 상대 경로)',
      endpoint: 'S3 호환 서비스를 사용할 때만',
      ossRegion: '항상 oss-<region> 형식',
      ossDomain: '사용자 지정 HTTPS 도메인(선택 사항)',
      custom: '이 디스크의 드라이버는 코드에 정의되어 있습니다',
      maxFileSize: '파일 하나의 최대 크기(MB)',
      s3Credentials:
        '생략하면 IAM 역할 등 AWS SDK의 기본 인증 방식을 사용합니다',
      ossCredentials:
        '키 대신 provider: aliyun-ecs-ram-role을 지정할 수 있습니다(함께 사용할 수 없음)',
    },
    check: {
      title: '읽기 및 쓰기 점검',
      run: '디스크 점검',
      all: '모든 디스크 점검',
      announce: '{{disk}}: {{result}}',
      announceAll:
        '모든 디스크를 점검했습니다. 정상 {{ok}}개, 실패 또는 미실행 {{failed}}개.',
      leftBehind:
        '“{{key}}” 임시 파일이 디스크에 남아 있습니다. 직접 삭제해 주세요.',
      stepStatus: { passed: '통과', failed: '실패', skipped: '건너뜀' },
      running: '점검 중…',
      failed: '점검을 실행하지 못했습니다.',
      never: '이 인스턴스가 시작된 이후 점검한 적이 없는 디스크입니다.',
      scope:
        '디스크의 `nocobase-check/` 디렉터리에서 임시 파일 하나만 쓰고 읽은 후 삭제하며, 업무 파일은 건드리지 않습니다. 인스턴스가 여러 개이면 이 인스턴스만 점검합니다.',
      steps: {
        write: '임시 파일 쓰기',
        read: '다시 읽어 내용 비교',
        url: '다운로드 링크 만들기',
        delete: '임시 파일 삭제',
        existing: '기존 파일 읽기',
      },
      details: {
        bytes: '{{bytes}}바이트가 일치합니다',
        APPLICATION: '애플리케이션을 통해 제공',
        PUBLIC: '공개 URL을 만들었습니다',
        SIGNED: '서명된 URL을 만들었습니다',
        deleted: '삭제했습니다',
        skipped: '건너뜀',
        existing: '기존 파일을 읽을 수 있습니다',
      },
      reasons: {
        CONFIG_INCOMPLETE: '설정이 완료되지 않았습니다: {{detail}}',
        DISK_UNAVAILABLE: '디스크를 열지 못했습니다',
        WRITE_FAILED: '파일을 쓰지 못했습니다',
        READ_FAILED: '파일을 읽지 못했습니다',
        CONTENT_MISMATCH: '읽어 온 내용이 기록한 내용과 다릅니다',
        URL_FAILED: '링크를 만들지 못했습니다',
        DELETE_FAILED: '파일을 삭제하지 못했습니다',
        unknown: '실패',
        EXISTING_FILE_UNREADABLE: '이 설정으로는 기존 파일을 읽지 못했습니다',
        EXISTING_FILES_UNKNOWN:
          '이 디스크의 기존 파일 목록을 가져오지 못했습니다',
      },
    },
    usedBy: '이 디스크를 사용하는 기능',
    noUsagesOnDisk: '이 디스크에 파일을 저장하는 기능이 없습니다',
    download: { authenticated: '로그인 및 권한 필요', public: '공개 링크' },
    diskDefault: '기본값({{disk}})',
    diskConfig: '{{path}} → {{disk}}',
    diskConfigDefault: '{{path}} → 기본값({{disk}})',
    plugin: '“{{plugin}}” 플러그인',
    application: '애플리케이션',
    filesValue_one: '파일 {{files}}개({{size}})',
    filesValue_other: '파일 {{files}}개({{size}})',
    filesUnavailable: '집계하지 못했습니다',
    empty: {
      title: '파일을 저장하는 기능이 없습니다',
      defaultDisk:
        '스토리지 설정은 이미 적용되어 있습니다. 앞으로 추가되는 파일 테이블은 기본적으로 “{{disk}}” 디스크에 파일을 저장합니다.',
    },
    notes: {
      changeDefault:
        '기본 디스크를 바꿔도 새로 업로드하는 파일에만 적용됩니다.',
      deleteRecords: '레코드를 삭제해도 디스크의 파일은 삭제되지 않습니다.',
      publicLinks:
        '공개 링크는 아는 사람이면 로그인하지 않고도 열 수 있습니다. 민감한 파일은 인증을 거치는 플러그인 자체 경로로 제공하세요.',
      noBrowser:
        '모든 파일을 한곳에서 보는 화면은 없습니다. 파일은 각 기능에 속하며 해당 기능의 권한에 따라 볼 수 있습니다.',
      readOnly:
        '사용 기능(파일 테이블, 디스크, 다운로드 방식)은 플러그인이나 애플리케이션 코드에서 선언합니다. 이 목록은 읽기 전용이며 여기서 파일 테이블을 만들 수 없습니다.',
    },
    loadFailed: '파일 스토리지를 불러오지 못했습니다',
    noDisks: {
      title: '설정된 디스크가 없습니다',
      description:
        '`config.yml` 파일의 `drive.disks`에 디스크를 추가한 후 다시 배포하세요.',
    },
    filesOnDisk: '{{disk}}: {{files}}',
    actions: {
      add: '스토리지 추가',
      edit: '편집',
      default: '기본값으로 설정',
      restore: '배포 설정 복원',
      delete: '삭제',
    },
    readonly: {
      storeDisabled:
        '이 애플리케이션은 실행 중 설정 저장이 꺼져 있어 여기에서 스토리지를 변경할 수 없습니다. `config.yml`을 변경한 후 다시 배포하세요.',
      locked:
        '배포에서 이 설정을 잠갔기 때문에 여기에서 스토리지를 변경할 수 없습니다.',
      notWritable:
        '배포에서 이 설정의 저장을 허용하지 않기 때문에 여기에서 스토리지를 변경할 수 없습니다.',
    },
    reasons: {
      builtin: '애플리케이션에 내장된 디스크입니다.',
      code: '애플리케이션 코드에서 정의한 디스크입니다.',
      incomplete: '먼저 배포에서 설정을 완료하세요.',
      driver:
        '이 스토리지 유형을 제공하는 플러그인이 설치되지 않았거나 사용 설정되지 않았습니다.',
      locked: '배포에서 이 설정을 잠갔습니다.',
      storeDisabled: '실행 중 설정 저장이 꺼져 있습니다.',
      notWritable: '이 설정은 여기에서 저장할 수 없습니다.',
      deployment: '배포에서 정의한 디스크입니다. 배포에서 제거하세요.',
      readonly: '이 디스크는 여기에서 변경할 수 없습니다.',
      default: '기본 디스크입니다. 먼저 다른 기본 디스크를 선택하세요.',
      referenced:
        '{{settings}} 설정에서 사용 중입니다. 먼저 해당 설정을 변경하세요.',
      written: '새 파일을 이 디스크에 저장하는 기능이 있습니다.',
      hasFiles: '이 디스크에 아직 파일이 있습니다.',
      unknown: '이 디스크의 파일 수를 확인하지 못했습니다.',
      notPrivate: '비공개 디스크만 기본값으로 설정할 수 있습니다.',
      notConfigured: '먼저 설정을 완료하세요.',
      checkFailed: '마지막 점검에 실패했습니다. 먼저 디스크를 다시 점검하세요.',
      restorePublic:
        '기본 디스크이며, 복원하면 공개로 바뀝니다. 먼저 다른 기본 디스크를 선택하세요.',
    },
    failures: {
      network: '서버에 연결하지 못했습니다. 연결을 확인하고 다시 시도하세요.',
      conflict:
        '다른 사용자가 설정을 변경했습니다. 최신 설정을 불러왔으니 확인한 후 다시 시도하세요.',
      check: '저장하지 않았습니다. 스토리지가 점검을 통과하지 못했습니다.',
      overlap:
        '이 디렉터리는 “{{disk}}” 디스크의 디렉터리와 겹칩니다. 다른 이름을 선택하세요.',
      notDeletable: '디스크를 삭제하지 않았습니다. {{reason}}',
      notFound: '이 디스크는 더 이상 존재하지 않습니다.',
      notPrivate: '비공개 디스크만 기본값으로 설정할 수 있습니다.',
      readonly: '이 디스크는 여기에서 변경할 수 없습니다.',
      busy: '다른 변경 사항을 저장하고 있습니다. 잠시 후 다시 시도하세요.',
      unsealed:
        '이 애플리케이션에 암호화 키가 없어 자격 증명을 저장할 수 없습니다. 서버 관리자에게 설정을 요청하세요.',
      forbidden: '파일 스토리지를 변경할 권한이 없습니다.',
      unauthenticated: '세션이 만료되었습니다. 다시 로그인하세요.',
      failed: '문제가 발생했습니다. 저장된 내용이 없습니다.',
    },
    form: {
      addTitle: '스토리지 추가',
      editTitle: '스토리지 편집',
      addDescription: '저장하기 전에 이 설정으로 스토리지를 실제로 점검합니다.',
      type: '스토리지 유형',
      name: '이름',
      namePlaceholder: '이름',
      nameHelp:
        '영문자로 시작하고 영문자, 숫자, 하이픈, 밑줄을 사용할 수 있습니다. 나중에 변경할 수 없습니다.',
      advanced: '고급 설정',
      choose: '선택하세요',
      fixed: '디스크를 만든 후에는 변경할 수 없습니다.',
      setByDeployment: '배포에서 설정한 값입니다.',
      builtin: '내장 스토리지이므로 최대 파일 크기만 변경할 수 있습니다.',
      defaultPrivate:
        '기본 스토리지는 비공개여야 합니다. 공개로 변경하려면 먼저 다른 스토리지를 기본값으로 설정하세요.',
      addressChanged: '주소가 변경되었습니다. 키를 다시 입력하세요.',
      secretSet: '설정됨. 비워 두면 그대로 유지됩니다.',
      secretRemoved: '저장하면 제거됩니다',
      removeSecret: '제거',
      removeSecretOf: '{{field}} 제거',
      keepSecret: '유지',
      keepSecretOf: '{{field}} 유지',
      test: '연결 테스트',
      testOk: '정상적으로 연결됩니다.',
      testFailed: '연결 테스트에 실패했습니다.',
      close: '닫기',
      cancel: '취소',
      add: '추가',
      save: '저장',
      discardTitle: '저장하지 않은 변경 사항을 취소할까요?',
      discardDescription:
        '변경 사항이 아직 저장되지 않았으며 취소하면 사라집니다.',
      discard: '변경 사항 취소',
      keepEditing: '계속 편집',
      errors: {
        required: '값을 입력하세요.',
        name: '영문자로 시작하고 영문자, 숫자, 하이픈, 밑줄만 사용하여 100자 이내로 입력하세요.',
        nameTaken: '같은 이름의 디스크가 이미 있습니다.',
        number: '숫자를 입력하세요.',
        min: '{{min}} 이상의 값을 입력하세요.',
        max: '{{max}} 이하의 값을 입력하세요.',
      },
    },
    confirm: {
      visibility: {
        public: {
          title: '공개로 변경할까요?',
          description:
            '공개 범위를 변경해도 이 스토리지에 이미 있는 파일의 권한은 자동으로 일괄 변경되지 않습니다. 공개로 변경하면 기존 비공개 파일이 노출되고 새로 업로드하는 파일도 공개됩니다.',
          confirm: '공개로 변경',
        },
        private: {
          title: '비공개로 변경할까요?',
          description:
            '공개 범위를 변경해도 이 스토리지에 이미 있는 파일의 권한은 자동으로 일괄 변경되지 않습니다. 비공개로 변경하면 기존 공개 직접 링크를 더 이상 사용할 수 없습니다.',
          confirm: '비공개로 변경',
        },
      },
      default: {
        title: '“{{disk}}” 디스크를 기본값으로 설정할까요?',
        description:
          '기본 디스크를 사용하는 새 업로드는 “{{current}}” 대신 “{{disk}}”에 저장됩니다. 기존 파일은 이동하지 않습니다. 설정하기 전에 디스크를 점검합니다.',
      },
      restore: {
        title: '“{{disk}}” 디스크의 배포 설정을 복원할까요?',
        description:
          '이 페이지에서 저장한 변경 사항을 버리고 배포 설정을 다시 사용합니다. 복원하기 전에 디스크를 점검합니다.',
      },
      delete: {
        title: '“{{disk}}” 디스크를 삭제할까요?',
        description:
          '설정만 삭제합니다. 스토리지에 있는 내용은 그대로 유지됩니다.',
      },
    },
    saved: {
      added: '“{{disk}}” 스토리지를 추가했습니다',
      updated: '“{{disk}}” 스토리지를 업데이트했습니다',
      default: '“{{disk}}” 디스크를 기본값으로 설정했습니다',
      restore: '“{{disk}}” 디스크의 배포 설정을 복원했습니다',
      delete: '“{{disk}}” 스토리지를 삭제했습니다',
      later: '애플리케이션을 다시 시작하면 적용됩니다.',
      shadowed: '배포에서 다른 값을 설정하여 해당 값이 계속 적용됩니다.',
    },
  },
  'files.ooxmlLoadFailed':
    '이 Office 파일(Office Open XML)을 표시하지 못했습니다.',
  'files.ooxmlLoadTimedOut':
    '{{minutes}}분 안에 미리 보기를 불러오지 못했습니다.',
  'files.previewRequestFailed': '미리 보기를 가져오지 못했습니다({{status}}).',
  uploadFailed: '파일을 업로드하지 못했습니다.',
  fileLimitReached: '파일을 더 추가할 수 없습니다. 최대 개수에 도달했습니다.',
  fileTooLarge: '파일 크기가 제한을 초과했습니다.',
  fileTypeNotAllowed: '허용되지 않는 파일 형식입니다.',
  removalFailed: '파일을 삭제하지 못했습니다.',
  urlNotAllowed: '허용되지 않는 파일 URL입니다.',
  downloadFailed: '파일을 다운로드하지 못했습니다.',
  invalidUrl: '파일 URL이 없거나 허용되지 않습니다.',
  pdfPreviewFailed: 'PDF 미리 보기를 불러오지 못했습니다.',
  pdfPreviewMarkup: '파일 URL에서 PDF가 아닌 HTML 또는 XML을 받았습니다.',
  previewFailed: '파일 미리 보기를 불러오지 못했습니다.',
  'files.empty': '파일이 없습니다',
  'files.preview': '미리 보기',
  'files.download': '다운로드',
  'files.remove': '삭제',
  'files.chooseMany': '파일 선택',
  'files.chooseOne': '파일 선택',
  'files.retry': '다시 시도',
  'files.done': '완료',
  'files.uploading': '업로드 중',
  'files.failed': '실패',
  'files.pending': '대기 중',
  'files.previous': '이전 파일',
  'files.next': '다음 파일',
  'files.loadingPreview': '미리 보기를 불러오는 중…',
  'files.downloadFile': '파일 다운로드',
  'files.previewUnavailable': '미리 볼 수 없는 파일 형식입니다.',
  'files.imageFailed':
    '이미지를 표시하지 못했습니다. 손상되었거나 지원하지 않는 형식일 수 있습니다.',
  'files.officeFailed': 'Office Online에서 이 파일을 불러오지 못했습니다.',
  'files.officeUrl':
    'Office Online을 사용하려면 인터넷에서 접근할 수 있는 파일의 절대 URL이 필요합니다.',
  'files.cancelFile': '“{{filename}}” 업로드 취소',
  'files.status.uploading': '업로드 중',
  'files.status.pending': '대기 중',
  'files.status.error': '실패',
};

export default koKR;
