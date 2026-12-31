import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const koKR: LocaleResource<typeof enUS> = {
  fileUsage: '지식 베이스 파일',
  indexing: {
    failedDocumentCount: '실패한 문서: {{count}}개',
    enabled: '인덱싱 켜기',
    enabledHint:
      '끄면 텍스트 검색만 사용합니다. 변경 사항은 저장하면 적용됩니다.',
    chooseInstance: '인덱싱 인스턴스 선택',
    documentProgress: '문서 처리 현황',
    pendingDocuments: '처리 대기 중인 문서',
    failedDocuments: '실패한 문서',
    preparedChunks: '분할한 청크',
    committedChunks: '저장한 청크',
    agentPrompt:
      '이 NocoBase 3 애플리케이션에서 지식 베이스 인덱싱을 설정하도록 도와주세요.\n\n먼저 애플리케이션의 AGENTS.md를 읽고 실제로 사용할 수 있는 인덱싱 유형(type)을 확인하세요. 현재 지식 베이스에서 선택할 수 있는 벡터 데이터베이스는 두 가지입니다: SQLite + sqlite-vec(type은 sqlite-vec, 로컬 파일), PostgreSQL + pgvector(type은 pgvector, vector 확장 필요). 이 배포 환경에서 사용할 수 있는 옵션과 요구 사항을 설명하세요. 제가 선택할 때까지 기다리고 대신 결정하지 마세요.\n\n제가 선택하면 필요한 정보를 물어보세요. SQLite는 인덱스 파일 위치, PostgreSQL은 데이터베이스 연결 정보와 vector 확장 준비 여부입니다. 비밀번호나 API 키는 표시하지 마세요.\n\n설정안을 보여 주고 제 확인을 받은 후 애플리케이션 config.yaml의 knowledge.indexing 아래에 작성하세요. 다른 설정은 그대로 두세요. 애플리케이션이 config.yml을 사용하면 새 파일을 만들지 말고 기존 파일을 수정하세요.\n\n설정을 안전하게 검증하고 애플리케이션을 다시 시작하는 방법을 설명하세요. 다시 시작하거나 의존성을 설치하기 전에 제 확인을 받으세요. 그다음 인덱스 설정으로 돌아가 인덱싱을 켜고 인스턴스와 임베딩 모델을 선택해 저장하는 과정을 안내하세요. 유료 모델을 호출하거나 인덱스를 다시 빌드하기 전에도 확인을 받으세요.',
    databases: {
      sqlite: {
        name: 'SQLite 벡터 데이터베이스',
        description:
          'sqlite-vec 확장을 사용해 애플리케이션 서버의 SQLite 파일에 인덱스를 저장합니다. 별도의 데이터베이스 서비스가 필요 없으며 서버 한 대로 운영할 때 적합합니다.',
      },
      pgvector: {
        name: 'PostgreSQL 벡터 데이터베이스',
        description:
          'pgvector 확장을 사용해 PostgreSQL에 벡터를 저장하고 검색합니다. 데이터베이스 연결을 준비하고 vector 확장을 활성화하세요. 기존 PostgreSQL 서비스를 사용하거나 여러 애플리케이션 서버에서 인덱스를 공유할 때 적합합니다.',
      },
    },
    setupTitle: '설정 순서',
    setup: {
      instance:
        '애플리케이션의 config.yaml을 열고 knowledge.indexing 아래에 인스턴스를 추가하세요. 이름, 유형, 로컬 파일 경로 또는 데이터베이스 연결 정보를 지정합니다.',
      restart:
        '파일을 저장하고 애플리케이션을 다시 시작하면 설정이 적용됩니다.',
      enable:
        '인덱스 설정을 다시 열어 인덱싱을 켜고, 추가한 인스턴스와 임베딩 모델을 선택한 후 저장하세요.',
    },
    agentHandoff:
      '설정 파일이 익숙하지 않으면 아래 프롬프트를 복사해 개발 에이전트에게 도움을 요청하세요.',
    global: '모든 지식 베이스 공간',
    back: '지식 베이스로 돌아가기',
    configuration: '인덱스 설정',
    typeHint:
      '인스턴스는 유형별로 묶여 표시됩니다. 설정 항목은 유형마다 다르며, 임베딩 모델이 필요하지 않은 인덱스도 있습니다.',
    typeForm: '이 유형의 설정 항목',
    openPage: '설정 페이지 열기',
    emptyTitle: '먼저 벡터 데이터베이스를 설정하세요',
    emptyDescription:
      '지식 베이스를 인덱싱하려면 문서 벡터를 저장하고 검색할 벡터 데이터베이스가 필요합니다. 아래에서 하나를 선택해 애플리케이션의 config.yaml에 추가하세요.',
    agentTitle: '설정 프롬프트',
    copyPrompt: '설정 프롬프트 복사',
    promptCopied:
      '설정 프롬프트를 복사했습니다. 아직 아무것도 실행되지 않았습니다.',
    promptCopyFallback:
      '자동으로 복사하지 못했습니다. 선택된 프롬프트를 직접 복사해 주세요.',
    promptLabel: '개발 에이전트용 설정 프롬프트',
    rebuildHint: '설정을 변경하면 인덱스를 다시 빌드해야 합니다',
    editHint: '설정을 변경하면 저장할 수 있습니다',
    confirmRetryEmbedding:
      '모든 지식 베이스 공간에서 실패한 문서만 다시 시도합니다. 완료된 문서는 다시 빌드하지 않습니다. 임베딩 모델 호출에 비용이 발생할 수 있습니다.',
    confirmRetry:
      '모든 지식 베이스 공간에서 실패한 문서만 다시 시도합니다. 완료된 문서는 다시 빌드하지 않습니다. 인덱스 서비스의 리소스를 사용합니다.',
    confirmResources:
      '모든 지식 베이스 공간의 인덱스를 다시 빌드합니다. 이 유형은 임베딩 모델을 호출하지 않지만 스토리지와 서비스 리소스를 사용합니다. 새 인덱스가 준비될 때까지 현재 인덱스를 계속 사용할 수 있습니다.',
    deploymentPg:
      '연결, 스키마, 테이블 접두사는 여기가 아니라 배포 설정에서 관리합니다.',
    deploymentFile:
      '인덱스 파일 경로는 여기가 아니라 배포 설정에서 관리합니다.',
    errors: {
      configurationChanged:
        '인덱스 또는 모델 설정이 변경되어 이전 작업을 다시 시도할 수 없습니다. 설정을 확인하고 필요하면 모든 공간을 다시 빌드해 주세요(임베딩 비용이 발생할 수 있음).',
      modelAuth:
        '임베딩 모델 인증에 실패했습니다. 모델 서비스의 API 키, 접근 권한, 엔드포인트 리전을 확인해 주세요.',
      modelQuota:
        '임베딩 모델의 할당량 또는 잔액이 부족합니다. 모델 서비스 계정을 확인한 후 다시 시도해 주세요.',
      modelRateLimit:
        '임베딩 모델의 요청 한도를 초과했습니다. 잠시 후 다시 시도해 주세요.',
      modelConfig:
        '저장된 임베딩 모델을 사용할 수 없거나, 모델이 변경되었거나 지원되지 않습니다. 모델 서비스와 선택한 모델을 확인해 주세요.',
      modelInput:
        '임베딩 모델에 보낸 입력이 너무 깁니다. 문서의 청크 크기를 확인해 주세요.',
      modelPolicy:
        '임베딩 서비스가 콘텐츠 정책에 따라 입력을 거부했습니다. 해당 내용을 확인해 주세요.',
      modelResponse:
        '임베딩 서비스에서 올바르지 않은 벡터를 반환했습니다. 모델 호환성과 벡터 차원을 확인해 주세요.',
      modelUnavailable:
        '임베딩 서비스에 연결할 수 없거나 일시적으로 사용할 수 없습니다. 엔드포인트와 네트워크를 확인해 주세요.',
      storageAuth:
        '인덱스 저장소 인증에 실패했습니다. 데이터베이스 사용자, 비밀번호, 연결 설정을 확인해 주세요.',
      storagePermission:
        '인덱스 저장소가 작업을 거부했거나 읽기 전용입니다. 스키마와 테이블의 권한을 확인해 주세요.',
      storageSchema:
        '인덱스 데이터베이스, 스키마 또는 필요한 테이블을 사용할 수 없습니다. 배포 설정과 스키마를 확인해 주세요.',
      storageUnavailable:
        '인덱스 저장소에 연결할 수 없거나 연결이 끊겼습니다. 주소, 포트, 네트워크를 확인해 주세요.',
      storageBusy:
        '인덱스 저장소가 사용 중이거나 트랜잭션 충돌이 발생했습니다. 자동으로 다시 시도할 때까지 기다려 주세요.',
      timeout:
        '인덱싱 시간이 초과되었습니다. 저장소와 모델 서비스를 사용할 수 있는지 확인한 후 다시 시도해 주세요.',
      vectorExtension:
        'PostgreSQL에 vector 확장이 없습니다. 데이터베이스 관리자에게 설치를 요청해 주세요.',
      ownership:
        '인덱스 저장 위치의 소유자나 구조가 일치하지 않습니다. 인스턴스 리소스를 확인하고, 관련 없는 테이블은 삭제하지 마세요.',
      dependencies:
        '인덱싱 인스턴스, 확장 또는 애플리케이션의 jobs 설정을 사용할 수 없습니다. 배포 설정을 확인하고 필요하면 다시 시작해 주세요.',
    },
    invalidValue: '이 값을 확인해 주세요.',
    title: '지식 베이스 인덱스 설정',
    description: '모든 지식 베이스 공간의 검색 인덱스를 설정합니다.',
    progress: '인덱싱 진행 상황',
    instance: '인덱싱 인스턴스',
    off: '꺼짐(텍스트 검색만 사용)',
    missingForm:
      '이 인스턴스의 설정 양식을 표시할 수 없습니다. 저장된 설정은 그대로 유지됩니다.',
    statusFailed: '인덱싱 상태를 새로 고치지 못했습니다.',
    loadFailed:
      '인덱스 설정을 불러오지 못했습니다. 접근 권한을 확인한 후 다시 시도해 주세요.',
    saveFailed:
      '요청이 처리되지 않았습니다. 입력한 내용은 그대로 남아 있습니다.',
    conflict:
      '다른 곳에서 인덱스 설정이 변경되었습니다. 최신 설정을 불러와 확인한 후 다시 저장해 주세요. 입력한 내용은 그대로 유지됩니다.',
    saved: '요청을 접수했습니다. 인덱싱은 백그라운드에서 계속됩니다.',
    workFailed:
      '일부 인덱싱 작업이 실패했습니다. 인스턴스와 모델 서비스를 확인한 후 다시 시도해 주세요.',
    rebuild: '모든 공간 다시 빌드',
    retry: '실패한 작업 다시 시도',
    confirmTitle: '전체 인덱스를 변경하시겠습니까?',
    confirmRebuild:
      '모든 지식 베이스 공간에 적용됩니다. 모든 문서를 다시 임베딩할 수 있으며, 모델 비용과 추가 스토리지가 필요할 수 있습니다. 새 인덱스가 준비될 때까지 현재 인덱스를 계속 사용할 수 있습니다.',
    confirmDisable:
      '모든 지식 베이스 공간에서 인덱스 검색이 꺼집니다. 텍스트 검색은 계속 사용할 수 있습니다. 데이터 정리는 백그라운드에서 진행됩니다.',
    discardTitle: '저장하지 않은 변경 사항을 버리시겠습니까?',
    discardDescription: '저장하지 않은 인덱스 설정은 사라집니다.',
    discard: '변경 사항 버리기',
    confirm: '확인',
    documents:
      '문서: {{done}} / {{total}} · 대기: {{pending}} · 실패: {{failed}}',
    chunks: '분할한 청크: {{prepared}} · 저장한 청크: {{committed}}',
    availability: {
      disabled: '꺼짐(텍스트 검색만 사용)',
      unavailable: '인덱스를 사용할 수 없음(텍스트 검색은 사용 가능)',
      building: '인덱스 빌드 중',
      ready: '인덱스 사용 가능',
      degraded: '인덱스 일부에 문제가 있음(텍스트 검색은 사용 가능)',
    },
    table: '테이블 이름',
    modelService: '모델 서비스',
    model: '임베딩 모델',
    chooseService: '모델 서비스 선택',
    chooseModel: '모델을 선택하거나 이름 입력',
    loadingModels: '임베딩 모델을 불러오는 중…',
    modelsUnavailable:
      '임베딩 모델을 사용할 수 없습니다. 모델 서비스를 확인한 후 다시 시도해 주세요.',
  },
  access: {
    businessSection: '지식 베이스',
    settingsSection: '지식 베이스',
    settings: {
      indexing: {
        title: '지식 베이스 인덱싱',
        read: '보기',
        configure: '설정',
        rebuild: '다시 빌드',
      },
    },
    businesses: {
      knowledge: {
        title: '지식 베이스',
        description: '각 지식 베이스 공간의 문서.',
        actions: {
          read: {
            title: '지식 베이스 보기',
            description:
              '시스템 지식 베이스와 본인과 관련된 공간의 문서를 볼 수 있습니다',
            related: '보기(관련 공간)',
            allDescription: '시스템 지식을 포함한 모든 공간의 지식을 읽습니다.',
            relatedLabel: '나와 관련된 공간',
            relatedHint:
              '누가 어떤 공간과 관련되는지는 애플리케이션이 결정합니다',
            all: '보기(전체)',
          },
          propose: {
            title: '변경 제안',
            description:
              '편집 권한이 있는 사람이 결정할 변경안을 제안합니다. 에이전트에게도 부여할 수 있습니다',
            related: '제안(관련 공간)',
            allDescription:
              '모든 공간에서 편집자가 검토할 변경 사항을 제안합니다.',
            relatedLabel: '나와 관련된 공간',
            relatedHint:
              '누가 어떤 공간과 관련되는지는 애플리케이션이 결정합니다',
            all: '제안(전체)',
          },
          edit: {
            title: '지식 베이스 편집',
            description:
              '편집, 보관, 검증 표시, 제안 수락과 거절을 할 수 있습니다. 시스템 지식 베이스에는 “전체”가 필요합니다',
            related: '편집(관련 공간)',
            allDescription:
              '시스템 지식을 포함한 모든 공간에서 편집, 보관, 확인 표시 및 제안 검토를 수행합니다.',
            relatedLabel: '나와 관련된 공간',
            relatedHint:
              '누가 어떤 공간과 관련되는지는 애플리케이션이 결정합니다',
            all: '편집(전체)',
          },
          manage: {
            title: '지식 베이스 접근 관리',
            description:
              '폴더와 문서별로 접근할 수 있는 사람을 변경하며, 본인은 항상 모두 접근할 수 있습니다. 시스템 지식 베이스에는 “전체”가 필요합니다',
            related: '접근 관리(관련 공간)',
            allDescription:
              '시스템 지식을 포함한 모든 공간의 폴더 및 문서 접근 권한을 관리합니다.',
            relatedLabel: '나와 관련된 공간',
            relatedHint:
              '누가 어떤 공간과 관련되는지는 애플리케이션이 결정합니다',
            all: '접근 관리(전체)',
          },
        },
      },
    },
  },
  knowledge: {
    directory: {
      title: '지식 베이스',
      system: '시스템 지식 베이스',
      count_one: '문서 {{count}}개',
      count_other: '문서 {{count}}개',
      archivedCount_one: '보관된 문서 {{count}}개',
      archivedCount_other: '보관된 문서 {{count}}개',
      target: '만들 위치: {{title}}',
      chooseTarget: '문서를 만들 프로젝트 또는 시스템 지식 베이스를 선택하세요',
      expandAll: '모두 펼치기',
      collapseAll: '모두 접기',
      retry: '다시 시도',
      allProposals: '모든 제안',
      reviewPage: '{{page}} / {{pages}}페이지 · 전체 {{total}}개',
      previous: '이전',
      next: '다음',
      empty: '접근할 수 있는 지식 베이스 공간이 없습니다',
      emptyAccessHint:
        '관리자에게 프로젝트 또는 시스템 지식 베이스에 대한 접근 권한을 요청하세요.',
      noAccess: '이 지식 베이스를 사용할 수 없거나 접근 권한이 없어졌습니다.',
      emptyHint:
        '이 공간을 열어 문서를 만들거나, 편집할 수 있는 사람에게 추가를 요청하세요.',
      createFailed:
        '만들지 못했습니다. 만들 위치를 확인한 후 다시 시도해 주세요.',
      showResults: '“{{q}}” 검색 결과 상위 항목 보기',
      topResults:
        '모든 프로젝트와 시스템 지식 베이스에서 관련성이 높은 섹션입니다.',
      welcome:
        '프로젝트나 공유 시스템 지식 베이스를 펼쳐 문서를 찾아보세요. 공간을 선택해 문서를 만들거나, 접근할 수 있는 모든 문서를 검색할 수도 있습니다.',
    },
    title: '지식 베이스',
    someone: '알 수 없는 사용자',
    loading: '불러오는 중',
    index: {
      states: {
        pending: '대기 중',
        done: '인덱싱 완료',
        failed: '실패',
      },
      done: '인덱싱 완료',
      pending: '인덱싱 중 {{indexed}} / {{total}}',
      failed: '인덱싱 실패',
      failedHint: '여러 번 시도했지만 일부 섹션을 임베딩하지 못했습니다.',
      reason: '원인: {{reason}}',
      retry: '다시 인덱싱',
      refreshFailed: '인덱싱 상태를 새로 고치지 못했습니다',
      retryRefresh: '새로 고침 다시 시도',
      queued: '인덱싱 대기열에 다시 추가했습니다',
    },
    chunks: {
      open: '섹션 보기',
      title: '섹션',
      description:
        '“{{title}}” 문서의 현재 버전은 섹션 {{count}}개로 나뉩니다. 검색과 인용은 섹션 단위로 이루어집니다. 섹션을 선택하면 문서에서 해당 위치를 보여 줍니다.',
      lead: '(첫 제목 앞부분)',
      lines: '{{start}}~{{end}}행',
      chars_one: '{{count}}자',
      chars_other: '{{count}}자',
      empty: '이 문서에는 아직 섹션이 없습니다',
      showing: '{{start}}~{{end}}행을 강조 표시하고 있습니다.',
      clear: '강조 표시 해제',
    },
    chunking: {
      title: '섹션 설정',
      description:
        '“{{space}}” 공간의 문서와 파일(추출한 텍스트)은 검색과 인용을 위해 제목을 기준으로 섹션으로 나뉩니다. Word는 원래 제목을 사용하고, PDF와 슬라이드의 각 페이지, 스프레드시트의 각 시트는 2단계 제목으로 처리합니다. 제목이 없는 텍스트는 길이에 따라 나눕니다. 이 공간에만 기본값과 다른 방식을 설정할 수 있습니다.',
      own: '이 공간에 별도로 설정',
      defaults:
        '기본값: {{depth}}단계 제목까지 나눔, 목표 {{target}}자, 최대 {{max}}자.',
      depth: '나눌 제목 단계',
      depths: {
        '1': '1단계만(#)',
        '2': '2단계까지(##)',
        '3': '3단계까지(###)',
      },
      depthHint:
        '더 낮은 단계의 제목은 해당 섹션 안에 포함됩니다. “1단계만”을 선택하면 파일을 페이지나 시트별로 나누지 않습니다.',
      target: '목표 길이(자)',
      max: '최대 길이(자)',
      sizesHint:
        '최대 길이를 넘는 섹션은 목표 길이에 가깝도록 문단 사이에서 나눕니다. 코드 블록과 표는 나누지 않습니다.',
      invalid:
        '길이는 {{min}}~{{max}} 범위로 입력하고, 목표 길이는 최대 길이 이하로 설정해 주세요.',
      effect:
        '저장하면 백그라운드에서 문서를 다시 나누며, 의미 검색이 켜져 있으면 섹션도 다시 인덱싱합니다.',
      rechunking: '백그라운드에서 문서를 다시 나누는 중…',
      save: '저장',
      saved: '섹션 설정을 저장했습니다',
    },
    loadFailed: '지식 베이스를 불러오지 못했습니다',
    kinds: {
      folder: '폴더',
      article: '문서',
      file: '파일',
    },
    folder: {
      empty: '이 폴더는 비어 있습니다',
    },
    new: {
      label: '새로 만들기',
      article: '새 문서',
      folder: '새 폴더',
      childArticle: '하위에 새 문서 만들기',
      childFolder: '하위에 새 폴더 만들기',
    },
    files: {
      upload: '파일 업로드',
      uploadHere: '여기에 파일 업로드',
      dropHint: '파일을 여기나 폴더 위로 끌어다 놓으면 업로드됩니다.',
      uploaded_one:
        '파일 {{count}}개를 업로드했습니다. 텍스트를 추출하고 있습니다.',
      uploaded_other:
        '파일 {{count}}개를 업로드했습니다. 텍스트를 추출하고 있습니다.',
      download: '다운로드',
      fullscreen: '전체 화면',
      close: '닫기',
      olderVersion: '버전 {{version}}(이전 버전)',
      textHint_one:
        'AI 검색과 답변은 이 텍스트를 그대로 사용합니다 · {{count}}줄',
      textHint_other:
        'AI 검색과 답변은 이 텍스트를 그대로 사용합니다 · {{count}}줄',
      copy: '복사',
      copied: '복사했습니다',
      copyFailed: '복사하지 못했습니다. 텍스트를 선택해 직접 복사해 주세요.',
      version: '버전 {{version}}',
      statusHint: {
        parsing:
          '텍스트를 추출하고 있습니다. 완료되면 이 파일을 검색할 수 있습니다.',
        ready: '텍스트를 추출했습니다. 검색과 에이전트에서 사용할 수 있습니다.',
        failed: '텍스트를 추출하지 못했습니다.',
        unsupported:
          '이 형식의 파일에서는 텍스트를 추출하지 않습니다. 파일은 그대로 저장됩니다.',
      },
      replace: '교체',
      replaced: '교체했습니다: 버전 {{version}}',
      reparse: '다시 추출',
      file: '파일',
      propose: '제안',
      proposeNew: '파일 제안',
      proposeNewHint:
        '이 지식 베이스를 편집할 수 있는 사람이 결정합니다. 수락하면 파일이 추가됩니다.',
      proposeReplace: '교체 제안',
      proposeReplaceHint:
        '이 지식 베이스를 편집할 수 있는 사람이 결정합니다. 수락하면 이 파일이 “{{title}}” 문서의 다음 버전이 됩니다.',
      proposeReasonHint:
        '검토자가 참고할 수 있도록 이 파일이 필요한 이유를 적어 주세요.',
      proposed: '제안했습니다. 편집할 수 있는 사람이 결정합니다.',
      preview: '미리 보기',
      text: '추출한 텍스트',
      failed: '텍스트를 추출하지 못했습니다: {{reason}}',
      status: {
        parsing: '텍스트 추출 중',
        ready: '텍스트 추출 완료',
        failed: '추출 실패',
        unsupported: '저장만 함',
      },
      noText: {
        parsing: '텍스트를 추출하고 있습니다. 완료되면 여기에 표시됩니다.',
        ready: '파일에 텍스트가 없습니다.',
        failed: '텍스트를 추출하지 못했습니다.',
        unsupported:
          '이 형식의 파일에서는 텍스트를 추출하지 않습니다. 파일은 그대로 저장됩니다.',
      },
    },
    spaces: {
      actions: '공간 관리',
      access: '공간 접근 권한',
      proposeOnly: '제안만 가능',
      inherited: '상속됨',
      inheritedHint:
        '다른 공간에서 상속된 항목으로, 여기서는 읽기만 가능합니다.',
      default: '지식 베이스',
      readOnly: '읽기 전용',
      empty: '문서가 없습니다',
    },
    tree: {
      actions: '관리',
      expand: '펼치기',
      collapse: '접기',
      label: '문서',
      newDoc: '새 문서',
      archived: '보관된 문서 표시',
      archivedBadge: '보관됨',
      pending: '검토 대기 {{count}}개',
      back: '모든 문서',
      restricted: '제한됨: 지정한 사람과 공간 관리자만 접근할 수 있습니다',
    },
    doc: {
      permissions: '권한',
      restricted: '제한됨 · {{count}}',
      restrictedHint: '지정한 사람과 공간 관리자만 접근할 수 있습니다.',
      verifiedLabel: '검증됨',
      versionBy: 'v{{version}} · {{name}}',
      proposeChanges: '변경 제안',
      more: '기타 작업',
      pending_one: '검토 대기 {{count}}개',
      pending_other: '검토 대기 {{count}}개',
      updatedAgo: '업데이트: {{time}}',
      updatedDetail: '{{name}} · v{{version}}',
      renameTitle: '“{{title}}” 이름 바꾸기',
      renamedToast: '이름을 바꿨습니다',
      notFound: '문서가 없거나 볼 권한이 없습니다.',
      notVerified: '검증되지 않음',
      contents: '목차',
      edit: '편집',
      rename: '이름 바꾸기',
      properties: '속성과 요약',
      history: '변경 이력',
      verify: '검증됨으로 표시',
      verifiedToast: '검증됨으로 표시했습니다',
      archive: '보관',
      archiveTitle: '“{{title}}” 문서를 보관하시겠습니까?',
      archiveDescription:
        '트리에 표시되지 않고 에이전트도 볼 수 없게 됩니다. 나중에 복원할 수 있으며 버전은 그대로 유지됩니다.',
      archivedToast: '보관했습니다',
      restore: '복원',
      restoredToast: '복원했습니다',
      move: '이동',
      moveTitle: '“{{title}}” 이동',
      moveTo: '이동할 위치',
      root: '최상위',
      movedToast: '이동했습니다',
      archivedNotice: '보관된 문서이므로 읽기만 가능합니다.',
      oldVersion: '이전 버전({{version}})을 보고 있습니다.',
      backToCurrent: '현재 버전으로 돌아가기',
      proposals: '검토 대기 중인 제안',
      empty: '이 문서는 비어 있습니다',
    },
    editor: {
      editing: '편집 중',
      proposing: '변경 제안 중',
      properties: '속성',
      propertiesHint:
        '에이전트와 링크에서 이 문서를 설명하는 데 사용하는 정보입니다.',
      nothingToPreview: '미리 볼 내용이 없습니다',
      reasonPlaceholder: '변경이 필요한 이유(검토자에게 표시됨)',
      submitProposal: '제안 제출',
      proposed: '제안했습니다. 편집할 수 있는 사람이 결정합니다.',
      title: '제목',
      slug: '슬러그',
      slugHint:
        '에이전트와 링크에서 사용하는 이름입니다. 영문 소문자, 숫자, 하이픈을 사용할 수 있으며 비워 두면 제목으로 자동으로 만듭니다.',
      summary: '요약',
      summaryHint: '에이전트가 목록에서 읽는 한 줄 설명입니다.',
      content: '본문',
      contentPlaceholder: 'Markdown',
      write: '작성',
      preview: '미리 보기',
      note: '변경 메모',
      notePlaceholder: '변경 내용(선택 사항, 변경 이력에 표시됨)',
      parent: '상위 문서',
      save: '저장',
      saved: '저장했습니다: 버전 {{version}}',
      unchanged: '변경된 내용이 없습니다',
      create: '만들기',
      created: '문서를 만들었습니다',
      cancel: '취소',
      conflict:
        '편집하는 동안 다른 사람이 새 버전({{version}})을 저장했습니다. 입력한 내용을 복사하고 다시 불러온 후 변경 사항을 다시 적용해 주세요.',
      reload: '다시 불러오기',
    },
    history: {
      by: '변경자: {{name}}',
      title: '변경 이력',
      current: '현재',
      fromProposal: '제안에서 반영',
      compare: '비교',
      with: '비교 대상',
      previous: '이전 버전',
      noChanges: '차이가 없습니다',
      view: '보기',
      unchangedLines: '변경되지 않은 줄 {{count}}개',
      approvedBy: '승인자: {{name}}',
    },
    search: {
      description: '이 공간과 상속된 공간의 문서를 검색합니다.',
      hint: '입력하면 제목과 본문을 검색합니다',
      emptyHint: '다른 단어로 검색하거나 단어 수를 줄여 보세요.',
      all: '“{{q}}” 검색 결과 모두 보기',
      resultsFor: '“{{q}}” 검색 결과',
      placeholder: '지식 베이스 검색',
      label: '지식 베이스 검색',
      empty: '“{{q}}” 검색 결과가 없습니다',
      results: '검색 결과',
      inherited: '상속됨',
    },
    home: {
      emptyTitle: '“{{space}}” 공간에 문서가 없습니다',
      emptyEdit: '첫 문서를 작성하거나 파일을 업로드해 시작하세요.',
      emptyPropose:
        '파일을 제안하면 편집할 수 있는 사람이 추가 여부를 결정합니다.',
      emptyRead: '아직 등록된 문서가 없습니다.',
      count_one: '문서 {{count}}개',
      count_other: '문서 {{count}}개',
      pending_one: '검토 대기({{count}}개)',
      pending_other: '검토 대기({{count}}개)',
      all: '모두 보기',
      recent: '최근 업데이트',
      updated: '{{time}} · {{name}}',
      unindexed: '인덱싱 미완료',
      unindexedFailed: '실패 {{failed}}개 · 대기 {{pending}}개',
      unindexedPending_one: '섹션 {{count}}개 대기 중',
      unindexedPending_other: '섹션 {{count}}개 대기 중',
      unverified: '최근 검증되지 않음',
      verifiedAgo: '검증: {{time}}',
    },
    diff: {
      changes_one: '변경 {{count}}개',
      changes_other: '변경 {{count}}개',
      previous: '이전 변경',
      next: '다음 변경',
      layout: '비교 보기 방식',
      inline: '한 열로 보기',
      split: '나란히 보기',
    },
    access: {
      you: {
        manage: '관리 가능',
        edit: '편집 가능',
        propose: '제안 가능',
        read: '읽기 가능',
        none: '접근 권한 없음',
      },
      title: '공간 접근 권한',
      description: '“{{space}}” 공간에 접근할 수 있는 사람입니다.',
      yours: '내 접근 권한',
      actions: {
        read: '문서 읽기 및 검색',
        propose: '변경 제안(편집할 수 있는 사람이 결정)',
        edit: '문서 편집, 정리, 검증',
        manage: '폴더와 문서별 접근 권한 변경',
      },
      allowed: '허용',
      notAllowed: '허용 안 함',
      matrix: '역할별',
      role: '역할',
      columns: {
        read: '읽기',
        propose: '제안',
        edit: '편집',
        manage: '관리',
      },
      from: '적용 위치: {{source}}',
      source: {
        space: '“{{space}}” 공간의 접근 권한',
        manager: '“{{space}}” 공간의 관리자',
        entry: '“{{title}}”에서 설정({{subject}})',
      },
      restrictedAt:
        '“{{title}}”에서 제한되어 있습니다. 그곳에 지정된 사람과 공간 관리자만 접근할 수 있습니다.',
      viewOnly: '접근 권한은 관리 권한이 있는 사용자만 변경할 수 있습니다.',
      mine: '(나)',
      howTitle: '접근 권한의 작동 방식',
      agents:
        '사용자를 대신하는 에이전트는 읽기와 제안까지만 할 수 있으며, 직접 편집하거나 제안을 승인·거절할 수 없습니다.',
      manage: '역할에서 변경',
    },
    permissions: {
      title: '“{{title}}” 접근 권한',
      description: {
        folder:
          '이 폴더와 하위 항목에 대한 읽기·제안·편집·관리 권한을 가진 사용자입니다.',
        article: '이 문서에 대한 읽기·제안·편집·관리 권한을 가진 사용자입니다.',
        file: '이 파일에 대한 읽기·제안·편집·관리 권한을 가진 사용자입니다.',
      },
      modeLabel: '접근 권한',
      modes: {
        inherit: '상위 항목에서 상속',
        custom: '지정한 사람만',
      },
      inheritHint:
        '상위 항목에 접근할 수 있는 사람은 여기에도 접근할 수 있습니다. 아래에 추가한 사람에게는 최소한 지정한 수준이 적용됩니다.',
      customHint:
        '상위 항목의 설정과 관계없이 아래에 지정한 사람만 접근할 수 있습니다. 하위 항목도 따로 제한하지 않으면 이 설정을 따릅니다.',
      inherited: '상속됨',
      fromSpace:
        '“{{space}}” 공간에 접근할 수 있는 모든 사람(역할에 따라 적용)',
      fromDoc: '“{{title}}”에서 상속',
      fromRestricted: '“{{title}}”에서 상속(지정한 사람만 접근 가능)',
      added: '추가한 사람',
      listed: '지정한 사람',
      add: '사람 추가',
      addPlaceholder: '사람이나 역할 추가…',
      noMatches: '일치하는 항목이 없습니다',
      noneAdded: '상속된 권한 외에 별도로 추가된 사용자가 없습니다',
      noneListed: '지정한 사람이 없습니다. 공간 관리자만 접근할 수 있습니다.',
      managers:
        '공간 관리자는 항상 접근할 수 있습니다. 에이전트는 읽기와 제안까지만 가능하며, 에이전트와 에이전트를 사용하는 사람 모두에게 허용된 범위로 제한됩니다.',
      levelOf: '접근 수준: {{subject}}',
      levels: {
        read: '읽기 가능',
        propose: '제안 가능',
        edit: '편집 가능',
        manage: '관리 가능',
      },
      remove: '제거',
      removedSubject: '삭제됨({{id}})',
      save: '저장',
      close: '닫기',
      saved: '접근 권한을 저장했습니다',
      loadFailed: '접근 권한을 불러오지 못했습니다.',
    },
    searchTest: {
      title: '검색 테스트',
      description:
        '내 권한으로 검색을 실행하고 각 결과의 순위가 정해진 근거를 보여 줍니다. 관련성, 키워드와 의미 기준 순위, 재순위 점수, 문서 내 위치를 확인할 수 있습니다.',
      keyword: '키워드',
      semantic: '의미',
      relevance: '관련성 {{score}}',
      rank: '{{name}} #{{rank}} · {{score}}',
      unranked: '{{name}}: 해당 없음',
      lines: '{{start}}~{{end}}행',
      notExplained:
        '순위 상세 정보는 공간이나 검색 설정을 관리하는 사람에게만 표시됩니다.',
      query: '검색어',
      run: '검색',
      fused: '통합 점수 {{score}}',
      provider: '{{name}} #{{rank}} · {{score}}',
      reranked: '재순위 점수 {{score}}',
      notReranked: '재순위 없음',
    },
    proposals: {
      listTitle: '제안',
      statuses: {
        pending: '검토 대기',
        accepted: '수락됨',
        rejected: '거절됨',
        withdrawn: '철회됨',
      },
      none: {
        pending: '검토 대기 중인 제안이 없습니다',
        accepted: '수락된 제안이 없습니다',
        rejected: '거절된 제안이 없습니다',
      },
      about: '“{{title}}”에 대한 제안',
      clearAbout: '모든 제안 보기',
      onBehalf: '{{proposer}}({{person}} 대신)',
      overview: '개요',
      changes: '변경 내용',
      staleTitle: '제안 후 문서가 변경되었습니다',
      decision: '결정',
      commentLabel: '의견',
      pendingEntry: '검토 대기 · {{count}}',
      kinds: {
        update: '변경',
        create: '새 문서',
        verify: '내용이 여전히 유효함',
      },
      by: '{{proposer}}({{person}} 대신)',
      from: '출처: {{source}}',
      reason: '이유',
      summary: '요약',
      stale:
        '제안을 작성한 후 문서가 변경되었습니다(v{{base}} → v{{current}}). 수락하면 현재 버전 전체가 제안 내용으로 바뀝니다.',
      diffProposed: '제안된 변경(v{{base}} → 제안)',
      diffCurrent: '현재 버전과 비교(v{{current}} → 제안)',
      newContent: '제안된 내용',
      newFile: '제안된 파일',
      replacementFile: '버전 {{base}} 교체 파일',
      fileNote: '수락되면 텍스트가 추출됩니다.',
      verifyNote:
        '문서 내용은 바뀌지 않으며, 오늘 날짜 기준으로 검증 완료로 표시됩니다.',
      accept: '수락',
      acceptAnyway: '그래도 수락',
      reject: '거절',
      comment: '의견(선택 사항)',
      accepted: '수락했습니다',
      rejected: '거절했습니다',
      decided: '{{outcome}}({{name}})',
      open: '열기',
      readOnly: '이 지식 베이스를 편집할 수 있는 사람이 결정합니다.',
    },
    breadcrumb: '문서 위치',
  },
  errors: {
    DOC_NOT_FOUND: '문서를 찾을 수 없습니다.',
    VERSION_NOT_FOUND: '버전을 찾을 수 없습니다.',
    PROPOSAL_NOT_FOUND: '제안을 찾을 수 없습니다.',
    FILE_NOT_FOUND: '파일을 찾을 수 없습니다.',
    SPACE_NOT_FOUND: '공간을 찾을 수 없습니다.',
    KNOWLEDGE_PROPOSAL_PENDING:
      '이 문서에 대한 이전 제안이 아직 검토 대기 중입니다. 먼저 결정이 나야 합니다.',
    KNOWLEDGE_PROPOSAL_REJECTED:
      '같은 변경이 이전에 거절되었습니다. 다른 내용으로 제안해 주세요.',
    EMPTY_CONTENT: '제안할 내용이 비어 있습니다.',
    INVALID_REASON: '변경이 필요한 이유를 500자 이내로 입력해 주세요.',
    KNOWLEDGE_VERSION_CONFLICT:
      '그사이 다른 사람이 새 버전을 저장했습니다. 다시 불러온 후 변경 사항을 다시 적용해 주세요.',
    KNOWLEDGE_SLUG_TAKEN:
      '이 공간의 다른 문서에서 이미 사용 중인 슬러그입니다.',
    KNOWLEDGE_HAS_CHILDREN: '먼저 하위 문서를 보관하거나 이동해 주세요.',
    KNOWLEDGE_ARCHIVED: '보관된 문서입니다. 먼저 복원해 주세요.',
    KNOWLEDGE_DEPTH_EXCEEDED: '문서는 최대 4단계까지 하위에 만들 수 있습니다.',
    KNOWLEDGE_INVALID_MOVE:
      '문서를 자기 자신이나 하위 문서 아래로 이동할 수 없습니다.',
    KNOWLEDGE_PROPOSAL_STALE: '제안을 작성한 후 문서가 변경되었습니다.',
    KNOWLEDGE_PROPOSAL_DECIDED: '이미 처리된 제안입니다.',
    INVALID_SLUG: '슬러그에는 영문 소문자, 숫자, 하이픈만 사용할 수 있습니다.',
    INVALID_TITLE: '제목을 200자 이내로 입력해 주세요.',
    FILE_TOO_LARGE: '파일이 너무 큽니다.',
    FILES_UNAVAILABLE: '이 애플리케이션에서는 파일을 저장할 수 없습니다.',
    INVALID_FILE: '파일을 하나만 선택해 주세요.',
    INVALID_PARENT: '파일 아래에는 항목을 추가할 수 없습니다.',
    KNOWLEDGE_NOT_FAILED:
      '텍스트 추출에 실패한 파일만 다시 추출할 수 있습니다.',
    INVALID_CONTENT: '본문이 너무 깁니다(최대 200,000자).',
    INVALID_SUMMARY: '요약이 너무 깁니다(최대 300자).',
    INVALID_NOTE: '변경 메모가 너무 깁니다(최대 500자).',
    INVALID_COMMENT: '의견이 너무 깁니다(최대 1,000자).',
    INVALID_CHUNKING:
      '제목 단계는 1~3, 길이는 200~8,000자로 입력하고, 목표 길이는 최대 길이 이하로 설정해 주세요.',
    UNSUPPORTED_CONTENT_TYPE:
      '파일을 읽지 못했습니다. 다시 선택한 후 시도해 주세요.',
    SEMANTIC_SEARCH_UNAVAILABLE:
      '의미 검색을 사용할 수 없습니다. 인덱스 설정을 확인해 주세요.',
    INDEXING_DISABLED: '인덱싱이 꺼져 있습니다.',
    INDEXING_UNAVAILABLE:
      '인덱싱을 사용할 수 없습니다. 인덱스 설정을 확인해 주세요.',
    INDEXING_JOBS_UNAVAILABLE:
      '백그라운드 작업을 사용할 수 없어 인덱싱할 수 없습니다.',
  },
  ui: {
    nav: {
      knowledge: '지식 베이스',
    },
  },
  common: {
    forbidden: '이 작업을 할 권한이 없습니다.',
    requestFailed: '요청을 처리하지 못했습니다. 다시 시도해 주세요.',
  },
};

export default koKR;
