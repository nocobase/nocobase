import auditLabels from '../../locales/ko-KR.js';
import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const koKR: LocaleResource<typeof enUS> = {
  ...auditLabels,
  errors: {
    generic: '문제가 발생했습니다. 다시 시도하세요.',
    network: '서버에 연결할 수 없습니다. 연결 상태를 확인하고 다시 시도하세요.',
    rateLimited: '시도 횟수가 너무 많습니다. 잠시 후 다시 시도하세요.',
    INVALID_EMAIL_OR_PASSWORD: '이메일 또는 비밀번호가 올바르지 않습니다.',
    INVALID_USERNAME_OR_PASSWORD:
      '사용자 이름 또는 비밀번호가 올바르지 않습니다.',
    INVALID_PASSWORD: '비밀번호가 올바르지 않습니다.',
    INVALID_EMAIL: '올바른 이메일 주소를 입력하세요.',
    INVALID_USERNAME:
      '사용자 이름에는 영문자, 숫자, 밑줄, 점만 사용할 수 있습니다.',
    USERNAME_TOO_SHORT: '사용자 이름이 너무 짧습니다.',
    USERNAME_TOO_LONG: '사용자 이름이 너무 깁니다.',
    USERNAME_IS_ALREADY_TAKEN: '이미 사용 중인 사용자 이름입니다.',
    USER_ALREADY_EXISTS: '이 이메일로 된 계정이 이미 있습니다.',
    USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL:
      '이 이메일로 된 계정이 이미 있습니다. 다른 이메일을 사용하세요.',
    PASSWORD_TOO_SHORT: '비밀번호가 너무 짧습니다.',
    RESET_PASSWORD_DISABLED:
      '셀프 비밀번호 재설정이 활성화되어 있지 않습니다. 관리자에게 비밀번호 재설정을 요청하세요.',
    PASSWORD_TOO_LONG: '비밀번호가 너무 깁니다.',
    EMAIL_NOT_VERIFIED: '로그인하기 전에 이메일 주소를 인증하세요.',
    INVALID_TOKEN: '링크가 유효하지 않거나 만료되었습니다.',
    TOKEN_EXPIRED: '링크가 만료되었습니다.',
    ACCOUNT_DISABLED: '비활성화된 계정입니다. 관리자에게 문의하세요.',
    SERVICE_ACCOUNT_NO_LOGIN:
      '서비스 계정은 로그인할 수 없으며 API 키를 통해서만 작동합니다.',
    invalidOriginWithAddress:
      '신뢰할 수 없는 출처입니다. config.yml의 app.publicOrigin을 {{origin}}(으)로 설정하고 애플리케이션을 다시 시작한 후 다시 시도하세요.',
    INVALID_ORIGIN:
      '신뢰할 수 없는 출처입니다. config.yml의 app.publicOrigin을 확인하고 애플리케이션을 다시 시작한 후 다시 시도하세요.',
    FAILED_TO_UNLINK_LAST_ACCOUNT:
      '로그인할 수 있는 유일한 방법은 연결을 해제할 수 없습니다.',
    INVALID_CSRF_ORIGIN:
      '다른 사이트에서 온 요청이라 거부되었습니다. 페이지를 새로 고친 후 다시 시도하세요.',
    SESSION_NOT_FRESH:
      '보안을 위해 로그아웃한 뒤 다시 로그인하고 한 번 더 시도하세요.',
    ACCOUNT_NOT_FOUND:
      '이 계정을 찾을 수 없습니다. 페이지를 새로 고친 후 다시 시도하세요.',
    APP_ACCESS_DENIED:
      '이 계정에는 이 애플리케이션에 대한 접근 권한이 없습니다.',
    SESSION_EXPIRED: '세션이 만료되었습니다. 다시 로그인한 뒤 다시 시도하세요.',
    SOCIAL_ACCOUNT_ALREADY_LINKED:
      '이 외부 계정은 이미 다른 사용자에게 연결되어 있습니다.',
    LINKED_ACCOUNT_ALREADY_EXISTS: '이 계정은 이미 연결되어 있습니다.',
    CREDENTIAL_ACCOUNT_NOT_FOUND: '계정에 비밀번호가 설정되어 있지 않습니다.',
  },
  settings: {
    title: '인증',
    navigationDescription:
      '로그인, 가입, 비밀번호 복구, 로그인 유지 방식을 설정합니다.',
    description: '로그인, 가입, 비밀번호 복구, 로그인 유지 방식을 설정합니다.',
    loadFailed: '인증 설정을 불러오지 못했습니다.',
    retry: '다시 시도',
    yes: '예',
    no: '아니요',
    source: {
      env: '환경 변수',
      file: 'config.yml',
      code: '코드',
      default: '기본값',
      store: '여기서 저장됨',
    },
    columns: {
      actions: '작업',
      source: '출처',
      method: '방식',
      config: '설정',
      status: '상태',
    },
    duration: {
      days_one: '{{count}}일',
      days_other: '{{count}}일',
      hours_one: '{{count}}시간',
      hours_other: '{{count}}시간',
      minutes_one: '{{count}}분',
      minutes_other: '{{count}}분',
      seconds_one: '{{count}}초',
      seconds_other: '{{count}}초',
    },
    tabs: {
      methods: '로그인 방식',
      registration: '가입',
      password: '비밀번호 및 복구',
      session: '세션 및 보안',
    },
    issues: {
      title_one: '확인이 필요한 항목이 {{count}}개 있습니다',
      title_other: '확인이 필요한 항목이 {{count}}개 있습니다',
      passwordResetUnavailable:
        '비밀번호 복구가 꺼져 있습니다. 비밀번호를 잊은 사용자는 관리자에게 초기화를 요청해야 합니다.',
      publicOriginMissing:
        'app.publicOrigin이 설정되지 않아 이메일 속 링크와 외부 로그인 콜백 URL을 만들 수 없습니다.',
      registrationFeedback:
        '이미 계정이 있는 이메일로 가입하면 사용자에게 아무런 안내가 없습니다. 가입 후 로그인, 이메일 인증 또는 기존 사용자 알림을 켜세요.',
      view: '보기',
    },
    status: {
      enabled: '켜짐',
      incomplete: '미완료',
      disabled: '꺼짐',
      error: '사용되지 않음',
      notConfigured: '설정 안 됨',
    },
    methods: {
      details: '자세히',
      howToEnable: '켜는 방법',
      missingSettings: '{{provider}}에 {{settings}}이(가) 없습니다',
      migration: '데이터베이스 마이그레이션',
      noteMigration:
        '새 테이블이 필요한 방법(2단계 인증, 패스키)은 데이터베이스 마이그레이션이 필요합니다.',
      noteUsers:
        '사용자 비활성화, 비밀번호 초기화, 세션 해지는 사용자 목록에서 해당 행의 작업 메뉴로 할 수 있습니다.',
      password: {
        title: '비밀번호',
        descriptionEmail: '이메일과 비밀번호',
        description: '이메일 또는 사용자 이름과 비밀번호',
      },
      device: {
        title: '명령줄 로그인',
        description: '명령줄 도구의 로그인을 브라우저에서 승인합니다(/device)',
      },
      apiKey: {
        title: 'API 키',
        description: '로그인 페이지 없이 프로그램이 API를 호출합니다',
      },
      sso: {
        title: '싱글 사인온(OIDC)',
        description: 'Feishu, DingTalk, WeCom, Okta, Microsoft Entra ID 등',
      },
      social: {
        title: '소셜 계정',
        description: 'Google, GitHub, Microsoft 등',
      },
      twoFactor: {
        title: '2단계 인증',
        description: '비밀번호 입력 후 일회용 코드를 입력합니다',
      },
      passkey: {
        title: '패스키',
        description: '지문, 얼굴 또는 보안 키로 로그인합니다',
      },
    },
    signInPage: {
      title: '로그인 페이지 구성',
      password: '이메일 또는 사용자 이름과 비밀번호',
      signUp: '계정이 없으신가요? 가입',
      forgotPassword: '비밀번호 찾기',
      providers: '{{names}}(으)로 로그인',
      noProviders: '외부 서비스 로그인 버튼',
      noButton: '설정됨, 로그인 페이지에 버튼 없음',
      notRendered: '사용 중이지만 로그인 페이지에 표시되지 않음',
      hidden: '표시 안 함',
    },
    registration: {
      title: '직접 가입',
      selfSignUp: '사용자가 직접 가입할 수 있음',
      allowed: '허용',
      notAllowed: '허용 안 함',
      autoSignIn: '가입 직후 로그인',
      requireEmailVerification: '이메일 인증',
      required: '필수',
      notRequired: '필수 아님',
      invite: '초대',
      inviteAction: '사용자에서 초대',
      inviteLabel: '초대 링크',
      inviteValue: '「사용자」에서 발송',
      inviteEmail: '초대 메일',
    },
    password: {
      title: '비밀번호 규칙',
      username: '사용자 이름',
      usernameValue:
        '영문자, 숫자, 밑줄 또는 점 {{min}}~{{max}}자, 대소문자 구분 안 함',
      minLength: '최소 길이',
      maxLength: '최대 길이',
      characters: '자',
    },
    reset: {
      title: '비밀번호 찾기(이메일로 복구)',
      off: '꺼짐',
      enabled: '이메일로 복구',
      senderMailer: '메일러 {{name}} 사용',
      senderInline: 'auth.email({{provider}}) 사용',
      sender_legacyChannel: '기존 알림 채널 사용',
      sender_custom: '애플리케이션 자체 콜백',
      sender_none: '메일 발송이 설정되지 않았습니다',
      publicOrigin: '애플리케이션의 공개 주소',
      publicOriginMissing: '설정되지 않아 초기화 링크를 만들 수 없습니다',
      customLabel: '재설정 메일',
      mailer: '발송 서비스',
      mailerDefault: '기본 발송 서비스({{name}})',
      mailerDefaultNone: '기본 발송 서비스',
      addMailChannel: '「알림」에서 이메일 채널 추가',
    },
    session: {
      title: '세션',
      expiresIn: '로그인 유지 기간',
      updateAge: '갱신 간격',
      updateAgeValue: '{{duration}}마다 최대 한 번',
      storage: '저장 위치',
      storage_database: '데이터베이스',
      storage_cache: '캐시만',
      cookieCache: '쿠키 캐시',
      cookie: '쿠키',
      httpsOnly: 'HTTPS만',
      httpAndHttps: 'HTTP 및 HTTPS',
    },
    security: {
      title: '키와 쿠키',
      signingKeys: '서명 키',
      keys_authSecret: '버전이 없는 단일 auth.secret',
      keys_authSecrets_one:
        'auth.secrets에 설정됨 · 현재 v{{version}}, 이전 버전 {{count}}개 보관',
      keys_authSecrets_other:
        'auth.secrets에 설정됨 · 현재 v{{version}}, 이전 버전 {{count}}개 보관',
      keys_secretsKeys_one:
        'secrets.keys에서 파생됨 · 현재 v{{version}}, 이전 버전 {{count}}개 보관',
      keys_secretsKeys_other:
        'secrets.keys에서 파생됨 · 현재 v{{version}}, 이전 버전 {{count}}개 보관',
      oauthTokens: '외부 서비스 토큰',
      encrypted: '암호화하여 저장',
      notEncrypted: '암호화하지 않고 저장',
      rateLimit: '로그인 요청 제한',
      rateLimitEnabled: '요청 제한',
      rateLimitWindow: '시간 범위',
      rateLimitMax: '범위당 요청 수',
      requests: '회',
    },
    blocked: {
      title: '로그인할 수 없는 계정',
      disabled: '비활성화된 사용자',
      service: '서비스 계정',
      none: '없음',
      count_one: '{{count}}개',
      count_other: '{{count}}개',
    },
    off: '꺼짐',
    form: {
      unsaved: '저장하지 않은 변경 사항',
      discard: '변경 취소',
      save: '저장',
      saved: '설정을 저장했습니다',
      savedNow: '새 로그인과 요청에 바로 적용됩니다.',
      shadowed:
        '아직 적용되지 않음: 환경 변수 {{name}}이(가) 값을 정하고 있습니다.',
      overridden: '아직 적용되지 않음: 배포 설정이 값을 정하고 있습니다.',
      discardTitle: '저장하지 않은 변경 사항을 버릴까요?',
      discardDescription:
        '변경 사항이 저장되지 않았습니다. 계속하면 사라집니다.',
      keepEditing: '계속 편집',
      readOnlyFrom: '여기서 변경할 수 없음 · 설정 위치',
      unit: '단위',
      units: {
        seconds: '초',
        minutes: '분',
        hours: '시간',
        days: '일',
      },
      viewOnly:
        '이 설정을 볼 수는 있지만 바꿀 수는 없습니다. 인증의 「구성」 권한이 필요합니다.',
      storeDisabled:
        '애플리케이션에 설정 저장소가 없어 여기서 저장할 수 없습니다. config.yml에서 바꾼 뒤 다시 시작하세요.',
      noStore:
        '애플리케이션 실행 중에는 이 설정을 바꿀 수 없습니다. config.yml에서 바꾼 뒤 다시 시작하세요.',
      errors: {
        range: '{{min}}부터 {{max}}까지의 정수를 입력하세요.',
        durationRange: '{{min}}부터 {{max}}까지의 시간을 입력하세요.',
        minAboveMax: '최소 길이는 최대 길이보다 클 수 없습니다.',
        updateAgeAboveExpiry: '로그인 유지 기간보다 길 수 없습니다.',
        noVerificationSender:
          '인증 메일을 보낼 발송 서비스가 아직 없습니다. 먼저 이메일 채널을 추가하세요.',
        noResetSender:
          '재설정 메일을 보낼 발송 서비스가 아직 없습니다. 먼저 이메일 채널을 추가하세요.',
        invalid: '이 값은 허용되지 않았습니다.',
        conflict:
          '다른 사람이 먼저 설정을 바꿨습니다. 최신 값을 불러왔고 입력한 내용은 유지했습니다. 확인 후 다시 저장하세요.',
        readOnly: '이 설정은 여기서 저장할 수 없습니다.',
        locked:
          '바꾼 설정 중 하나가 배포 설정으로 고정되어 있어 여기서 바꿀 수 없습니다.',
        forbidden: '이 설정을 바꿀 권한이 없습니다.',
        failed: '설정을 저장하지 못했습니다. 다시 시도하세요.',
      },
    },
  },
  guide: {
    handOver: '에이전트에게 맡기기',
    promptHint:
      '이 애플리케이션의 구성으로 채워져 있습니다. 필요하면 복사하기 전에 수정하세요.',
    publicOriginMissing:
      'app.publicOrigin이 설정되지 않아 프롬프트에는 지금 보고 있는 주소({{origin}})를 사용했습니다. 공개 주소가 맞는지 확인하세요.',
    notes: '참고',
    after: '배포 후',
    twoFactor: {
      title: '2단계 인증 켜기',
      description:
        '켜면 사용자는 계정 및 보안에서 인증 앱을 설정하고, 비밀번호 입력 후 6자리 코드를 입력합니다. 코드 변경, 데이터베이스 마이그레이션, 재배포가 필요합니다. 아래 프롬프트를 개발 에이전트(애플리케이션 저장소에서 사용하는 Claude Code, Codex 등)에게 전달하세요. 이 페이지에서는 아무것도 저장되지 않습니다.',
      note1:
        '아무에게도 사용을 강제하지 않습니다. 각 사용자가 계정 및 보안에서 직접 설정합니다.',
      after:
        '로그인 방식에서 해당 행이 켜짐으로 표시되고, 계정 및 보안에 2단계 인증 섹션이 나타납니다.',
    },
    passkey: {
      title: '패스키 켜기',
      description:
        '켜면 사용자는 계정 및 보안에서 패스키(지문, 얼굴 또는 보안 키)를 추가할 수 있고, 로그인 페이지에 "패스키로 로그인"이 표시됩니다. 코드 변경, 데이터베이스 마이그레이션, 재배포가 필요합니다. 아래 프롬프트를 개발 에이전트(애플리케이션 저장소에서 사용하는 Claude Code, Codex 등)에게 전달하세요. 이 페이지에서는 아무것도 저장되지 않습니다.',
      note1:
        '패스키는 HTTPS(localhost 제외)에서만 동작하며, 그렇지 않으면 브라우저가 거부합니다.',
      note2:
        '배포 후 도메인을 변경하면 이미 추가된 모든 패스키가 무효가 됩니다.',
      after:
        '로그인 방식에서 해당 행이 켜짐으로 표시되고, 로그인 페이지에 "패스키로 로그인"이 나타나며, 계정 및 보안에 패스키 섹션이 나타납니다.',
    },
  },
  prompt: {
    title: '프롬프트',
    copy: '프롬프트 복사',
    label: '개발 에이전트용 프롬프트',
    followSignIn:
      'nocobase-app-plugin-authentication Skill의 "Adding sign-in methods" 참조 문서를 따르세요.',
    followPlugin:
      'nocobase-app-plugin-authentication Skill의 "Enabling an official Better Auth plugin" 참조 문서를 따르세요.',
    discoveryUnknown:
      '({{name}}이(가) 공개하는 OIDC 디스커버리 URL로, /.well-known/openid-configuration으로 끝납니다)',
    sso: {
      intro:
        '이 NocoBase 애플리케이션에서 {{name}}과(와)의 싱글 사인온을 켜세요(auth.authenticators, type: oidc).',
      add: 'server/config/auth.ts의 authenticators에 type: oidc, discoveryUrl {{discovery}}인 {{id}}를 추가하고, 이미 있는 항목은 그대로 두세요.',
    },
    application: '애플리케이션은 {{appName}}이며 {{origin}}에서 접속합니다.',
    oauth: {
      intro:
        '이 NocoBase 애플리케이션에서 {{name}}(으)로 로그인하도록 켜세요. type: social은 {{name}}을(를) 지원하지 않으므로 auth.authenticators에서 type: oidc로 연결하세요. type: oidc에는 OAuth 2.0 제공자의 엔드포인트도 지정할 수 있습니다.',
      add: 'server/config/auth.ts의 authenticators에 type: oidc인 {{id}}를 추가하고, 이미 있는 항목은 그대로 두세요. {{name}}이(가) OIDC 디스커버리를 공개하면 discoveryUrl을 설정하세요. 그렇지 않으면 {{name}}의 문서를 보고 authorizationUrl, tokenUrl, userInfoUrl을 설정하세요. 이 경우 사용자 정보는 계정 id를 sub 또는 id로 반환하고 이메일도 반환해야 합니다. {{name}}의 방식이 이와 다르면 Skill의 authenticators 참조 문서에 있는 "Provide a type from the application"에 따라 전용 인증 방법 유형을 등록하세요.',
    },
    social: {
      intro:
        '이 NocoBase 애플리케이션에서 {{name}}(으)로 로그인하도록 켜세요(auth.authenticators, type: social).',
      add: 'server/config/auth.ts의 authenticators에 type: social, provider: {{id}}인 {{id}}를 추가하고, 이미 있는 항목은 그대로 두세요.',
    },
    custom: {
      intro:
        '이 NocoBase 애플리케이션에서 {{name}}과(와)의 싱글 사인온을 켜세요. {{name}}의 로그인은 OIDC 표준을 따르지 않아 type: oidc로 연결할 수 없습니다. 전용 인증 방법 유형을 등록하고 auth.authenticators에서 구성하세요.',
      add: 'Skill의 authenticators 참조 문서에 있는 "Provide a type from the application"에 따라 server/providers/{{id}}-sign-in.ts에서 authenticatorTypesToken을 통해 {{type}} 유형을 등록하고, 그 프로바이더를 server/providers/index.ts에 추가하세요. 그런 다음 server/config/auth.ts의 authenticators에 이 유형의 {{id}}를 추가하고, 이미 있는 항목은 그대로 두세요.',
      feishu:
        '클라이언트 ID는 Feishu 앱의 App ID, 클라이언트 시크릿은 App Secret입니다. 계정은 union_id로 식별합니다. 이메일이 필요하면 Feishu 앱에서 contact:user.email:readonly 권한을 켜고 scopes에서 요청하세요.',
      dingtalk:
        '클라이언트 ID와 클라이언트 시크릿은 DingTalk 앱의 것을 사용하며, 앱에는 Contact.User.Read 권한이 필요합니다. 계정은 unionId로 식별합니다. 자신의 조직만 허용하려면 scopes에서 openid와 corpid를 요청하고 corpId가 다른 토큰을 거부하세요.',
      wecom:
        '클라이언트 ID는 기업의 CorpID, 클라이언트 시크릿은 앱의 Secret, agentId는 앱의 AgentId입니다. 계정은 userid로 식별합니다. WeCom 관리 콘솔에서 {{origin}}의 도메인을 앱의 웹 로그인 콜백 도메인으로 설정하고, 서버의 아웃바운드 IP 주소를 신뢰할 수 있는 IP에 추가하세요.',
    },
    credentials:
      'clientId와 clientSecret은 env에서 환경 변수 {{prefix}}_CLIENT_ID와 {{prefix}}_CLIENT_SECRET으로 매핑하고, 코드에는 절대 직접 쓰지 마세요.',
    firstSignIn: {
      create:
        '첫 로그인: 직접 가입과 같은 역할로 계정을 자동 생성합니다(signUp: create).',
      existing:
        '첫 로그인: 기존 계정만 허용합니다(signUp: existing). 사용자를 먼저 사용자 목록에서 초대하고, 사용자는 계정 및 보안에서 {{name}}을(를) 연결한 뒤 그것으로 로그인합니다.',
    },
    matching:
      'authenticators는 제공자의 신원으로 계정을 일치시키며 이메일로 기존 사용자와 병합하지 않으므로, account.accountLinking은 그대로 두세요.',
    callback:
      '콜백 URL은 {{callback}}입니다. app.publicOrigin이 {{origin}}인지 확인하세요.',
    checkProvider:
      '로그인 페이지에 "{{name}}(으)로 로그인"이 표시되는지, 그리고 계정 및 보안에서 {{name}}을(를) 연결하고 해제할 수 있는지 확인하세요. 두 곳 모두 자동으로 표시하므로 client/plugins.ts는 바꾸지 않아도 됩니다. 로그인 페이지가 아직 useAuthenticatorSignInButtons()를 호출하지 않는 경우에만 추가하세요.',
    testsProvider:
      '로그인 흐름 테스트를 추가하고 lint, typecheck, test and build를 실행하세요. 데이터베이스 마이그레이션은 필요 없습니다.',
    configIntro: '시작점이 되는 구성:',
    config: {
      merge: '기존 defineAuthConfig()에 병합하고 이미 있는 항목은 유지',
      discovery: 'A. 제공자가 OIDC discovery를 게시하는 경우.',
      endpoints:
        'B. 일반 OAuth 2.0: 대신 이 항목을 사용하세요. 사용자 정보는 sub 또는 id와 email을 반환해야 합니다.',
      placeholderEmail:
        'Better Auth에는 이메일 주소가 필요합니다. .invalid로 끝나는 주소로는 메일이 전송되지 않습니다.',
      authCode:
        'DingTalk는 인증 코드를 authCode로 돌려주지만 Better Auth는 code를 읽습니다.',
      corpToken:
        '기업의 액세스 토큰은 반환하지 마세요. Better Auth가 이 사람의 토큰으로 저장하게 됩니다.',
    },
    doneProvider:
      '작업이 끝나면 변경한 파일과 배포 환경에서 설정해야 할 환경 변수를 알려주세요.',
    twoFactor: {
      intro:
        '이 NocoBase 애플리케이션에서 2단계 인증을 켜세요(Better Auth 공식 플러그인 twoFactor).',
      add: 'server/config/auth.ts에서 better-auth/plugins의 twoFactor({ issuer: {{appName}} })를 plugins에 추가하고, client/config/auth.ts에서 better-auth/client/plugins의 twoFactorClient()를 추가하세요. 이미 있는 플러그인은 그대로 둡니다.',
      migration:
        'database/main/migrations/에 설치된 better-auth 버전의 twoFactor 스키마를 따르는 마이그레이션을 추가하세요(Skill에 1.7.21용이 있습니다). twoFactor 테이블을 만들고 user에 twoFactorEnabled를 추가하며, down도 작성하세요. better-auth 자체의 migrate나 스키마 생성은 실행하지 마세요.',
      account:
        '계정 및 보안에 2단계 인증 섹션을 추가하세요(페이지를 확장하거나 authentication({ accountSecurityComponentLoader })로 교체). 사용자는 비밀번호로 켜고, 인증 앱으로 코드를 스캔해 확인하고, 백업 코드를 보관하며, 다시 끌 수 있습니다. 모든 사용자에게 선택 사항으로 유지합니다.',
      signIn:
        '로그인 페이지에서 로그인이 twoFactorRedirect로 응답하면 코드를 요청하고 twoFactor.verifyTotp로 마무리하세요. 백업 코드는 twoFactor.verifyBackupCode를 사용합니다.',
      tests:
        '계정 및 보안에 2단계 인증 섹션이 표시되는지 확인하세요. 마이그레이션 테스트와 로그인 흐름 테스트를 추가하고 lint, typecheck, test and build를 실행하세요.',
    },
    passkey: {
      intro:
        '이 NocoBase 애플리케이션에서 패스키를 켜세요(Better Auth 공식 플러그인 passkey, @better-auth/passkey 패키지).',
      add: "better-auth와 같은 버전의 @better-auth/passkey를 설치하세요. server/config/auth.ts에서 @better-auth/passkey의 passkey를 plugins에 추가하고 rpName은 {{appName}}으로 합니다. rpID(호스트 이름)와 origin은 직접 쓰지 말고 app.publicOrigin에서 읽으세요. 공개 주소는 {{origin}}이므로 app.publicOrigin을 그 값으로 설정하세요. snake_case 컬럼 이름으로는 credentialID를 되돌릴 수 없으므로 schema: { passkey: { fields: { credentialID: 'credentialId' } } }를 전달하세요. client/config/auth.ts에서는 @better-auth/passkey/client의 passkeyClient를 추가하세요. 이미 있는 플러그인은 그대로 둡니다.",
      migration:
        'database/main/migrations/에 설치된 버전의 passkey 스키마를 따르는 마이그레이션을 추가하세요(Skill에 1.7.21용이 있습니다). credentialID는 credentialId로 저장합니다. passkey 테이블을 만들고 down도 작성하세요. better-auth 자체의 migrate나 스키마 생성은 실행하지 마세요.',
      account:
        '계정 및 보안에 패스키 섹션을 추가하세요(페이지를 확장하거나 authentication({ accountSecurityComponentLoader })로 교체). 사용자는 여기서 패스키를 추가하고, 이름을 바꾸고, 삭제합니다.',
      signIn: '로그인 페이지에 "패스키로 로그인"을 추가하세요(signIn.passkey).',
      tests:
        '계정 및 보안에 패스키 섹션이 표시되고 로그인 페이지에 패스키 버튼이 표시되는지 확인하세요. 마이그레이션 테스트를 추가하고 lint, typecheck, test and build를 실행하세요.',
    },
    doneMethod: '작업이 끝나면 변경한 파일과 배포할 때 주의할 점을 알려주세요.',
  },
  sso: {
    breadcrumb: '싱글 사인온 또는 소셜 로그인 켜기',
    title: '싱글 사인온(OIDC) 켜기',
    socialTitle: '소셜 로그인 켜기',
    description:
      '아이덴티티 제공자에서 애플리케이션을 만든 다음, 아래 프롬프트를 개발 에이전트(애플리케이션 저장소에서 사용하는 Claude Code, Codex 등)에게 전달하세요. 클라이언트 시크릿은 배포 환경의 환경 변수에 두며 여기에는 입력하지 않습니다. 이 페이지에서는 아무것도 저장되지 않습니다.',
    provider: '아이덴티티 제공자',
    presets: { feishu: 'Feishu', dingtalk: 'DingTalk', wecom: 'WeCom' },
    other: '기타',
    id: '식별자',
    idLocked:
      '{{name}}의 id로, 콜백 URL의 일부입니다. 다른 제공자는 기타를 선택하세요.',
    idHint:
      '콜백 URL의 일부입니다. 배포 후에는 변경하지 마세요. 연결된 계정이 동작하지 않게 됩니다.',
    createApp: '1. {{name}}에서 애플리케이션 만들기',
    copy: '복사',
    copied: '복사됨',
    callbackHint:
      '이 콜백 URL을 {{name}}의 개발자 콘솔에 리디렉션 URL로 입력하고, 클라이언트 ID와 클라이언트 시크릿을 메모해 두세요.',
    publicOriginMissing:
      'app.publicOrigin이 설정되지 않아 콜백 URL에는 지금 보고 있는 주소를 사용했습니다. 공개 주소가 맞는지 확인하세요.',
    firstSignIn: '2. 첫 로그인',
    create: '계정 자동 생성',
    createHint:
      '{{name}}(으)로 처음 로그인하면 직접 가입과 같은 역할로 새 사용자를 만듭니다.',
    existing: '기존 계정만',
    existingHint:
      '먼저 사용자 목록에서 사용자를 초대하세요. 사용자는 계정 및 보안에서 {{name}}을(를) 연결한 뒤 그것으로 로그인합니다.',
    handOver: '3. 에이전트에게 맡기기',
    promptHint:
      '위의 선택에 따라 업데이트됩니다. 필요하면 복사하기 전에 수정하세요.',
    deploy: '4. 배포',
    deployDescription:
      '배포 환경에 {{prefix}}_CLIENT_ID와 {{prefix}}_CLIENT_SECRET을 설정하고 다시 배포하세요. 로그인 방식에서 해당 행이 켜짐으로 표시되고, 로그인 페이지에 "{{name}}(으)로 로그인"이 표시됩니다.',
    back: '뒤로',
  },
  authenticatorUi: {
    listFailed: '인증 방법을 불러올 수 없습니다.',
    loadFailed: '페이지의 이 부분을 불러올 수 없습니다.',
    edit: '편집',
    editNamed: '{{name}} 편집',
    view: '보기',
    viewNamed: '{{name}} 보기',
    close: '닫기',
    copy: '{{name}} 복사',
    copied: '복사됨',
    copyFailed: '복사할 수 없습니다. 텍스트를 선택해 직접 복사하세요.',
    columns: {
      name: '이름',
      type: '유형',
    },
    signIn: {
      failed: '로그인할 수 없습니다. 다시 시도하세요.',
      notLinked:
        '이 계정은 아직 사용자와 연결되지 않았습니다. 다른 방법으로 로그인한 다음 계정 및 보안에서 연결하세요.',
      signUpDisabled:
        '이 계정에 해당하는 사용자가 없습니다. 관리자에게 문의하세요.',
      cancelled: '로그인이 취소되었습니다.',
    },
    form: {
      addTitle: '인증 방법 추가',
      editTitle: '{{name}} 편집',
      addDescription: '저장하면 재시작 없이 바로 사용됩니다.',
      nameHint:
        '소문자, 숫자, 하이픈을 사용하고 문자로 시작합니다. 나중에 바꿀 수 없습니다.',
      enabled: '사용',
      usernameHint: '끄면 이메일과 비밀번호로만 로그인할 수 있습니다.',
      callbackUrl: '콜백 URL',
      callbackHint: '이 주소를 ID 공급자에 등록하세요.',
      locked: '배포 설정에서 정한 값이라 여기에서 바꿀 수 없습니다.',
      onePerLine: '한 줄에 하나씩 입력하세요.',
      choose: '선택',
      keepSecret: '저장되어 있습니다. 비워 두면 유지됩니다.',
      test: '연결 테스트',
      testPassed: '연결이 정상입니다.',
      testFailed: '연결을 테스트할 수 없습니다. 다시 시도하세요.',
      saved: '{{name}} 저장됨',
      saveFailed: '인증 방법을 저장할 수 없습니다. 다시 시도하세요.',
      errors: {
        required: '이 항목을 입력하세요.',
        name: '소문자, 숫자, 하이픈을 32자까지 사용하고 문자로 시작하세요.',
        nameTaken: '이미 사용 중인 이름입니다.',
      },
    },
    restore: {
      title: '{{name}}을(를) 복원할까요?',
      description: '여기에 저장한 설정을 제거하고 배포 설정을 다시 사용합니다.',
      action: '배포 설정으로 복원',
      done: '{{name}} 복원됨',
    },
    identityChange: {
      title: '계정 식별 방식을 바꿀까요?',
      description:
        '{{name}}에 연결된 계정이 {{total}}개 있습니다. 변경 후 공급자가 이 사람들을 다르게 식별할 수 있으며, 로그인하지 못할 수 있습니다.',
      action: '변경',
    },
  },
  account: {
    title: '계정 및 보안',
    navigationDescription: '로그인 정보, 비밀번호, 기기를 관리합니다.',
    description:
      '로그인 정보, 비밀번호, 로그인되어 있는 기기를 관리합니다. 여기서 바꾼 내용은 본인에게만 적용됩니다.',
    cancel: '취소',
    save: '저장',
    failed: '문제가 발생했습니다. 다시 시도하세요.',
    loadFailed: '로그인 계정을 불러오지 못했습니다.',
    profile: {
      title: '프로필',
      name: '표시 이름',
      change: '표시 이름 변경',
      changed: '표시 이름을 변경했습니다',
    },
    signIn: {
      title: '로그인 정보',
      username: '사용자 이름',
      email: '이메일',
      contactAdmin: '사용자 이름이나 이메일을 바꾸려면 관리자에게 요청하세요.',
    },
    password: {
      title: '비밀번호',
      changedAt: '마지막 변경: {{date}}',
      change: '비밀번호 변경',
      none: '연결된 계정으로 비밀번호 없이 로그인합니다.',
      mismatch: '새 비밀번호가 일치하지 않습니다.',
      changed: '비밀번호가 변경되었습니다',
      current: '현재 비밀번호',
      new: '새 비밀번호',
      confirm: '새 비밀번호 확인',
      revokeOthers: '다른 기기에서 로그아웃',
      revokeOthersCount_one: '다른 기기에서 로그아웃({{count}})',
      revokeOthersCount_other: '다른 기기에서 로그아웃({{count}})',
    },
    devices: {
      title: '로그인된 기기',
      count_one: '기기 {{count}}대',
      count_other: '기기 {{count}}대',
      signOutOthers: '다른 모든 기기에서 로그아웃',
      signedOutOthers: '다른 모든 기기에서 로그아웃되었습니다',
      signOutOthersTitle: '다른 모든 기기에서 로그아웃하시겠습니까?',
      signOutOthersDescription_one:
        '다른 기기 {{count}}대는 다시 로그인해야 합니다. 이 기기는 로그인된 상태로 유지됩니다.',
      signOutOthersDescription_other:
        '다른 기기 {{count}}대는 다시 로그인해야 합니다. 이 기기는 로그인된 상태로 유지됩니다.',
      loadFailed: '기기를 불러오지 못했습니다.',
      commandLine: '{{client}} · 명령줄',
      unknown: '알 수 없는 기기',
      noAddress: '주소 알 수 없음',
      current: '이 기기',
      lastUsed: '마지막 사용: {{date}}',
      signOut: '로그아웃',
      signedOut: '기기가 로그아웃되었습니다',
      note: '/device로 승인한 명령줄 도구도 여기에 표시되며, 로그아웃하면 해당 로그인이 해지됩니다. API 키는 여기에 표시되지 않습니다.',
    },
    linked: {
      title: '연결된 계정',
      description: '로그인에 사용할 수 있는 싱글 사인온 및 소셜 계정',
      linkedAs: '연결됨 · {{id}}',
      notLinked: '연결 안 됨',
      link: '연결',
      unlink: '연결 해제',
      unlinked: '계정 연결이 해제되었습니다',
      unlinkTitle: '{{name}} 연결을 해제하시겠습니까?',
      unlinkDescription:
        '다시 연결하기 전까지는 {{name}}(으)로 로그인할 수 없습니다.',
      loadFailed: '연결된 계정을 불러오지 못했습니다.',
      lastMethod: '로그인할 수 있는 유일한 방법은 연결을 해제할 수 없습니다.',
    },
  },
};

export default koKR;
