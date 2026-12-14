import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const koKR: LocaleResource<typeof enUS> = {
  listFeedback: {
    clear: '필터 지우기',
    loading: '로딩 중',
    refreshFailed: '새로 고침 실패, 이전 데이터를 표시합니다',
    retry: '다시 시도',
    retrying: '다시 시도 중…',
    signIn: '로그인',
    empty: '아직 데이터가 없습니다',
    noResults: '결과 없음',
    forbidden: '접근 거부됨',
    unauthenticated: '세션이 만료되었습니다',
    failed: '목록을 불러올 수 없습니다',
  },
  pendingFeedback: {
    longWait: '평소보다 오래 걸리고 있습니다. 계속 기다리셔도 됩니다.',
    working: '처리 중…',
  },
  status: {
    loading: '로딩 중',
    refreshing: '새로 고치는 중',
  },
  storage: {
    title: '파일 저장소',
    navDescription: '업로드된 파일이 저장되는 위치와 파일을 저장하는 기능',
    description: '저장소 설정과 각 디스크를 사용하는 기능을 확인하세요.',
    checkAction: '저장소 확인',
    refresh: '새로 고침',
    refreshing: '새로 고치는 중…',
    refreshErrors: {
      failed:
        '새로 고침에 실패했습니다. 마지막으로 불러온 데이터를 표시합니다.',
      forbidden:
        '파일 스토리지를 볼 권한이 더 이상 없습니다. 마지막으로 불러온 데이터를 표시합니다.',
      unauthenticated:
        '세션이 만료되었습니다. 다시 로그인한 뒤 새로 고치세요. 마지막으로 불러온 데이터를 표시합니다.',
    },
    justNow: '방금',
    back: '파일 스토리지로 돌아가기',
    emptyDisks:
      '구성된 디스크가 없습니다. `drive.disks`(`config.yml` 내)에 디스크를 추가하고 다시 배포하세요.',
    tabs: { disks: '저장소', usages: '사용 기능' },
    hints: {
      title_one: '알림 {{count}}개',
      title_other: '알림 {{count}}개',
      incomplete:
        '디스크 {{disk}}의 설정이 완전하지 않습니다({{problems}}). 사용되지 않는 동안에는 문제가 없지만 선택되면 실패합니다.',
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
      setting: '설정',
      value: '현재 값',
      source: '출처',
      actions: '작업',
    },
    default: '기본',
    usageCount_one: '기능 {{count}}개',
    usageCount_other: '기능 {{count}}개',
    drivers: {
      fs: '로컬 디스크',
      s3: 'S3 호환 저장소',
      oss: 'Alibaba Cloud OSS',
      custom: '사용자 정의 드라이버',
    },
    location: {
      inApp: '{{path}}(애플리케이션 디렉터리 내)',
      outsideApp: '애플리케이션 디렉터리 밖',
      bucketMissing: 'bucket 미설정',
      endpoint: '엔드포인트 {{host}}',
      domain: '도메인 {{host}}',
      unknown: '코드에서 설정',
    },
    visibility: {
      private: '비공개',
      public: '공개',
      privateLong: '비공개: 애플리케이션을 통해서만 다운로드',
      publicLong: '공개: URL을 아는 누구나 다운로드 가능',
      unknown: '드라이버가 결정',
    },
    urls: {
      application: '애플리케이션이 제공(stream)',
      public: '공개 URL',
      signed: '만료되는 서명된 URL',
    },
    status: {
      ok: '읽기/쓰기 정상',
      failed: '확인 실패',
      incomplete: '설정 불완전',
      unchecked: '확인 안 됨',
      checkedAgo: '{{time}} 확인',
    },
    problems: {
      LOCATION_MISSING: 'location이 비어 있음',
      BUCKET_MISSING: 'bucket이 비어 있음',
      REGION_MISSING: 'region이 비어 있음',
      CREDENTIALS_MISSING: '자격 증명 없음',
      REGION_INVALID: 'region은 oss-<region> 형식이어야 합니다',
      CREDENTIALS_INVALID: '자격 증명이 두 가지 출처를 섞었거나 잘못되었습니다',
      SETTINGS_INVALID: 'timeout 또는 domain이 잘못되었습니다',
      NOT_LOADED: '애플리케이션에 로드되지 않음',
    },
    sources: { code: '코드', config: '설정', default: '기본값' },
    settings: {
      driver: '유형',
      location: '위치',
      visibility: '공개 범위',
      maxFileSize: '최대 파일 크기',
      urls: '다운로드 링크',
    },
    backToList: '파일 저장소',
    defaultSubtitle: '새로 업로드되는 파일은 기본적으로 여기에 저장됩니다.',
    notDefaultSubtitle: '이 디스크를 지정한 기능만 사용합니다.',
    notFound: '디스크 {{disk}}이(가) 설정되어 있지 않습니다.',
    howToChange: '변경 방법',
    howToChangeNote:
      'Alibaba Cloud OSS(`oss`)와 사용자 정의 드라이버도 지원됩니다. 변경 후 다시 배포하고, 리버스 프록시의 요청 본문 제한을 최대 파일 크기 이상으로 늘리세요.',
    snippet: {
      copy: '복사',
      copied: '복사됨',
      copyFailed: '복사하지 못했습니다',
      default: '새 업로드가 저장되는 곳이며, 기존 파일은 옮겨지지 않습니다',
      location: '애플리케이션 디렉터리 기준의 상대 디렉터리',
      endpoint: 'S3 호환 서비스에만 사용',
      ossRegion: '항상 oss-<region> 형식',
      ossDomain: '선택 사항인 사용자 지정 HTTPS 도메인',
      custom: '이 디스크의 드라이버는 코드에서 정의됩니다',
      maxFileSize: '파일 하나의 최대 크기(MB)',
      s3Credentials:
        '생략하면 IAM 역할 등 AWS SDK의 기본 자격 증명 체인을 사용합니다',
      ossCredentials:
        '키 대신 provider: aliyun-ecs-ram-role을 사용할 수 있으며, 둘을 함께 쓸 수 없습니다',
    },
    check: {
      title: '확인',
      run: '확인',
      rerun: '다시 확인',
      all: '모든 디스크 점검',
      allRunning: '디스크 점검 중…',
      runDisk: '{{disk}} 점검',
      announce: '{{disk}}: {{result}}',
      announceAll:
        '모든 디스크를 점검했습니다. 정상: {{ok}}, 실패 또는 실행 안 됨: {{failed}}.',
      leftBehind:
        '임시 파일 {{key}}이(가) 디스크에 남아 있습니다. 직접 삭제하세요.',
      stepStatus: {
        passed: '통과',
        failed: '실패',
        skipped: '건너뜀',
      },
      running: '확인 중…',
      failed: '확인을 실행할 수 없습니다.',
      never: '이 인스턴스가 시작된 후 이 디스크는 아직 확인되지 않았습니다.',
      scope:
        '디스크의 `nocobase-check/` 디렉터리에 있는 임시 파일 하나만 쓰고, 읽고, 삭제하며 업무 파일은 건드리지 않습니다. 인스턴스가 여러 개이면 이 인스턴스만 확인합니다.',
      steps: {
        write: '임시 파일 쓰기',
        read: '다시 읽어 내용 비교',
        url: '다운로드 링크 생성',
        delete: '임시 파일 삭제',
      },
      details: {
        bytes: '{{bytes}}바이트 일치',
        APPLICATION: '애플리케이션을 통해 제공',
        PUBLIC: '공개 URL 생성됨',
        SIGNED: '서명된 URL 생성됨',
        deleted: '삭제됨',
        skipped: '건너뜀',
      },
      reasons: {
        CONFIG_INCOMPLETE: '설정 불완전: {{detail}}',
        DISK_UNAVAILABLE: '디스크를 열 수 없음',
        WRITE_FAILED: '쓰기 실패',
        READ_FAILED: '읽기 실패',
        CONTENT_MISMATCH: '다시 읽은 내용이 다름',
        URL_FAILED: '링크를 생성할 수 없음',
        DELETE_FAILED: '삭제 실패',
        unknown: '실패',
      },
    },
    usedBy: '이 디스크를 사용하는 기능',
    noUsagesOnDisk: '이 디스크에 파일을 저장하는 기능이 없습니다.',
    download: {
      authenticated: '로그인 및 권한 필요',
      public: '공개 링크',
    },
    diskDefault: '기본({{disk}})',
    diskConfig: '{{path}} → {{disk}}',
    diskConfigDefault: '{{path}} → 기본({{disk}})',
    plugin: '{{plugin}} 플러그인',
    application: '애플리케이션',
    filesValue_one: '파일 {{files}}개 · {{size}}',
    filesValue_other: '파일 {{files}}개 · {{size}}',
    filesUnavailable: '집계할 수 없음',
    empty: {
      title: '아직 파일을 저장하는 기능이 없습니다',
      description:
        '파일 테이블은 플러그인이나 애플리케이션 코드가 만듭니다. 첨부 파일이 있는 플러그인(프로젝트, 지식 베이스, 에이전트 등)을 설치하면 추가 설정 없이 여기에 표시됩니다.',
      defaultDisk:
        '저장소 설정은 계속 적용됩니다. 나중에 추가되는 파일 테이블은 기본적으로 {{disk}}에 파일을 저장합니다.',
    },
    notes: {
      changeDefault: '기본 저장소 변경은 새로 업로드하는 파일에만 적용됩니다.',
      deleteRecords: '레코드를 삭제해도 디스크에서 파일이 삭제되지는 않습니다.',
      publicLinks:
        '공개 링크는 로그인 없이 링크를 아는 누구나 열 수 있습니다. 민감한 파일은 플러그인 자체의 인증된 경로로 제공해야 합니다.',
      noBrowser:
        '전역 파일 탐색기는 없습니다. 파일은 각 기능에 속하며 각 기능의 권한에 따라 조회합니다.',
      readOnly:
        '사용 기능은 플러그인이나 애플리케이션 코드가 선언합니다(파일 테이블, 디스크, 다운로드 방식). 이 목록은 읽기 전용이며 여기서 파일 테이블을 만들 수 없습니다.',
    },
  },
  'files.ooxmlLoadFailed': '이 Office Open XML 파일을 표시할 수 없습니다.',
  'files.ooxmlLoadTimedOut':
    '미리 보기가 {{minutes}}분 안에 로드되지 않았습니다.',
  'files.previewRequestFailed': '미리 보기 요청 실패({{status}}).',
  uploadFailed: '파일을 업로드하지 못했습니다.',
  fileLimitReached: '최대 파일 수에 도달했습니다.',
  fileTooLarge: '파일이 최대 크기를 초과합니다.',
  fileTypeNotAllowed: '허용되지 않는 파일 형식입니다.',
  removalFailed: '파일을 삭제하지 못했습니다.',
  urlNotAllowed: '허용되지 않는 파일 URL입니다.',
  downloadFailed: '파일을 다운로드하지 못했습니다.',
  invalidUrl: '파일 URL이 없거나 허용되지 않습니다.',
  pdfPreviewFailed: 'PDF 미리 보기를 불러올 수 없습니다.',
  pdfPreviewMarkup: '파일 URL이 PDF 대신 HTML 또는 XML을 반환했습니다.',
  previewFailed: '파일 미리 보기를 불러올 수 없습니다.',
  'files.empty': '파일이 없습니다.',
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
  'files.loadingPreview': '미리 보기를 불러오는 중...',
  'files.downloadFile': '파일 다운로드',
  'files.previewUnavailable': '이 파일 형식은 미리 볼 수 없습니다.',
  'files.imageFailed':
    '이미지를 표시할 수 없습니다. 손상되었거나 지원되지 않는 형식일 수 있습니다.',
  'files.officeFailed': 'Office Online에서 이 파일을 불러오지 못했습니다.',
  'files.officeUrl':
    'Office Online에는 인터넷에서 접근 가능한 절대 파일 URL이 필요합니다.',
  'files.cancelFile': '{{filename}} 취소',
  'files.status.uploading': '업로드 중',
  'files.status.pending': '대기 중',
  'files.status.error': '실패',
  configForms: {
    section: {
      title: '파일 저장소',
      description: '파일을 저장하는 디스크와 새 업로드의 기본 디스크',
      disks: '저장 디스크',
    },
    links: {
      configure: '디스크 구성',
    },
    setDefault: '기본값으로 설정',
    check: {
      run: '연결 테스트',
      pending:
        '이 디스크는 아직 실행되지 않습니다. 적용하는 재시작 후에 테스트하세요.',
      pendingNote:
        '재시작을 기다리는 디스크는 재시작으로 적용된 후 테스트할 수 있습니다.',
    },
    variants: {
      fs: {
        title: '로컬 디스크',
        description: '애플리케이션 서버의 디렉터리',
        hint: '여기서 추가하는 디스크는 storage/uploads/ 아래에 파일을 저장합니다. 위치는 storage/uploads/archive 같은 상대 경로로 지정하세요. 다른 디렉터리는 config.yml에서만 설정할 수 있습니다.',
      },
      s3: {
        title: 'Amazon S3 또는 호환 서비스',
        description: 'Amazon S3, MinIO, Cloudflare R2 등 S3 호환 서비스',
        hint: '액세스 키를 비워 두면 서버의 IAM 역할 등 AWS SDK 기본 자격 증명 체인을 사용합니다. 엔드포인트는 S3 호환 서비스일 때만 설정하세요.',
      },
      oss: {
        title: 'Alibaba Cloud OSS',
        description: 'Alibaba Cloud 객체 스토리지 서비스',
        hint: 'AccessKey를 쓰거나, 자격 증명 공급자를 aliyun-ecs-ram-role로 설정해 ECS 인스턴스의 RAM 역할을 사용하세요. 둘을 함께 쓸 수는 없습니다. 리전은 항상 oss-cn-hangzhou 같은 oss-<region> 형식입니다.',
      },
    },
    fields: {
      default: {
        title: '기본 디스크',
        description:
          '새로 업로드한 파일을 저장하는 곳입니다. 기존 파일은 옮기지 않습니다.',
      },
      visibility: {
        title: '공개 범위',
        description:
          'private: 다운로드에 로그인과 권한이 필요합니다. public: 파일에 공개 링크가 생깁니다.',
      },
      maxFileSizeMb: {
        title: '최대 파일 크기(MB)',
        description: '이 디스크가 받는 가장 큰 파일입니다.',
      },
      location: {
        title: '위치',
        description:
          'storage/uploads/ 아래의 상대 경로(예: storage/uploads/archive).',
      },
      url: {
        title: '공개 URL',
        description: '웹 서버가 이 디렉터리를 직접 제공할 때 공개 파일의 URL.',
      },
      bucket: {
        title: '버킷',
      },
      region: {
        title: '리전',
        description: '예: us-east-1.',
      },
      ossRegion: {
        title: '리전',
        description: '항상 oss-<region> 형식(예: oss-cn-hangzhou).',
      },
      accessKeyId: {
        title: '액세스 키 ID',
      },
      secretAccessKey: {
        title: '비밀 액세스 키',
        description:
          '암호화해 저장합니다. IAM 역할을 쓰려면 두 키를 모두 비워 두세요.',
      },
      accessKeySecret: {
        title: 'AccessKey 시크릿',
        description:
          '암호화해 저장합니다. ECS RAM 역할을 쓰려면 두 키를 모두 비워 두세요.',
      },
      endpoint: {
        title: '엔드포인트',
        description: 'S3 호환 서비스일 때만(예: https://minio.example.com).',
      },
      cdnUrl: {
        title: 'CDN URL',
        description: '공개 링크에 쓰는, 버킷 앞의 CDN.',
      },
      forcePathStyle: {
        title: '경로 스타일 URL',
        description: 'MinIO 등 일부 S3 호환 서비스에 필요합니다.',
      },
      domain: {
        title: '사용자 지정 도메인',
        description: '버킷에 연결한 선택적 HTTPS 사용자 지정 도메인.',
      },
      internal: {
        title: '내부 네트워크',
        description:
          '같은 리전의 ECS에서 Alibaba Cloud 내부 네트워크로 OSS에 접속합니다.',
      },
      credentialsProvider: {
        title: '자격 증명 공급자',
        description:
          'aliyun-ecs-ram-role은 AccessKey 대신 ECS 인스턴스의 RAM 역할을 사용합니다.',
      },
      roleName: {
        title: 'RAM 역할 이름',
        description:
          '사용할 ECS RAM 역할입니다. 비우면 인스턴스에 연결된 역할을 씁니다.',
      },
    },
  },
};

export default koKR;
