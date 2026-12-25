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
    empty: '데이터가 없습니다',
    noResults: '결과가 없습니다',
    forbidden: '접근 권한이 없습니다',
    unauthenticated: '세션이 만료되었습니다',
    failed: '목록을 불러오지 못했습니다',
  },
  pendingFeedback: {
    longWait: '평소보다 오래 걸리고 있습니다. 조금 더 기다려 주세요.',
    working: '처리 중…',
  },
  status: {
    loading: '불러오는 중',
    refreshing: '새로 고치는 중',
  },
  storage: {
    title: '파일 스토리지',
    navDescription:
      '업로드한 파일의 저장 위치와 파일을 저장하는 기능을 확인합니다.',
    description: '스토리지 설정과 디스크별 사용 기능을 확인합니다.',
    checkAction: '스토리지 점검',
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
    emptyDisks:
      '설정된 디스크가 없습니다. `config.yml` 파일의 `drive.disks`에 디스크를 추가한 후 다시 배포하세요.',
    tabs: { disks: '스토리지', usages: '사용 기능' },
    hints: {
      title_one: '확인할 사항 {{count}}건',
      title_other: '확인할 사항 {{count}}건',
      incomplete:
        '“{{disk}}” 디스크의 설정이 완료되지 않았습니다({{problems}}). 사용하지 않는 동안에는 문제가 없지만 저장 위치로 선택하면 오류가 발생합니다.',
    },
    columns: {
      name: '이름',
      type: '유형 · 위치',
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
    usageCount_one: '기능 {{count}}개',
    usageCount_other: '기능 {{count}}개',
    drivers: {
      fs: '로컬 디스크',
      s3: 'S3 호환 스토리지',
      oss: 'Alibaba Cloud OSS',
      custom: '사용자 정의 드라이버',
    },
    location: {
      inApp: '{{path}}(애플리케이션 디렉터리 내)',
      outsideApp: '애플리케이션 디렉터리 외부',
      bucketMissing: 'bucket 미설정',
      endpoint: '엔드포인트 {{host}}',
      domain: '도메인 {{host}}',
      unknown: '코드에서 설정',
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
    },
    sources: { code: '코드', config: '설정 파일', default: '기본값' },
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
      stepStatus: {
        passed: '통과',
        failed: '실패',
        skipped: '건너뜀',
      },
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
      },
      details: {
        bytes: '{{bytes}}바이트가 일치합니다',
        APPLICATION: '애플리케이션을 통해 제공',
        PUBLIC: '공개 URL을 만들었습니다',
        SIGNED: '서명된 URL을 만들었습니다',
        deleted: '삭제했습니다',
        skipped: '건너뜀',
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
      },
    },
    usedBy: '이 디스크를 사용하는 기능',
    noUsagesOnDisk: '이 디스크에 파일을 저장하는 기능이 없습니다',
    download: {
      authenticated: '로그인 및 권한 필요',
      public: '공개 링크',
    },
    diskDefault: '기본값({{disk}})',
    diskConfig: '{{path}} → {{disk}}',
    diskConfigDefault: '{{path}} → 기본값({{disk}})',
    plugin: '“{{plugin}}” 플러그인',
    application: '애플리케이션',
    filesValue_one: '파일 {{files}}개 · {{size}}',
    filesValue_other: '파일 {{files}}개 · {{size}}',
    filesUnavailable: '집계하지 못했습니다',
    empty: {
      title: '파일을 저장하는 기능이 없습니다',
      description:
        '파일 테이블은 플러그인이나 애플리케이션 코드에서 만듭니다. 프로젝트, 지식 베이스, 에이전트처럼 첨부 파일을 사용하는 플러그인을 설치하면 별도 설정 없이 여기에 표시됩니다.',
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
