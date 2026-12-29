import type { AuditLocaleResource } from './en-US.js';

const koKR: AuditLocaleResource = {
  audit: {
    operations: {
      signIn: '로그인',
      signInWithEmail: '이메일로 로그인',
      signInWithUsername: '사용자 이름으로 로그인',
      signUp: '계정 등록',
      signOut: '로그아웃',
      changePassword: '비밀번호 변경',
      resetPassword: '비밀번호 재설정',
      updateProfile: '프로필 수정',
      createApiKey: 'API 키 만들기',
      revokeApiKey: 'API 키 폐기',
      signInWithProvider: '외부 계정으로 로그인',
      requestPasswordReset: '비밀번호 재설정 요청',
      changeEmail: '이메일 주소 변경',
      deleteAccount: '계정 삭제',
      revokeSessions: '세션 종료',
      linkAccount: '계정 연결',
      unlinkAccount: '계정 연결 해제',
      deviceAuthorization: '기기 승인',
      twoFactor: '2단계 인증',
      passkey: '패스키',
      testAuthenticator: '인증 방법 테스트',
    },
  },
  authenticators: {
    types: {
      username: '사용자 이름 로그인',
      deviceAuthorization: '명령줄 로그인',
      bearer: 'Bearer 토큰',
      twoFactor: '2단계 인증',
      social: '소셜 로그인',
      oidc: '통합 로그인(OIDC)',
    },
    fields: {
      verificationUri: '승인 페이지',
      verificationUriHint: '로그인을 승인하는 페이지입니다. 예: /device',
      expiresIn: '코드 유효 시간',
      expiresInHint: '코드를 승인할 수 있는 시간입니다. 예: 10m',
      interval: '확인 간격',
      intervalHint: '명령줄에서 결과를 확인하는 간격입니다. 예: 5s',
      clientIds: '허용된 클라이언트',
      clientIdsHint:
        '로그인을 요청할 수 있는 명령줄 클라이언트입니다. 비워 두면 nocobase-cli입니다.',
      provider: '제공자',
      clientId: '클라이언트 ID',
      clientSecret: '클라이언트 비밀 키',
      tenantId: '테넌트 ID',
      tenantIdHint: 'Microsoft 전용: 로그인할 수 있는 Entra ID 테넌트입니다.',
      signUp: '알 수 없는 계정',
      signUpHint:
        '아직 연결되지 않은 계정으로 로그인할 때 사용자를 만들지, 기존 사용자만 허용할지 정합니다.',
      label: '로그인 페이지에 표시할 이름',
      labelHint:
        '로그인 버튼의 문구입니다. 비워 두면 인증 방법의 이름을 사용합니다.',
      socialLabelHint:
        '로그인 버튼의 문구입니다. 비워 두면 GitHub 같은 공급자 이름을 사용합니다.',
      discoveryUrl: '검색 URL',
      discoveryUrlHint:
        '제공자의 OpenID Connect 구성 주소입니다. 나머지 주소는 자동으로 가져옵니다.',
      authorizationUrl: '인증 URL',
      authorizationUrlHint:
        '검색 URL이 없는 제공자에만 토큰 URL과 함께 설정합니다.',
      tokenUrl: '토큰 URL',
      userInfoUrl: '사용자 정보 URL',
      scopes: '범위',
      scopesHint:
        '애플리케이션이 제공자에게 요청하는 범위입니다. 비워 두면 openid, profile, email입니다.',
      pkce: 'PKCE',
      pkceHint:
        '다른 사람이 로그인 코드를 사용하지 못하게 합니다. 제공자가 지원하지 않을 때만 끄세요.',
      issuer: '인증 앱에 표시되는 이름',
      issuerHint:
        'Google Authenticator, 1Password 등의 앱에서 코드 옆에 표시됩니다. 비워 두면 NocoBase입니다.',
      trustDeviceDays: '기기 신뢰 기간(일)',
      trustDeviceDaysHint:
        '0~365. 이 기간 동안 신뢰할 수 있는 기기에서는 코드를 요구하지 않습니다. 0이면 로그인할 때마다 요구합니다.',
    },
    signUp: {
      create: '사용자 생성',
      existing: '기존 사용자만 로그인 가능',
    },
    hints: {
      callbackUrl: '콜백 URL',
      savedNotInUse: '저장했지만 사용되지 않습니다: {{message}}',
      shadowed:
        '환경 변수가 현재 값을 고정하고 있습니다: {{paths}}. 여기서 변경하려면 환경 변수를 제거하세요.',
    },
    usedBy: {
      notificationChannel: '알림 채널: {{name}}',
      userSync: '사용자 동기화: {{name}}',
    },
    test: {
      connected: '연결되었습니다.',
      failed: '연결하지 못했습니다.',
      unreachable: '제공자에 연결할 수 없습니다. 주소와 네트워크를 확인하세요.',
      discoveryInvalid:
        '이 주소에서 유효한 OpenID Connect 구성을 반환하지 않았습니다. 검색 URL을 확인하세요.',
      credentialsRejected:
        '제공자가 클라이언트 ID 또는 클라이언트 비밀 키를 거부했습니다.',
      tokenEndpointFailed:
        '제공자의 토큰 주소가 올바르게 응답하지 않았습니다. 토큰 URL을 확인하세요.',
    },
    problems: {
      duration: '{{label}}은(는) 30s, 10m, 1h와 같은 시간 길이여야 합니다.',
      trustDeviceDays: '{{label}}은(는) 0~365 사이의 정수여야 합니다.',
    },
    errors: {
      readOnly: '이 애플리케이션은 실행 중에 구성을 변경할 수 없습니다.',
      notFound: '{{name}}(이)라는 인증 방법이 없습니다.',
      nameTaken: '{{name}} 이름은 이미 사용 중입니다. 다른 이름을 선택하세요.',
      typeUnknown:
        '이 애플리케이션에 인증 유형 {{type}}을(를) 제공하는 플러그인이 없습니다.',
      singletonExists:
        '이 유형의 인증 방법은 하나만 허용되며 {{name}}이(가) 이미 있습니다.',
      notRestorable:
        '{{name}}은(는) 여기에서 추가되어 복원할 배포 정의가 없습니다.',
      notDeletable:
        '{{name}}은(는) 배포에서 정의되어 삭제할 수 없습니다. 대신 끄세요.',
      inUse:
        '{{name}}을(를) 사용 중입니다: {{labels}}. 먼저 그곳에서 다른 인증 방법을 선택하세요.',
      identityChange:
        '이 변경으로 연결된 계정 {{total}}개가 로그인하지 못할 수 있습니다. 계속하려면 확인하세요.',
      identityChangeUsedBy:
        '이 변경으로 이 인증 방법을 사용하는 동기화 소스({{names}})가 동기화되지 않을 수 있습니다. 계속하려면 확인하세요.',
      identityChangeLinkedAndUsedBy:
        '이 변경으로 연결된 계정 {{total}}개가 로그인하지 못하고, 이 인증 방법을 사용하는 동기화 소스({{names}})가 동기화되지 않을 수 있습니다. 계속하려면 확인하세요.',
      lastSignInMethod:
        '마지막으로 남은 로그인 방법입니다. 먼저 다른 로그인 방법을 켜세요.',
      secretRequired:
        '주소가 다른 서버를 가리키므로 비밀 키를 다시 입력해야 합니다. 배포에서 비밀 키를 설정한 경우 주소도 배포 설정에서 변경하세요.',
      testLimited: '연결 테스트가 너무 많습니다. 1분 후에 다시 시도하세요.',
      testUnsupported:
        '{{type}} 유형의 인증 방법은 연결 테스트를 지원하지 않습니다.',
      invalid: '이 설정으로는 {{name}}을(를) 사용할 수 없습니다: {{message}}',
    },
  },
};

export default koKR;
