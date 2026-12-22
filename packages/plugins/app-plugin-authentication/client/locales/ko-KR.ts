import auditLabels from '../../locales/ko-KR.js';
import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const koKR: LocaleResource<typeof enUS> = {
  ...auditLabels,
  errors: {
    generic: '문제가 발생했습니다. 다시 시도해 주세요.',
    network:
      '서버에 연결하지 못했습니다. 네트워크 연결을 확인한 후 다시 시도해 주세요.',
    rateLimited: '시도 횟수가 너무 많습니다. 잠시 후 다시 시도해 주세요.',
    INVALID_EMAIL_OR_PASSWORD: '이메일 또는 비밀번호가 올바르지 않습니다.',
    INVALID_USERNAME_OR_PASSWORD:
      '사용자 이름 또는 비밀번호가 올바르지 않습니다.',
    INVALID_PASSWORD: '비밀번호가 올바르지 않습니다.',
    INVALID_EMAIL: '올바른 이메일 주소를 입력해 주세요.',
    INVALID_USERNAME:
      '사용자 이름에는 영문자, 숫자, 밑줄, 마침표만 사용할 수 있습니다.',
    USERNAME_TOO_SHORT: '사용자 이름이 너무 짧습니다.',
    USERNAME_TOO_LONG: '사용자 이름이 너무 깁니다.',
    USERNAME_IS_ALREADY_TAKEN: '이미 사용 중인 사용자 이름입니다.',
    USER_ALREADY_EXISTS: '이 이메일을 사용하는 계정이 이미 있습니다.',
    USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL:
      '이 이메일을 사용하는 계정이 이미 있습니다. 다른 이메일을 사용해 주세요.',
    PASSWORD_TOO_SHORT: '비밀번호가 너무 짧습니다.',
    RESET_PASSWORD_DISABLED:
      '직접 비밀번호를 재설정하는 기능이 꺼져 있습니다. 관리자에게 비밀번호 재설정을 요청해 주세요.',
    PASSWORD_TOO_LONG: '비밀번호가 너무 깁니다.',
    EMAIL_NOT_VERIFIED: '로그인하기 전에 이메일 주소를 인증해 주세요.',
    INVALID_TOKEN: '링크가 올바르지 않거나 만료되었습니다.',
    TOKEN_EXPIRED: '링크가 만료되었습니다.',
    ACCOUNT_DISABLED: '비활성화된 계정입니다. 관리자에게 문의해 주세요.',
    SERVICE_ACCOUNT_NO_LOGIN:
      '서비스 계정으로는 로그인할 수 없으며 API 키로만 사용할 수 있습니다.',
    invalidOriginWithAddress:
      '허용되지 않은 주소에서 접속했습니다. config.yml의 app.publicOrigin 값을 다음 주소로 설정하고 애플리케이션을 다시 시작한 후 다시 시도해 주세요: {{origin}}',
    INVALID_ORIGIN:
      '허용되지 않은 주소에서 접속했습니다. config.yml의 app.publicOrigin을 확인하고 애플리케이션을 다시 시작한 후 다시 시도해 주세요.',
    FAILED_TO_UNLINK_LAST_ACCOUNT:
      '유일한 로그인 방식이므로 연결을 해제할 수 없습니다.',
    INVALID_CSRF_ORIGIN:
      '다른 사이트에서 보낸 요청이라 거부되었습니다. 페이지를 새로 고친 후 다시 시도해 주세요.',
    SESSION_NOT_FRESH:
      '보안을 위해 로그아웃했다가 다시 로그인한 후 한 번 더 시도해 주세요.',
    ACCOUNT_NOT_FOUND:
      '계정을 찾지 못했습니다. 페이지를 새로 고친 후 다시 시도해 주세요.',
    APP_ACCESS_DENIED: '이 계정으로는 이 애플리케이션에 접근할 수 없습니다.',
    SESSION_EXPIRED:
      '세션이 만료되었습니다. 다시 로그인한 후 한 번 더 시도해 주세요.',
    SOCIAL_ACCOUNT_ALREADY_LINKED:
      '이미 다른 사용자에게 연결된 외부 계정입니다.',
    LINKED_ACCOUNT_ALREADY_EXISTS: '이미 연결된 계정입니다.',
    CREDENTIAL_ACCOUNT_NOT_FOUND: '계정에 비밀번호가 설정되어 있지 않습니다.',
  },
  settings: {
    title: '인증',
    navigationDescription:
      '로그인, 가입, 비밀번호 찾기, 로그인 유지 방식을 설정합니다.',
    description: '로그인, 가입, 비밀번호 찾기, 로그인 유지 방식을 설정합니다.',
    loadFailed: '인증 설정을 불러오지 못했습니다.',
    retry: '다시 시도',
    yes: '예',
    no: '아니요',
    source: {
      env: '환경 변수',
      file: 'config.yml',
      code: '코드',
      default: '기본값',
      store: '이 화면에서 저장',
    },
    columns: {
      actions: '관리',
      source: '설정 위치',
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
      password: '비밀번호와 재설정',
      session: '세션과 보안',
    },
    issues: {
      title_one: '확인이 필요한 항목 {{count}}개',
      title_other: '확인이 필요한 항목 {{count}}개',
      passwordResetUnavailable:
        '비밀번호 찾기가 꺼져 있습니다. 비밀번호를 잊은 사용자는 관리자에게 재설정을 요청해야 합니다.',
      publicOriginMissing:
        'app.publicOrigin이 설정되지 않아 이메일에 넣을 링크와 외부 서비스 로그인용 콜백 URL을 만들 수 없습니다.',
      registrationFeedback:
        '이미 계정이 있는 이메일로 가입하면 아무런 안내도 표시되지 않습니다. 가입 후 자동 로그인, 이메일 인증, 기존 사용자 알림 중 하나를 켜세요.',
      view: '보기',
    },
    status: {
      enabled: '켜짐',
      incomplete: '설정 미완료',
      notConfigured: '설정 안 됨',
    },
    methods: {
      details: '자세히',
      howToEnable: '켜는 방법',
      addProvider: '제공업체 추가',
      missingSettings: '{{provider}}에 필요한 설정이 없습니다: {{settings}}',
      migration: '데이터베이스 마이그레이션',
      noteRedeploy:
        '로그인 방식을 켜려면 코드나 설정을 변경하고 다시 배포해야 합니다. 새 테이블이 필요한 방식(2단계 인증, 패스키)은 데이터베이스 마이그레이션도 필요합니다.',
      noteUsers:
        '사용자 비활성화, 비밀번호 재설정, 세션 종료는 “사용자” 목록에서 해당 행의 관리 메뉴로 할 수 있습니다.',
      password: {
        title: '비밀번호',
        descriptionEmail: '이메일과 비밀번호',
        description: '이메일 또는 사용자 이름과 비밀번호',
      },
      device: {
        title: '명령줄에서 로그인',
        description: '명령줄 도구의 로그인을 브라우저에서 승인(/device)',
      },
      apiKey: {
        title: 'API 키',
        description: '로그인 페이지 없이 프로그램에서 API 호출',
      },
      sso: {
        title: '통합 로그인(OIDC)',
        description: 'Feishu, DingTalk, WeCom, Okta, Microsoft Entra ID 등',
      },
      social: {
        title: '소셜 계정',
        description: 'Google, GitHub, Microsoft 등',
      },
      twoFactor: {
        title: '2단계 인증',
        description: '비밀번호를 입력한 후 일회용 코드 입력',
      },
      passkey: {
        title: '패스키',
        description: '지문, 얼굴, 보안 키로 로그인',
      },
    },
    signInPage: {
      title: '로그인 페이지 내용',
      password: '이메일 또는 사용자 이름과 비밀번호',
      signUp: '계정이 없나요? 가입',
      forgotPassword: '비밀번호 찾기',
      providers: '외부 계정으로 로그인: {{names}}',
      noProviders: '외부 서비스 로그인 버튼',
      noButton: '설정되었지만 로그인 페이지에 버튼이 없음',
      notRendered: '켜져 있지만 로그인 페이지에 표시되지 않음',
      hidden: '표시 안 함',
    },
    registration: {
      title: '직접 가입',
      selfSignUp: '사용자가 직접 가입',
      allowed: '허용',
      notAllowed: '허용 안 함',
      autoSignIn: '가입 후 자동 로그인',
      requireEmailVerification: '이메일 인증',
      required: '필수',
      notRequired: '필요 없음',
      invite: '초대',
      inviteAction: '“사용자”에서 초대',
      inviteLabel: '초대 링크',
      inviteValue: '“사용자”에서 발송',
      inviteEmail: '초대 이메일',
    },
    password: {
      title: '비밀번호 규칙',
      username: '사용자 이름',
      usernameValue:
        '영문자, 숫자, 밑줄, 마침표 {{min}}~{{max}}자(대소문자 구분 안 함)',
      minLength: '최소 길이',
      maxLength: '최대 길이',
      characters: '자',
    },
    reset: {
      title: '비밀번호 찾기(이메일로 재설정)',
      off: '꺼짐',
      enabled: '이메일로 재설정',
      senderMailer: '“{{name}}” 발송 서비스 사용',
      senderInline: 'auth.email({{provider}}) 사용',
      sender_legacyChannel: '이전 방식의 알림 채널 사용',
      sender_custom: '애플리케이션 자체 발송 처리',
      sender_none: '메일 발송 서비스가 설정되어 있지 않습니다',
      publicOrigin: '애플리케이션의 공개 주소',
      publicOriginMissing: '설정되지 않아 재설정 링크를 만들 수 없음',
      customLabel: '비밀번호 재설정 이메일',
      mailer: '발송 서비스',
      mailerDefault: '기본 발송 서비스({{name}})',
      mailerDefaultNone: '기본 발송 서비스',
      addMailChannel: '“알림”에서 이메일 채널 추가',
    },
    session: {
      title: '세션',
      expiresIn: '로그인 유지 기간',
      updateAge: '갱신 간격',
      updateAgeValue: '{{duration}}에 최대 한 번',
      storage: '저장 위치',
      storage_database: '데이터베이스',
      storage_cache: '캐시만',
      cookieCache: '쿠키 캐시',
      cookie: '쿠키',
      httpsOnly: 'HTTPS만 사용',
      httpAndHttps: 'HTTP 및 HTTPS',
    },
    security: {
      title: '키와 쿠키',
      signingKeys: '서명 키',
      keys_authSecret: 'auth.secret 하나만 사용(버전 없음)',
      keys_authSecrets_one:
        'auth.secrets에서 설정 · 현재 v{{version}}, 이전 버전 {{count}}개 보관',
      keys_authSecrets_other:
        'auth.secrets에서 설정 · 현재 v{{version}}, 이전 버전 {{count}}개 보관',
      keys_secretsKeys_one:
        'secrets.keys에서 생성 · 현재 v{{version}}, 이전 버전 {{count}}개 보관',
      keys_secretsKeys_other:
        'secrets.keys에서 생성 · 현재 v{{version}}, 이전 버전 {{count}}개 보관',
      oauthTokens: '외부 서비스 토큰',
      encrypted: '암호화하여 저장',
      notEncrypted: '암호화하지 않고 저장',
      rateLimit: '로그인 시도 제한',
      rateLimitEnabled: '요청 수 제한',
      rateLimitWindow: '집계 시간',
      rateLimitMax: '시간 내 최대 요청 수',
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
      unsaved: '저장하지 않은 변경 사항이 있습니다',
      discard: '변경 사항 버리기',
      save: '저장',
      saved: '설정을 저장했습니다',
      savedNow: '이제부터의 로그인과 요청에 적용됩니다.',
      shadowed:
        '아직 적용되지 않았습니다. 환경 변수의 값이 우선합니다: {{name}}',
      overridden: '아직 적용되지 않았습니다. 배포 설정의 값이 우선합니다.',
      discardTitle: '저장하지 않은 변경 사항을 버리시겠습니까?',
      discardDescription:
        '변경 사항이 아직 저장되지 않았습니다. 계속하면 사라집니다.',
      keepEditing: '계속 편집',
      readOnlyFrom: '여기서 변경할 수 없음 · 설정 위치:',
      unit: '단위',
      units: {
        seconds: '초',
        minutes: '분',
        hours: '시간',
        days: '일',
      },
      viewOnly:
        '이 설정은 볼 수만 있습니다. 변경하려면 “인증”의 “설정” 권한이 필요합니다.',
      storeDisabled:
        '이 애플리케이션은 설정 저장소를 사용하지 않아 여기서 저장할 수 없습니다. config.yml을 수정한 후 다시 시작하세요.',
      noStore:
        '애플리케이션이 실행 중일 때는 이 설정을 변경할 수 없습니다. config.yml을 수정한 후 다시 시작하세요.',
      errors: {
        range: '{{min}}~{{max}} 범위의 정수를 입력해 주세요.',
        durationRange: '{{min}}~{{max}} 범위로 입력해 주세요.',
        minAboveMax: '최소 길이는 최대 길이 이하여야 합니다.',
        updateAgeAboveExpiry: '로그인 유지 기간보다 길게 설정할 수 없습니다.',
        noVerificationSender:
          '인증 이메일을 보낼 발송 서비스가 없습니다. 먼저 이메일 채널을 추가하세요.',
        noResetSender:
          '재설정 이메일을 보낼 발송 서비스가 없습니다. 먼저 이메일 채널을 추가하세요.',
        invalid: '사용할 수 없는 값입니다.',
        conflict:
          '다른 사람이 먼저 이 설정을 변경했습니다. 최신 값을 불러왔으며 입력한 내용은 그대로 남아 있습니다. 확인한 후 다시 저장해 주세요.',
        readOnly: '이 설정은 여기서 저장할 수 없습니다.',
        locked:
          '변경한 설정 중 배포 설정으로 고정된 항목이 있어 여기서 변경할 수 없습니다.',
        forbidden: '이 설정을 변경할 권한이 없습니다.',
        failed: '설정을 저장하지 못했습니다. 다시 시도해 주세요.',
      },
    },
  },
  guide: {
    handOver: '에이전트에게 맡기기',
    promptHint:
      '이 애플리케이션의 설정으로 작성했습니다. 필요하면 수정한 후 복사하세요.',
    publicOriginMissing:
      'app.publicOrigin이 설정되지 않아 프롬프트에 현재 접속한 주소({{origin}})를 사용했습니다. 공개 주소가 맞는지 확인하세요.',
    notes: '참고 사항',
    after: '배포 후',
    twoFactor: {
      title: '2단계 인증 켜기',
      description:
        '켜면 사용자가 “계정 및 보안”에서 인증 앱을 설정하고, 비밀번호를 입력한 후 6자리 코드를 입력합니다. 코드 변경, 데이터베이스 마이그레이션, 재배포가 필요합니다. 아래 프롬프트를 애플리케이션 저장소에서 사용하는 개발 에이전트(Claude Code, Codex 등)에 전달하세요. 이 페이지에서는 아무것도 저장되지 않습니다.',
      note1:
        '사용은 선택 사항입니다. 원하는 사용자가 “계정 및 보안”에서 직접 설정합니다.',
      after:
        '“로그인 방식”의 해당 행이 “켜짐”으로 표시되고, “계정 및 보안”에 “2단계 인증” 항목이 나타납니다.',
    },
    passkey: {
      title: '패스키 켜기',
      description:
        '켜면 사용자가 “계정 및 보안”에서 패스키(지문, 얼굴, 보안 키)를 추가할 수 있고, 로그인 페이지에 “패스키로 로그인”이 표시됩니다. 코드 변경, 데이터베이스 마이그레이션, 재배포가 필요합니다. 아래 프롬프트를 애플리케이션 저장소에서 사용하는 개발 에이전트(Claude Code, Codex 등)에 전달하세요. 이 페이지에서는 아무것도 저장되지 않습니다.',
      note1:
        '패스키는 HTTPS에서만 사용할 수 있습니다(localhost 제외). 그 외에는 브라우저가 거부합니다.',
      note2:
        '배포한 후 도메인을 변경하면 이미 추가한 패스키를 모두 사용할 수 없게 됩니다.',
      after:
        '“로그인 방식”의 해당 행이 “켜짐”으로 표시되고, 로그인 페이지에 “패스키로 로그인”이, “계정 및 보안”에 “패스키” 항목이 나타납니다.',
    },
  },
  prompt: {
    title: '프롬프트',
    copy: '프롬프트 복사',
    label: '개발 에이전트용 프롬프트',
    followSignIn:
      'nocobase-app-plugin-authentication 스킬의 “Adding sign-in methods” 참조 문서를 따르세요:',
    followPlugin:
      'nocobase-app-plugin-authentication 스킬의 “Enabling an official Better Auth plugin” 참조 문서를 따르세요:',
    discoveryUnknown:
      '({{name}}에서 공개하는 OIDC 디스커버리 URL. /.well-known/openid-configuration으로 끝남)',
    sso: {
      intro:
        '이 NocoBase 애플리케이션에서 {{name}} 통합 로그인을 켜세요(Better Auth genericOAuth, OIDC).',
      add: 'server/config/auth.ts의 plugins에 better-auth/plugins의 genericOAuth를 추가하세요. 기존 플러그인은 그대로 두고, providerId는 {{id}}, discoveryUrl은 {{discovery}} 값으로 설정하세요. clientId와 clientSecret은 환경 변수 {{prefix}}_CLIENT_ID, {{prefix}}_CLIENT_SECRET에서 읽고 코드에는 절대 쓰지 마세요. 브라우저에는 클라이언트 플러그인이 필요 없습니다. 로그인과 계정 연결에는 signIn.social과 linkSocial을 사용합니다.',
    },
    application:
      '애플리케이션 이름은 {{appName}}, 접속 주소는 {{origin}}입니다.',
    oauth: {
      intro:
        '이 NocoBase 애플리케이션에서 {{name}} 로그인을 켜세요. {{name}} 서비스는 Better Auth에 내장된 소셜 제공업체가 아닙니다. socialProviders는 내장된 id만 받으므로 범용 OAuth 플러그인(genericOAuth, OAuth 2.0 또는 OIDC)으로 연결하세요.',
      add: 'server/config/auth.ts의 plugins에 better-auth/plugins의 genericOAuth를 추가하세요. 기존 플러그인은 그대로 두고 providerId는 {{id}} 값으로 설정하세요. {{name}}에서 OIDC 디스커버리를 공개하면 discoveryUrl을 설정하고 accountSubject는 설정하지 마세요. Better Auth가 sub 클레임에서 계정 id를 가져옵니다. 공개하지 않으면 {{name}} 문서에 따라 authorizationUrl, tokenUrl, userInfoUrl을 설정하세요. 이 경우 Better Auth는 사용자 정보의 id 필드에서 계정 id를 읽습니다. {{name}}에서 고정된 계정 id를 user_id처럼 다른 이름으로 제공할 때만 해당 필드를 읽는 accountSubject를 추가하세요(예: ({ profile }) => String(profile.user_id)). mapProfileToUser는 이메일, 이름, 이미지 같은 프로필 정보에만 사용하세요. clientId와 clientSecret은 환경 변수 {{prefix}}_CLIENT_ID, {{prefix}}_CLIENT_SECRET에서 읽고 코드에는 절대 쓰지 마세요. 브라우저에는 클라이언트 플러그인이 필요 없습니다. 로그인과 계정 연결에는 signIn.social과 linkSocial을 사용합니다.',
    },
    social: {
      intro:
        '이 NocoBase 애플리케이션에서 {{name}} 로그인을 켜세요(Better Auth socialProviders.{{id}}).',
      add: 'server/config/auth.ts의 socialProviders에 다음 항목을 추가하세요: {{id}}. clientId와 clientSecret은 환경 변수 {{prefix}}_CLIENT_ID, {{prefix}}_CLIENT_SECRET에서 읽고 코드에는 절대 쓰지 마세요.',
    },
    firstSignIn: {
      create:
        '첫 로그인: 직접 가입할 때와 같은 역할로 계정을 자동으로 만듭니다(disableSignUp: false).',
      existing:
        '첫 로그인: 기존 계정만 허용합니다(disableSignUp: true). 먼저 “사용자”에서 초대하고, 사용자가 “계정 및 보안”에서 {{name}} 계정을 연결한 후 로그인합니다.',
    },
    matching:
      '계정은 제공업체의 식별 정보(issuer + subject)로 확인하고, 이메일을 기준으로 기존 사용자와 합치지 마세요. account.accountLinking.disableImplicitLinking: true로 설정하세요.',
    callback:
      '콜백 URL은 {{callback}}입니다. app.publicOrigin이 다음 주소인지 확인하세요: {{origin}}',
    checkProvider:
      '로그인 페이지에 {{name}} 로그인 버튼이 표시되는지(authentication({ signInButtons })에도 제공업체 이름을 지정), “계정 및 보안”에서 {{name}} 계정을 연결하고 해제할 수 있는지 확인하세요.',
    testsProvider:
      '로그인 흐름 테스트를 추가하고 lint, typecheck, test and build를 실행하세요. 데이터베이스 마이그레이션은 필요 없습니다.',
    configIntro: '설정 예시:',
    config: {
      noImplicitLinking:
        '이메일을 기준으로 로그인을 기존 사용자에게 연결하지 않음',
      chooseOne: '둘 중 하나를 사용하세요.',
      discovery:
        'A. 제공업체에서 OIDC 디스커버리를 공개하는 경우: Better Auth가 sub 클레임에서 계정 id를 가져옵니다. accountSubject는 설정하지 마세요.',
      plainOauth:
        'B. 일반 OAuth 2.0인 경우: Better Auth가 사용자 정보의 id 필드에서 계정 id를 읽습니다.',
      accountSubject:
        '고정된 계정 id를 user_id처럼 다른 이름으로 제공할 때만 설정:',
      profileOnly:
        '프로필 정보에만 사용합니다. 계정 id는 여기서 가져오지 않습니다.',
      noClientPlugin:
        '브라우저에는 클라이언트 플러그인이 필요 없습니다. 로그인과 계정 연결에는 signIn.social과 linkSocial을 사용합니다.',
    },
    doneProvider:
      '작업이 끝나면 변경한 파일과 배포할 때 설정해야 할 환경 변수를 알려 주세요.',
    twoFactor: {
      intro:
        '이 NocoBase 애플리케이션에서 2단계 인증을 켜세요(Better Auth 공식 플러그인 twoFactor).',
      add: 'server/config/auth.ts의 plugins에 better-auth/plugins의 twoFactor({ issuer: {{appName}} })를 추가하고, client/config/auth.ts에 better-auth/client/plugins의 twoFactorClient()를 추가하세요. 기존 플러그인은 그대로 둡니다.',
      migration:
        '설치된 better-auth 버전의 twoFactor 스키마(1.7.21용은 스킬에 있음)에 맞는 마이그레이션을 database/main/migrations/에 추가하세요. twoFactor 테이블을 만들고 user에 twoFactorEnabled를 추가하며 down도 작성하세요. better-auth 자체의 migrate나 스키마 생성은 실행하지 마세요.',
      account:
        '“계정 및 보안”에 “2단계 인증” 항목을 추가하세요(페이지를 확장하거나 authentication({ accountSecurityComponentLoader })로 교체). 사용자가 비밀번호를 입력해 켜고, 인증 앱으로 코드를 스캔해 확인하고, 백업 코드를 보관하고, 다시 끌 수 있게 하세요. 사용은 모두에게 선택 사항으로 둡니다.',
      signIn:
        '로그인 페이지에서는 로그인 응답이 twoFactorRedirect이면 코드를 입력받고 twoFactor.verifyTotp로 완료하세요. 백업 코드는 twoFactor.verifyBackupCode를 사용합니다.',
      tests:
        '“계정 및 보안”에 “2단계 인증” 항목이 표시되는지 확인하세요. 마이그레이션 테스트와 로그인 흐름 테스트를 추가하고 lint, typecheck, test and build를 실행하세요.',
    },
    passkey: {
      intro:
        '이 NocoBase 애플리케이션에서 패스키를 켜세요(Better Auth 공식 플러그인 passkey, @better-auth/passkey 패키지).',
      add: "better-auth와 같은 버전의 @better-auth/passkey를 설치하세요. server/config/auth.ts의 plugins에 @better-auth/passkey의 passkey를 추가하고 rpName은 {{appName}} 값으로 설정하세요. rpID(호스트 이름)와 origin은 코드에 직접 쓰지 말고 app.publicOrigin에서 읽으세요. 공개 주소는 {{origin}}이므로 app.publicOrigin도 이 값으로 설정하세요. snake_case 열 이름으로는 credentialID를 복원할 수 없으므로 schema: { passkey: { fields: { credentialID: 'credentialId' } } }를 전달하세요. client/config/auth.ts에는 @better-auth/passkey/client의 passkeyClient를 추가하세요. 기존 플러그인은 그대로 둡니다.",
      migration:
        '설치된 버전의 passkey 스키마(1.7.21용은 스킬에 있음)에 맞는 마이그레이션을 database/main/migrations/에 추가하세요. credentialID는 credentialId로 저장합니다. passkey 테이블을 만들고 down도 작성하세요. better-auth 자체의 migrate나 스키마 생성은 실행하지 마세요.',
      account:
        '“계정 및 보안”에 “패스키” 항목을 추가해(페이지를 확장하거나 authentication({ accountSecurityComponentLoader })로 교체) 사용자가 패스키를 추가하고 이름을 바꾸고 삭제할 수 있게 하세요.',
      signIn: '로그인 페이지에 “패스키로 로그인”을 추가하세요(signIn.passkey).',
      tests:
        '“계정 및 보안”에 “패스키” 항목이, 로그인 페이지에 패스키 버튼이 표시되는지 확인하세요. 마이그레이션 테스트를 추가하고 lint, typecheck, test and build를 실행하세요.',
    },
    doneMethod:
      '작업이 끝나면 변경한 파일과 배포할 때 주의할 점을 알려 주세요.',
  },
  sso: {
    breadcrumb: '통합 로그인 또는 소셜 로그인 켜기',
    title: '통합 로그인(OIDC) 켜기',
    socialTitle: '소셜 로그인 켜기',
    description:
      '인증 제공업체에서 애플리케이션을 만든 후, 아래 프롬프트를 애플리케이션 저장소에서 사용하는 개발 에이전트(Claude Code, Codex 등)에 전달하세요. 클라이언트 시크릿은 배포 환경의 환경 변수에 두며 여기에 입력하지 않습니다. 이 페이지에서는 아무것도 저장되지 않습니다.',
    provider: '인증 제공업체',
    presets: { feishu: 'Feishu', dingtalk: 'DingTalk', wecom: 'WeCom' },
    other: '기타',
    id: '식별자',
    idLocked:
      'Better Auth에서 정한 {{name}} id로, socialProviders에 필요합니다. 다른 제공업체를 사용하려면 “기타”를 선택하세요.',
    idHint:
      '콜백 URL에 포함됩니다. 배포한 후 변경하면 연결된 계정을 사용할 수 없으므로 변경하지 마세요.',
    createApp: '1. {{name}}에서 애플리케이션 만들기',
    copy: '복사',
    copied: '복사했습니다',
    callbackHint:
      '이 콜백 URL을 {{name}} 개발자 콘솔의 리디렉션 URL에 입력하고, 클라이언트 ID와 클라이언트 시크릿을 기록해 두세요.',
    publicOriginMissing:
      'app.publicOrigin이 설정되지 않아 콜백 URL에 현재 접속한 주소를 사용했습니다. 공개 주소가 맞는지 확인하세요.',
    firstSignIn: '2. 첫 로그인',
    create: '계정 자동으로 만들기',
    createHint:
      '{{name}} 계정으로 처음 로그인하면 직접 가입할 때와 같은 역할로 새 사용자를 만듭니다.',
    existing: '기존 계정만',
    existingHint:
      '먼저 “사용자”에서 초대하세요. 초대받은 사용자는 “계정 및 보안”에서 {{name}} 계정을 연결한 후 로그인할 수 있습니다.',
    handOver: '3. 에이전트에게 맡기기',
    promptHint:
      '위에서 선택한 내용이 반영됩니다. 필요하면 수정한 후 복사하세요.',
    deploy: '4. 배포',
    deployDescription:
      '배포 환경에 {{prefix}}_CLIENT_ID, {{prefix}}_CLIENT_SECRET을 설정하고 다시 배포하세요. “로그인 방식”의 해당 행이 “켜짐”으로 표시되고, 로그인 페이지에 {{name}} 로그인 버튼이 표시됩니다.',
    back: '뒤로',
  },
  account: {
    title: '계정 및 보안',
    navigationDescription: '로그인 정보, 비밀번호, 기기를 관리합니다.',
    description:
      '로그인 정보, 비밀번호, 로그인된 기기를 관리합니다. 여기서 변경한 내용은 본인에게만 적용됩니다.',
    cancel: '취소',
    save: '저장',
    failed: '문제가 발생했습니다. 다시 시도해 주세요.',
    loadFailed: '로그인에 사용하는 계정을 불러오지 못했습니다.',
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
      contactAdmin:
        '사용자 이름이나 이메일을 변경하려면 관리자에게 요청하세요.',
    },
    password: {
      title: '비밀번호',
      changedAt: '마지막 변경: {{date}}',
      change: '비밀번호 변경',
      none: '연결된 계정으로 로그인하므로 비밀번호가 없습니다.',
      mismatch: '새 비밀번호가 서로 일치하지 않습니다.',
      changed: '비밀번호를 변경했습니다',
      current: '현재 비밀번호',
      new: '새 비밀번호',
      confirm: '새 비밀번호 확인',
      revokeOthers: '다른 기기에서 로그아웃',
      revokeOthersCount_one: '다른 기기에서 로그아웃({{count}}대)',
      revokeOthersCount_other: '다른 기기에서 로그아웃({{count}}대)',
    },
    devices: {
      title: '로그인된 기기',
      count_one: '기기 {{count}}대',
      count_other: '기기 {{count}}대',
      signOutOthers: '다른 모든 기기에서 로그아웃',
      signedOutOthers: '다른 모든 기기에서 로그아웃했습니다',
      signOutOthersTitle: '다른 모든 기기에서 로그아웃하시겠습니까?',
      signOutOthersDescription_one:
        '다른 기기 {{count}}대에서는 다시 로그인해야 합니다. 이 기기는 로그인 상태가 유지됩니다.',
      signOutOthersDescription_other:
        '다른 기기 {{count}}대에서는 다시 로그인해야 합니다. 이 기기는 로그인 상태가 유지됩니다.',
      loadFailed: '기기를 불러오지 못했습니다.',
      commandLine: '{{client}} · 명령줄',
      unknown: '알 수 없는 기기',
      noAddress: 'IP 주소 알 수 없음',
      current: '이 기기',
      lastUsed: '마지막 사용: {{date}}',
      signOut: '로그아웃',
      signedOut: '기기에서 로그아웃했습니다',
      note: '/device에서 승인한 명령줄 도구도 여기에 표시됩니다. 도구를 로그아웃하면 해당 로그인이 취소됩니다. API 키는 표시되지 않습니다.',
    },
    linked: {
      title: '연결된 계정',
      description: '로그인에 사용할 수 있는 통합 로그인 및 소셜 계정',
      linkedAs: '연결됨 · {{id}}',
      notLinked: '연결 안 됨',
      link: '연결',
      unlink: '연결 해제',
      unlinked: '계정 연결을 해제했습니다',
      unlinkTitle: '{{name}} 연결을 해제하시겠습니까?',
      unlinkDescription:
        '다시 연결하기 전까지 {{name}} 계정으로 로그인할 수 없습니다.',
      loadFailed: '연결된 계정을 불러오지 못했습니다.',
      lastMethod: '유일한 로그인 방식이므로 연결을 해제할 수 없습니다.',
    },
  },
};

export default koKR;
