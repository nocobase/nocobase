import type { MailPagesResource } from './pages.en-US.js';

const pagesKoKR: MailPagesResource = {
  navigation: {
    mail: '메일함',
    mailTeam: '팀 메일함',
    mailAccounts: '메일 설정',
    mailAccountsDescription:
      '메일함을 연결하고 서명, 템플릿, 라벨을 관리합니다.',
    mailSettings: '메일함',
    mailAdministration: '메일 관리',
    mailSettingsDescription:
      '메일 제공업체, 계정별 상태, 동기화 기록과 전송 기록을 관리합니다.',
  },
  access: {
    denied: '이 메일 정보를 볼 권한이 없습니다.',
    workspace: {
      title: '메일함',
      actions: { use: '메일함 사용', send: '메일 보내기' },
    },
    section: '메일함',
    team: {
      title: '팀 메일함',
      description: '구성원의 동기화된 메일(보내지 않은 임시 저장 메일 제외)',
      actions: {
        view: '보기',
        process: '처리',
        processDescription:
          '읽음 및 읽지 않음 표시, 별표, 보관, API를 통한 이동 및 삭제',
      },
    },
    settings: {
      title: '메일함',
      actions: {
        read: '보기',
        manage: '관리',
        manageDescription: '구성원의 동기화 및 전송 재시도, 취소',
      },
    },
    configuration: {
      title: '메일함 설정',
      actions: {
        manage: '설정 변경',
        manageDescription: '제공업체 및 실행 설정 변경',
      },
    },
  },
  pages: {
    loading: '불러오는 중…',
    empty: '표시할 내용이 없습니다',
    member: '구성원',
    allMembers: '전체 구성원',
    workspace: {
      reauthorizationNotice:
        '다시 연결이 필요한 계정: {{addresses}}. 다시 연결할 때까지 메일을 동기화하거나 보낼 수 없습니다.',
      reauthorize: '메일 설정에서 다시 연결',
      needsReauthorization: '재인증 필요',
    },
    accounts: {
      title: '메일 설정',
      description:
        '메일함을 연결하면 메일을 주고받을 수 있습니다. 팀 메일함 보기 권한이 있는 구성원은 보내지 않은 임시 저장 메일을 제외하고 동기화된 내 메일을 읽을 수 있습니다. 처리 권한이 있는 구성원은 읽음 상태와 별표를 변경하고 메일을 보관할 수 있으며, API로 메일을 이동하거나 삭제할 수도 있습니다.',
      reauthorizationNotice:
        '인증이 만료된 계정: {{addresses}}. 같은 제공업체로 다시 연결할 때까지 메일을 동기화하거나 보낼 수 없습니다.',
      reauthorize: '다시 연결',
      tabs: {
        accounts: '계정',
        signatures: '서명',
        templates: '템플릿',
        labels: '라벨',
        activity: '활동',
      },
    },
    activity: {
      sends: '전송',
      syncs: '동기화',
      emptySends: '보낸 기록이 없습니다',
      emptySendsHint: '이 앱에서 보낸 메일과 결과가 여기에 표시됩니다.',
      emptySyncs: '동기화 기록이 없습니다',
      emptySyncsHint: '계정을 동기화할 때마다 결과가 여기에 표시됩니다.',
    },
    logs: {
      started: '시작 시간',
      time: '시간',
      account: '계정',
      accountMember: '계정 · 구성원',
      mode: '방식',
      initial: '첫 동기화',
      incremental: '변경 사항 동기화',
      result: '결과',
      allResults: '모든 결과',
      detail: '상세 정보',
      reason: '원인',
      processed_one: '메일 {{count}}통',
      processed_other: '메일 {{count}}통',
      subject: '제목',
      recipients: '받는 사람',
      recipientCount: '받는 사람',
      bulk: '대량 전송',
      bulkCount: '{{count}}명(대량)',
      showRecipients: '받는 사람 보기',
      hideRecipients: '받는 사람 숨기기',
      scheduled: '예약됨',
      retry: '다시 시도',
      cancel: '취소',
      window: '기간',
      windows: {
        day: '최근 24시간',
        week: '최근 7일',
        month: '최근 30일',
        all: '전체 기간',
      },
    },
    team: {
      anyFolder: '모든 폴더',
      anyReadState: '읽음 및 읽지 않음',
      attachments: '첨부 파일({{count}})',
      batchActions: '선택한 메일 관리',
      cancel: '취소',
      cc: '참조',
      clearSelection: '선택 해제',
      confirmArchive_one: '메일 {{count}}통을 보관하시겠습니까?',
      confirmArchive_other: '메일 {{count}}통을 보관하시겠습니까?',
      confirmDescription:
        '구성원 본인의 메일함이 변경되며, 변경 사항은 메일 서비스에도 즉시 전송됩니다.',
      confirmMarkRead_one: '메일 {{count}}통을 읽음으로 표시하시겠습니까?',
      confirmMarkRead_other: '메일 {{count}}통을 읽음으로 표시하시겠습니까?',
      download: '“{{name}}” 다운로드',
      folder: '폴더',
      from: '보낸 사람',
      hasAttachments: '첨부 파일 있음',
      nextMessage: '다음 메일',
      participantInvalid:
        '전체 이메일 주소나 @도메인을 입력해 주세요. 올바르게 입력할 때까지 목록이 필터링되지 않습니다.',
      position: '{{index}} / {{total}}',
      previousMessage: '이전 메일',
      read: '읽음',
      readState: '읽음 상태',
      received: '받음',
      resetFilters: '필터 초기화',
      filter: '필터',
      removeFilter: '“{{value}}” 필터 제거',
      selectedCount: '{{count}}통 선택됨',
      sent: '보냄',
      starredOnly: '별표만',
      to: '받는 사람',
      unread: '읽지 않음',
      title: '팀 메일함',
      description:
        '업무 인수인계나 규정 준수 확인을 위해 구성원이 동기화한 메일을 봅니다. 메일을 열어도 읽음으로 표시되지 않으며 답장할 수 없습니다.',
      account: '계정',
      allAccounts: '모든 계정',
      participant: '주소 또는 @도메인',
      keyword: '제목 키워드',
      memberAccount: '구성원 · 계정',
      counterpart: '상대방',
      selectAll: '이 페이지의 모든 항목 선택',
      empty: '일치하는 메일이 없습니다',
      readOnly: '읽기 전용입니다. 열어도 읽음으로 표시되지 않습니다.',
      applied: '{{succeeded}}통을 변경했습니다. 실패: {{failed}}통',
      actions: {
        markUnread: '읽지 않음으로 표시',
        unstar: '별표 해제',
        markRead: '읽음으로 표시',
        star: '별표 표시',
        archive: '보관',
      },
    },
    settings: {
      title: '메일함',
      description:
        '구성원이 연결할 수 있는 메일 제공업체와 계정별 연결, 동기화, 전송 상태를 확인합니다. 메일 내용은 표시되지 않습니다.',
      refresh: '새로 고침',
      retry: '다시 시도',
      close: '닫기',
      copy: '복사',
      copied: '복사했습니다',
      copyItem: '{{item}} 복사',
      callbackUrl: 'OAuth 리디렉션 URL',
      copyCallbackUrl: 'OAuth 리디렉션 URL 복사',
      howToChange: '변경 방법',
      set: '설정됨',
      notSet: '설정 안 됨',
      on: '켜짐',
      off: '꺼짐',
      clearSearch: '검색어 지우기',
      clearFilters: '필터 지우기',
      locked:
        '배포 설정에서 지정한 값이므로 배포 설정에서만 변경할 수 있습니다.',
      noMatches: '일치하는 항목이 없습니다',
      tabs: {
        providers: '제공업체',
        accounts: '계정',
        syncRuns: '동기화 기록',
        submissions: '전송 기록',
        runtime: '실행 설정',
      },
      providerTypes: {
        'imap-smtp': 'IMAP / SMTP',
        gmail: 'Gmail',
        microsoft: 'Microsoft 365',
      },
      providerPresets: {
        'gmail-imap': 'Gmail (IMAP)',
        'yahoo-mail': 'Yahoo 메일',
        'icloud-mail': 'iCloud 메일',
        'zoho-mail': 'Zoho 메일',
        fastmail: 'Fastmail',
        'tencent-exmail': 'Tencent 기업 메일',
        'aliyun-qiye': 'Alibaba 기업 메일',
        'qq-mail': 'QQ 메일',
      },
      outlookNote:
        'Outlook.com과 Hotmail은 더 이상 IMAP/SMTP에서 비밀번호를 지원하지 않습니다. 연결하려면 유형을 “Microsoft 365(OAuth)”로 선택하세요.',
      alerts: {
        reauthorization_one:
          '계정 {{count}}개를 재인증해야 합니다. 구성원이 다시 연결할 때까지 메일을 동기화하거나 보낼 수 없습니다.',
        reauthorization_other:
          '계정 {{count}}개를 재인증해야 합니다. 구성원이 다시 연결할 때까지 메일을 동기화하거나 보낼 수 없습니다.',
        syncFailures_one: '최근 24시간 동안 동기화에 {{count}}회 실패했습니다',
        syncFailures_other:
          '최근 24시간 동안 동기화에 {{count}}회 실패했습니다',
        sendFailures_one:
          '최근 24시간 동안 메일 {{count}}통을 보내지 못했습니다',
        sendFailures_other:
          '최근 24시간 동안 메일 {{count}}통을 보내지 못했습니다',
        separator: '. ',
        join: '{{items}}.',
        showAccounts: '계정 보기',
        showSyncFailures: '실패한 동기화 보기',
        showSendFailures: '실패한 전송 보기',
        dismiss: '실패 알림 닫기',
      },
      notes: {
        certificateCheckOff:
          'TLS 인증서 확인이 꺼져 있습니다(rejectUnauthorized: false). 내부 네트워크에서 자체 서명 인증서를 쓸 때만 사용하세요. 그 외에는 통신 내용이 유출될 수 있습니다.',
        reauthorization_one:
          '구성원의 재인증이 필요한 계정이 {{count}}개 있습니다.',
        reauthorization_other:
          '구성원의 재인증이 필요한 계정이 {{count}}개 있습니다.',
        disabledWithAccounts_one:
          '비활성 상태입니다. 연결된 계정 {{count}}개의 동기화와 전송이 중지되었습니다.',
        disabledWithAccounts_other:
          '비활성 상태입니다. 연결된 계정 {{count}}개의 동기화와 전송이 중지되었습니다.',
        secretMissing:
          '{{secret}} 값이 설정되지 않아 구성원이 연결할 수 없습니다.',
        noPushTopic:
          'pushTopicName이 설정되지 않아 동기화 주기마다 새 메일을 확인합니다.',
      },
      providers: {
        disabled: '비활성',
        accountCount_one: '계정 {{count}}개',
        accountCount_other: '계정 {{count}}개',
        view: '보기',
        howToAdd: '제공업체 추가 방법',
        emptyTitle: '등록된 메일 제공업체가 없습니다',
        add: '제공업체 추가',
        search: '제공업체 검색',
        allTypes: '모든 유형',
        allStatuses: '모든 상태',
        actionsFor: '“{{name}}” 관리',
        edit: '편집',
        enable: '활성화',
        disable: '비활성화',
        delete: '삭제',
        saved: '“{{name}}” 저장됨',
        enabledDone: '“{{name}}” 활성화됨',
        disabledDone: '“{{name}}” 비활성화됨',
        deleted: '“{{name}}” 삭제됨',
        disableTitle: '“{{name}}” 제공업체를 비활성화하시겠습니까?',
        deleteTitle: '“{{name}}” 제공업체를 삭제하시겠습니까?',
        deleteDescription:
          '구성원이 이 제공업체로 메일함을 더 이상 연결할 수 없습니다.',
        inUseTitle: '“{{name}}” 제공업체가 사용 중입니다',
        disableDescription_one:
          '연결된 계정 {{count}}개의 동기화와 전송이 다시 활성화할 때까지 중지됩니다.',
        disableDescription_other:
          '연결된 계정 {{count}}개의 동기화와 전송이 다시 활성화할 때까지 중지됩니다.',
        inUseDescription_one:
          '아직 계정 {{count}}개가 연결되어 있습니다. 먼저 구성원이 계정을 제거해야 합니다.',
        inUseDescription_other:
          '아직 계정 {{count}}개가 연결되어 있습니다. 먼저 구성원이 계정을 제거해야 합니다.',
        emptyHint:
          '제공업체를 추가하면 구성원이 자신의 메일함을 연결할 수 있습니다.',
      },
      provider: {
        title: '제공업체 설정',
        name: '이름',
        type: '유형',
        status: '상태',
        enabled: '활성',
        accounts: '연결된 계정',
        settings: '설정 항목',
        capabilities: '지원 기능',
        key: '설정 키',
        copyKey: '설정 키 복사',
        sentCopyServer: '메일 서버에서 저장',
        sentCopyClient: '애플리케이션에서 “{{folder}}” 폴더에 저장',
        noPushTopic: '설정 안 됨. 동기화 주기마다 새 메일을 확인합니다',
        quotaPerUser_one: '사용자별 분당 {{count}}단위',
        quotaPerUser_other: '사용자별 분당 {{count}}단위',
        quotaPerProject_one: '프로젝트별 분당 {{count}}단위',
        quotaPerProject_other: '프로젝트별 분당 {{count}}단위',
        defaultQuota: 'Gmail 기본값',
        noSettings: '이 제공업체에는 표시할 설정이 없습니다.',
        fields: {
          imap: 'IMAP 서버',
          smtp: 'SMTP 서버',
          certificateCheck: '인증서 확인',
          sentCopy: '보낸 메일 사본',
          clientId: '클라이언트 ID',
          clientSecret: '클라이언트 시크릿',
          pushTopic: '푸시 토픽',
          quota: '할당량',
          tenant: '테넌트',
          password: '비밀번호',
          apiKey: 'API 키',
          secret: '시크릿',
        },
      },
      guide: {
        title: 'config.yml에서 설정',
        description:
          'config.yml에 작성한 설정은 애플리케이션을 다시 시작하면 적용됩니다.',
        configYml: 'config.yml',
        environment: '환경 변수',
        prompt: '개발 에이전트용 프롬프트',
        'imap-smtp': {
          step1:
            '메일 서비스의 IMAP 및 SMTP 서버 주소, 포트, 암호화 방식을 확인하세요.',
          step2:
            '아래와 같이 config.yml의 mail.providers에 인스턴스를 추가하고 애플리케이션을 다시 시작하세요.',
          step3:
            '구성원은 메일함 › 메일 설정에서 자신의 메일 주소와 비밀번호로 연결합니다. 공용 시크릿은 여기에 저장되지 않습니다.',
          prompt:
            '이 NocoBase 3 애플리케이션에 IMAP / SMTP 메일 제공업체를 추가해 줘:\n- config.yml의 mail.providers에 type: imap-smtp인 인스턴스를 추가한다\n- 우리 메일 서비스에 맞게 imap과 smtp의 host, port, secure를 설정하고 인증서 확인은 켜 둔다\n- SMTP 서버가 보낸 메일을 저장하지 않으면 sentCopyMode: client와 sentFolder를 설정한다\n변경한 다음 설정이 시작 시 검증을 통과하는지 확인해 줘.',
        },
        gmail: {
          step1:
            'Google Cloud Console에서 Gmail API를 활성화하고 “웹 애플리케이션” 유형의 OAuth 클라이언트를 만드세요.',
          step2: '아래 OAuth 리디렉션 URL을 승인된 리디렉션 URI로 등록하세요.',
          step3:
            '아래와 같이 클라이언트 ID와 클라이언트 시크릿을 config.yml에 작성하고 애플리케이션을 다시 시작하세요. config.yml은 서버의 비공개 파일이므로 저장소에 커밋하지 마세요.',
          prompt:
            '이 NocoBase 3 애플리케이션에 Gmail을 메일 제공업체로 추가해 줘:\n- config.yml의 mail.providers에 type: gmail인 gmail 인스턴스를 추가한다\n- clientId와 clientSecret 값을 config.yml에 작성한다. 서버의 비공개 파일이므로 저장소에 절대 커밋하지 않는다. 이 애플리케이션이 다른 방식으로 서버 설정을 관리한다면 그 방식에 맞춰 값을 연결한다\n- Google Cloud Console에 등록할 OAuth 리디렉션 URL을 알려 준다: {{callbackUrl}}\n- 실시간 푸시를 쓰려면 pushTopicName과 mail.pushWebhookUrl을 어떻게 설정해야 하는지 설명한다\n변경한 다음 설정이 시작 시 검증을 통과하는지 확인해 줘.',
        },
        microsoft: {
          step1:
            'Microsoft Entra 관리 센터에서 애플리케이션을 등록하고 웹 플랫폼을 추가하세요.',
          step2:
            '아래 OAuth 리디렉션 URL을 리디렉션 URI로 등록한 다음 클라이언트 암호를 만드세요.',
          step3:
            '아래와 같이 애플리케이션(클라이언트) ID와 클라이언트 암호를 config.yml에 작성하고 애플리케이션을 다시 시작하세요. config.yml은 서버의 비공개 파일이므로 저장소에 커밋하지 마세요.',
          prompt:
            '이 NocoBase 3 애플리케이션에 Microsoft 365를 메일 제공업체로 추가해 줘:\n- config.yml의 mail.providers에 type: microsoft인 microsoft 인스턴스를 추가한다\n- clientId와 clientSecret 값을 config.yml에 작성한다. 서버의 비공개 파일이므로 저장소에 절대 커밋하지 않는다. 이 애플리케이션이 다른 방식으로 서버 설정을 관리한다면 그 방식에 맞춰 값을 연결한다\n- tenant는 common, organizations 또는 우리 디렉터리(테넌트) ID로 설정한다\n- Microsoft Entra에 등록할 OAuth 리디렉션 URL을 알려 준다: {{callbackUrl}}\n변경한 다음 설정이 시작 시 검증을 통과하는지 확인해 줘.',
        },
        runtime: {
          step1:
            '실행 설정은 config.yml의 mail 바로 아래에 작성하거나 아래 MAIL_* 환경 변수로 지정하세요. 환경 변수가 config.yml보다 우선합니다.',
          step2: '푸시 웹훅 시크릿은 환경 변수에만 보관하세요.',
          step3: '변경 사항을 적용하려면 애플리케이션을 다시 시작하세요.',
          prompt:
            '이 NocoBase 3 애플리케이션의 메일 실행 설정을 변경해 줘:\n- config.yml의 mail 설정이나 해당하는 MAIL_* 환경 변수를 변경한다\n- MAIL_PUSH_WEBHOOK_SECRET 같은 시크릿은 환경 변수에만 보관한다\n변경한 다음 설정이 시작 시 검증을 통과하는지 확인하고, 변경한 내용을 정리해 줘.',
        },
        custom: {
          step1:
            '{{title}} 유형은 이 애플리케이션의 플러그인이 등록했습니다. 설정 항목은 해당 플러그인의 문서를 참고하세요.',
          step2:
            'config.yml의 mail.providers에 type: {{type}} 인스턴스를 추가하고 애플리케이션을 다시 시작하세요.',
          step3: '',
          prompt:
            '이 NocoBase 3 애플리케이션에 {{type}}({{title}}) 유형의 메일 제공업체를 추가해 줘:\n- config.yml의 mail.providers에 type: {{type}} 인스턴스를 추가한다\n- 이 유형을 등록한 플러그인에 필요한 설정을 작성한다. config.yml은 서버의 비공개 파일이므로 저장소에 절대 커밋하지 않는다\n변경한 다음 설정이 시작 시 검증을 통과하는지 확인해 줘.',
        },
      },
      accounts: {
        filter: { all: '전체' },
        statuses: {
          active: '정상',
          reauthorizationRequired: '재인증 필요',
          connecting: '연결 중',
          suspended: '비활성',
          revoked: '인증 철회됨',
          removing: '제거 중',
          removalFailed: '제거 실패',
        },
        provider: '제공업체',
        allProviders: '모든 제공업체',
        search: '구성원 또는 주소',
        lastSynced: '마지막 동기화',
        status: '상태',
        showRuns: '동기화 기록',
        showRunsOf: '{{address}} 동기화 기록',
        empty: '계정을 연결한 구성원이 없습니다',
        note: '관리자는 구성원의 계정을 인증하거나 제거할 수 없습니다. 구성원이 메일함 › 메일 설정에서 직접 다시 연결해야 합니다.',
        emptyHint: '구성원이 메일함을 연결하면 계정이 여기에 표시됩니다.',
      },
      logs: {
        accountFilter: '계정: {{address}}',
        removeAccountFilter: '계정 필터 제거',
        asOf: '{{time}} 기준(페이지를 넘겨도 유지됨)',
        empty: '이 기간의 기록이 없습니다',
        keep: '돌아가기',
        retrySyncTitle: '이 동기화를 다시 시도하시겠습니까?',
        retrySyncDescription: '이 구성원의 계정에서 새 동기화를 시작합니다.',
        retrySyncDone: '동기화를 다시 시작했습니다.',
        cancelSyncTitle: '이 동기화를 취소하시겠습니까?',
        cancelSyncDescription:
          '동기화가 중지됩니다. 이미 가져온 메일은 유지되며 다음 자동 동기화 때 이어서 진행합니다.',
        cancelSync: '동기화 취소',
        cancelSyncDone: '동기화를 취소했습니다.',
        retrySendTitle: '이 메일을 다시 보내시겠습니까?',
        retrySendDescription:
          '이 구성원의 계정에서 제공업체로 메일을 다시 전송합니다.',
        retryUnknownDescription:
          '첫 번째 전송을 제공업체가 접수했는지 알 수 없어, 받는 사람에게 같은 메일이 두 번 갈 수 있습니다.',
        retrySend: '다시 보내기',
        retrySendDone: '메일을 다시 보내기 위해 대기열에 추가했습니다.',
        cancelSendTitle: '이 전송을 취소하시겠습니까?',
        cancelSendDescription:
          '메일이 전송되지 않습니다. 구성원은 전송 기록에서 이 메일을 계속 확인할 수 있습니다.',
        cancelSend: '전송 취소',
        cancelSendDone: '전송을 취소했습니다.',
        emptyHint: '기간을 더 길게 선택하면 이전 기록을 볼 수 있습니다.',
      },
      runtime: {
        groups: {
          sync: '동기화 및 기록',
          oauth: 'Gmail 및 Microsoft 365 연결',
          push: '새 메일 즉시 받기',
        },
        automaticSyncInterval: '자동 동기화 주기',
        automaticSyncIntervalEffect:
          '메일함마다 새 메일을 확인하는 간격입니다.',
        syncBatchSize: '한 번에 동기화할 메일 수',
        syncBatchSizeEffect:
          '한 번에 가져오는 메일 수입니다. 제공업체가 요청을 제한하면 값을 줄이세요.',
        logRetention: '기록 보관 기간',
        logRetentionEffect:
          '동기화 기록과 전송 기록을 보관하는 기간입니다. 0으로 설정하면 계속 보관합니다. 메일은 삭제되지 않습니다.',
        oauthCallbackUrl: 'OAuth 리디렉션 URL',
        oauthCallbackUrlEffect:
          'Gmail 또는 Microsoft 365 제공업체를 추가할 때 Google이나 Microsoft 콘솔에 입력하세요.',
        oauthReturnUrl: '연결 후 열리는 페이지',
        oauthReturnUrlEffect:
          '구성원이 메일함을 연결한 다음 표시되는 페이지입니다.',
        minutes_one: '{{count}}분',
        minutes_other: '{{count}}분',
        days_one: '{{count}}일',
        days_other: '{{count}}일',
        keepForever: '계속 보관',
        minutesUnit: '분',
        messagesUnit: '통',
        daysUnit: '일',
        saved: '설정을 저장했습니다',
        push: '새 메일 즉시 받기',
        pushEffect:
          '다음 확인 시점까지 기다리지 않고 Gmail과 Microsoft 365에서 새 메일을 바로 알려 줍니다. 공개 HTTPS 주소가 필요합니다.',
        pushAddress: '알림을 받을 주소',
        pushGmailAddress: 'Google Cloud에 입력할 주소',
        pushGmailTokenHint:
          '인증을 사용하는 Pub/Sub 푸시 구독의 엔드포인트로 사용하고, 설정된 서비스 계정으로 서명하세요.',
        pushGmailHint:
          '저장하기 전에 Pub/Sub 푸시 구독에 복사해 두세요. 저장한 후에는 다시 표시되지 않습니다.',
        pushGmailTopic:
          '“{{name}}” 제공업체에는 푸시 토픽도 필요합니다. 편집 화면의 고급 항목에서 설정하세요.',
        pushRegenerate: '새 주소 만들기',
        pushGmailNeedsAddress:
          'Google Cloud용 주소를 확인하려면 위에 올바른 주소를 입력해 주세요.',
        copyPushGmailAddress: '“{{name}}” 주소 복사',
        copyPushAddress: '알림을 받을 주소 복사',
        setByEnvironment: '환경 변수 {{name}} 값으로 설정됨',
      },
      change: {
        reverted: '비워 둔 항목에는 배포 설정에서 지정한 값이 사용됩니다.',
        shadowed:
          '아직 적용되지 않았습니다. 환경 변수 {{name}} 값이 우선합니다.',
        overridden: '아직 적용되지 않았습니다. 배포 설정의 값이 우선합니다.',
        restart: '애플리케이션을 다시 시작하면 적용됩니다.',
      },
      form: {
        addTitle: '제공업체 추가',
        editTitle: '제공업체 편집',
        save: '저장',
        discard: '변경 사항 버리기',
        unsaved: '저장하지 않은 변경 사항이 있습니다',
        cancel: '취소',
        keepSecret: '변경 없음',
        conflict:
          '다른 사용자가 먼저 설정을 변경하여 최신 설정을 다시 불러왔습니다. 한 번 더 저장하면 변경 사항이 적용됩니다.',
        preset: '프리셋',
        presetCustom: '직접 설정',
        presetHints: {
          'gmail-imap':
            '구성원은 2단계 인증을 켜고 앱 비밀번호로 연결합니다. 팀이나 Google Workspace에서는 “Gmail(OAuth)” 유형을 권장합니다.',
          'yahoo-mail':
            '구성원은 Yahoo 계정 보안 설정에서 만든 앱 비밀번호로 연결합니다.',
          'icloud-mail':
            'SMTP는 587 포트의 STARTTLS만 지원하며 이미 입력되어 있습니다. 구성원은 Apple 앱 암호로 연결합니다.',
          'zoho-mail':
            '미국(.com) 계정용 서버입니다. EU, 인도, 중국 계정은 호스트 주소의 끝부분을 .eu, .in, .com.cn으로 변경하세요.',
          fastmail:
            '구성원은 Fastmail 설정에서 타사 앱용으로 만든 앱 비밀번호로 연결합니다.',
          'tencent-exmail':
            '구성원은 먼저 웹메일에서 IMAP/SMTP를 켠 다음, 인증 코드 또는 클라이언트 전용 비밀번호로 연결합니다.',
          'aliyun-qiye':
            '구성원은 먼저 웹메일에서 IMAP/SMTP를 켠 다음, 인증 코드 또는 클라이언트 전용 비밀번호로 연결합니다.',
          'qq-mail':
            '구성원은 먼저 웹메일에서 IMAP/SMTP를 켠 다음, 인증 코드 또는 클라이언트 전용 비밀번호로 연결합니다.',
          custom:
            '메일 서비스에서 안내하는 서버 주소, 포트, 암호화 방식을 입력하세요.',
        },
        typeFixed: '추가한 다음에는 유형을 변경할 수 없습니다.',
        advanced: '고급',
        port: '포트',
        encryption: '암호화',
        sentCopyServer: '메일 서버에서 저장',
        sentCopyClient: '애플리케이션에서 저장',
        sentFolder: '보낸 메일 폴더',
        verifyCertificate: '서버 인증서 확인',
        quotaProject: '할당량 프로젝트',
        quotaPerUser: '사용자별 분당 단위 수',
        quotaPerProject: '프로젝트별 분당 단위 수',
        errors: {
          required: '필수 항목입니다.',
          nameTaken: '이미 사용 중인 이름입니다.',
          port: '포트를 1~65535 사이로 입력해 주세요.',
          positiveInteger: '0보다 큰 정수를 입력해 주세요.',
          range: '{{min}}~{{max}} 사이의 정수를 입력해 주세요.',
          https: 'https://로 시작하는 공개 주소를 입력해 주세요.',
          returnPage:
            '/main/mailboxes/accounts와 같은 경로나 전체 주소를 입력해 주세요.',
          tooLong: '{{max}}자 이내로 입력해 주세요.',
          secretMissing:
            '저장된 클라이언트 시크릿이 없어 구성원이 연결할 수 없습니다. 입력해 주세요.',
        },
      },
    },
  },
};

export default pagesKoKR;
