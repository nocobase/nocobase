import type { AuthLdapResource } from './en-US.js';

const koKR: AuthLdapResource = {
  method: {
    title: 'LDAP / Active Directory',
    description: '디렉터리 사용자 이름과 비밀번호를 LDAP 서버가 확인합니다',
  },
  login: {
    label: 'LDAP 로그인',
    usernameLabel: '디렉터리 사용자 이름',
    usernamePlaceholder: {
      activeDirectory: '이름, 이름@도메인 또는 도메인\\이름',
      openldap: '사용자 ID(uid)',
    },
  },
  errors: {
    LDAP_SIGN_IN_DISABLED: '디렉터리 로그인이 활성화되어 있지 않습니다.',
    LDAP_UNAVAILABLE:
      '디렉터리에 연결할 수 없습니다. 나중에 다시 시도하거나 관리자에게 문의하세요.',
    LDAP_USER_NOT_PROVISIONED:
      '디렉터리 계정에 이 애플리케이션에 대한 액세스 권한이 없습니다. 관리자에게 문의하세요.',
    LDAP_ACCOUNT_CONFLICT:
      '같은 이메일의 계정이 이미 있습니다. 관리자에게 연결을 요청하세요.',
    LDAP_SIGN_IN_REFUSED: '이 로그인은 거부되었습니다. 관리자에게 문의하세요.',
  },
  settings: {
    title: 'LDAP / Active Directory',
    description:
      '읽기 전용입니다. 구성의 ldap 섹션 또는 LDAP_* 환경 변수를 변경한 다음 구성을 다시 불러오거나 애플리케이션을 다시 시작하세요.',
    enabled: '켜짐',
    disabled: '꺼짐',
    issues: '구성 수정',
    warnings: '구성 확인',
    endpointMissing:
      'LDAP 로그인은 켜져 있지만 애플리케이션이 이를 제공하지 않습니다. server/config/auth.ts의 auth.plugins에 @nocobase/app-plugin-auth-ldap/server의 ldap(runtime)를 추가하세요.',
    loading: '불러오는 중',
    loadError: 'LDAP 설정을 불러오지 못했습니다.',
    retry: '다시 시도',
    yes: '예',
    no: '아니요',
    none: '없음',
    connection: {
      title: '연결',
      servers: '서버',
      encryption: '암호화',
      ldaps: 'LDAPS',
      startTls: 'StartTLS',
      unencrypted: '없음(비밀번호가 평문으로 전송됨)',
      insecureAllowed:
        'allowInsecureTransport가 켜져 있습니다. 비밀번호가 암호화되지 않은 채 네트워크를 지나갈 수 있습니다. 테스트용 디렉터리에서만 사용하세요.',
      certificate: '서버 인증서',
      verified: '검증됨',
      verifiedWithCa: '구성된 CA로 검증됨',
      notVerified: '검증 안 함',
      serviceAccount: '서비스 계정',
      anonymous: '익명',
      passwordSet: '비밀번호 설정됨',
      passwordMissing: '비밀번호 없음',
      timeouts: '제한 시간',
      timeoutValue:
        '연결 {{connect}}ms, 작업 {{operation}}ms, 전체 로그인 {{deadline}}ms',
      clientCertificate: '클라이언트 인증서',
      clientCertificateSet: '설정됨(요청하는 서버에 제시)',
    },
    users: {
      title: '사용자',
      searchBase: '검색 기준',
      filter: '검색 필터',
      dnTemplate: '바인드 DN 템플릿',
      idAttribute: '연결 기준',
      attributes: '속성',
      autoCreate: '첫 로그인 시 사용자 생성',
      linkExisting: '기존 사용자 연결 기준',
      syncName: '로그인 시 이름 업데이트',
      syncEmail: '로그인 시 이메일 업데이트',
      defaultPermissionSets: '신규 사용자의 권한 집합',
    },
    groups: {
      title: '그룹 및 권한 집합',
      mode: '그룹 출처',
      modes: {
        memberOf: '그룹 속성({{attribute}})',
        search: '그룹 검색',
        none: '읽지 않음',
      },
      nested: '중첩 그룹',
      matchByName: '이름으로 그룹 일치',
      mappings: '그룹 매핑',
      missingSet: '(존재하지 않음)',
    },
    test: {
      title: '연결 테스트',
      description:
        '위 설정으로 연결하고 서비스 계정으로 로그인합니다. 사용자 이름을 입력하면 해당 사용자를 찾고, 그 사용자의 그룹과 그룹이 부여하는 권한 세트를 나열합니다. 비밀번호는 전송되지 않으며 아무도 로그인하지 않습니다.',
      username: '사용자 이름(선택)',
      run: '테스트',
      running: '테스트 중…',
      ok: '디렉터리를 사용할 수 있습니다.',
      failed: '테스트에 실패했습니다.',
      error: '테스트를 실행할 수 없습니다.',
      stages: {
        config: '구성',
        dns: '호스트 이름',
        connect: '연결',
        tls: 'TLS',
        bind: '서비스 계정',
        search: '검색',
        groups: '그룹',
      },
      status: {
        ok: '통과',
        failed: '실패',
        skipped: '건너뜀',
      },
      noPermission:
        '연결 테스트에는 LDAP 디렉터리의 “연결 테스트” 권한이 필요하지만 역할에 해당 권한이 없습니다.',
      groupsTitle: '사용자의 그룹과 그룹이 부여하는 권한 세트',
      noSets: '권한 세트 없음',
    },
    enabledWithErrors: '켜짐, 오류 있음',
  },
  permissions: {
    directory: 'LDAP 디렉터리',
    testConnection: '연결 테스트',
    humanOnly:
      '이 테스트는 디렉터리 서비스 계정으로 바인드하므로 사람만 실행할 수 있습니다.',
  },
  audit: {
    operations: {
      testConnection: 'LDAP 연결 테스트',
    },
  },
  issues: {
    BOOLEAN: 'true 또는 false여야 합니다.',
    TEXT: '텍스트여야 합니다.',
    ONE_OF: '다음 중 하나여야 합니다: {{values}}.',
    PROVIDER_ID:
      '소문자로 시작해야 하며 소문자, 숫자, 하이픈만 사용할 수 있습니다(최대 64자).',
    NUMBER_RANGE: '{{min}}에서 {{max}} 사이의 정수여야 합니다.',
    URL_LIST: 'URL 또는 URL 목록이어야 합니다.',
    URL_INVALID:
      '서버 {{index}}은(는) 호스트와 선택적 포트로 이루어진 ldap:// 또는 ldaps:// URL이 아닙니다. 사용자 이름, 비밀번호, 경로, 쿼리, 프래그먼트를 포함할 수 없습니다.',
    URL_TOO_MANY: '서버가 {{max}}개를 초과합니다.',
    URL_INSECURE:
      '서버 {{index}}은(는) startTls 없는 암호화되지 않은 ldap://이므로 비밀번호가 평문으로 네트워크를 지나갑니다. ldaps:// 또는 startTls를 사용하거나, 테스트용 디렉터리에는 allowInsecureTransport를 설정하세요.',
    STARTTLS_WITH_LDAPS:
      'ldap:// URL에만 적용됩니다. ldaps:// URL은 이미 암호화되어 있습니다.',
    CERTIFICATE_UNCHECKED:
      'false이므로 애플리케이션과 디렉터리 사이의 누구나 비밀번호를 읽을 수 있습니다. 대신 tls.ca를 구성하거나, 테스트용 디렉터리에는 allowInsecureTransport를 설정하세요.',
    INSECURE_ALLOWED:
      '켜져 있습니다. 비밀번호가 암호화되지 않은 채 전송되거나 검증되지 않은 서버에 전달될 수 있습니다. 테스트용 디렉터리에서만 사용하세요.',
    PLACEHOLDER_UNKNOWN:
      '플레이스홀더 {{name}}을(를) 사용하고 있습니다. {{allowed}}만 사용할 수 있습니다.',
    PLACEHOLDER_MISSING:
      '{{placeholders}}을(를) 사용해야 합니다. 그렇지 않으면 모든 로그인이 같은 항목과 일치합니다.',
    FILTER_SHAPE: '괄호로 묶인 LDAP 필터 하나여야 합니다.',
    ATTRIBUTE_NAME: '속성 이름이어야 합니다.',
    IDENTIFIER_UNSUPPORTED:
      'objectGUID 또는 entryUUID여야 합니다. DN과 objectSid 같은 바이너리 속성을 포함해 다른 속성은 지원되는 식별자가 아닙니다.',
    LINK_ATTRIBUTES: 'username과 email의 목록이어야 합니다.',
    PERMISSION_SETS: '권한 집합 키의 목록이어야 합니다.',
    MAPPINGS: '{ group, permissionSets }의 목록이어야 합니다.',
    MAPPING_NOT_DN:
      '항목 {{index}}은(는) 그룹을 이름으로 지정합니다. 그룹의 전체 DN을 입력하거나 groups.matchByName을 켜세요.',
    MAPPING_INVALID_DN: '항목 {{index}}은(는) 올바른 DN이 아닙니다.',
    MATCH_BY_NAME:
      '켜져 있습니다. 이름으로 매핑하면 모든 조직 단위에서 같은 이름의 모든 그룹과 일치합니다. 전체 DN을 권장합니다.',
    REQUIRED: 'LDAP이 켜져 있는 동안 필수입니다.',
    SEARCH_BASE_REQUIRED:
      'LDAP이 켜져 있는 동안 필수입니다(userDnTemplate을 설정한 경우 제외).',
    BIND_PASSWORD_REQUIRED:
      'bindDn을 사용할 때 필수입니다. LDAP_BIND_PASSWORD를 설정하세요.',
    NESTED_NEEDS_AD:
      'Active Directory가 필요합니다. 다른 디렉터리에는 전이적 멤버십 규칙이 없습니다.',
    CA_UNREADABLE: 'PEM 텍스트도 아니고 읽을 수 있는 파일도 아닙니다.',
    AUTHORIZATION_MISSING:
      '권한 집합을 할당하려면 권한 부여 플러그인이 필요합니다. 플러그인을 등록하거나 이 설정을 제거하세요.',
    ENDPOINT_MISSING:
      'true이지만 auth.plugins에 ldap(runtime) 플러그인이 없습니다. server/config/auth.ts의 auth.plugins에 @nocobase/app-plugin-auth-ldap/server의 ldap(runtime)를 추가하세요.',
    ENDPOINT_DUPLICATE:
      'true이지만 auth.plugins에 ldap(runtime)가 둘 이상 있습니다.',
    PERMISSION_SET_MISSING:
      '존재하지 않는 권한 세트를 지정합니다: {{keys}}. 생성되기 전까지 이를 받게 될 사용자의 로그인은 거부됩니다.',
    LABEL: '로캘({{locales}})을 비어 있지 않은 텍스트에 매핑해야 합니다.',
    ENDPOINT_FOREIGN:
      '을(를) 적용할 수 없습니다: auth.plugins에 이 애플리케이션의 runtime으로 만들지 않은 ldap(runtime)이 있습니다. 이 애플리케이션의 server/config/auth.ts에서 defineAuthConfig({ defaults: (runtime) => … })가 받는 runtime으로 ldap(runtime)을 만들고, 한 인스턴스를 여러 애플리케이션이 공유하지 마세요.',
    ENDPOINT_NOT_SERVED:
      '이(가) true이지만 인증 서비스가 이 애플리케이션용으로 만든 ldap(runtime) 엔드포인트를 정확히 하나 제공하지 않습니다. server/config/auth.ts의 auth.plugins에 @nocobase/app-plugin-auth-ldap/server의 ldap(runtime)을 추가하세요.',
    PROVIDER_ID_RESERVED:
      '은(는) 이미 다른 로그인 방식({{method}})의 계정 provider id여서 LDAP가 그 계정 연결을 함께 쓰게 됩니다. ldap 또는 ldap-corp처럼 LDAP 전용 id를 지정하세요.',
    CLIENT_CERT_PAIR:
      '에는 tls.cert와 tls.key가 모두 필요합니다. 클라이언트 인증서는 개인 키와 함께 제시됩니다.',
    CLIENT_PASSPHRASE_WITHOUT_KEY:
      '이(가) 설정되었지만 tls.key가 설정되지 않았습니다.',
    CLIENT_CERT_UNREADABLE:
      '이(가) PEM 텍스트도, 인증서가 담긴 읽을 수 있는 파일도 아닙니다.',
    CLIENT_KEY_UNREADABLE:
      '이(가) PEM 텍스트도, 개인 키가 담긴 읽을 수 있는 파일도 아니거나, 그 암호(tls.passphrase)가 없거나 틀립니다.',
    CLIENT_KEY_MISMATCH: '이(가) tls.cert 인증서의 개인 키가 아닙니다.',
  },
  diagnostics: {
    CONNECTION_REFUSED: '서버가 연결을 거부했습니다.',
    HOST_NOT_FOUND: '호스트 이름을 확인할 수 없습니다.',
    HOST_UNREACHABLE: '호스트에 연결할 수 없습니다.',
    CONNECTION_CLOSED: '서버가 연결을 닫았습니다.',
    TIMEOUT: '서버가 제한 시간 안에 응답하지 않았습니다.',
    TLS_FAILED:
      'TLS 핸드셰이크에 실패했습니다. 서버 인증서를 신뢰할 수 없거나 호스트 이름과 일치하지 않습니다.',
    STARTTLS_FAILED:
      'StartTLS에 실패했습니다. 서버가 거부했거나 인증서를 신뢰할 수 없거나 호스트 이름과 일치하지 않습니다.',
    SERVICE_BIND_REFUSED:
      '디렉터리가 서비스 계정(bindDn / bindPassword)을 거부했습니다.',
    BIND_FAILED: 'LDAP 결과 {{result}}(으)로 바인드에 실패했습니다.',
    SEARCH_BASE_MISSING: '사용자 검색 기준이 존재하지 않습니다.',
    SEARCH_FAILED: 'LDAP 결과 {{result}}(으)로 검색에 실패했습니다.',
    GROUPS_FAILED:
      'LDAP 결과 {{result}}(으)로 사용자의 그룹을 읽지 못했습니다.',
    CA_UNREADABLE: 'CA 인증서 파일을 읽을 수 없습니다.',
    INSECURE_TRANSPORT:
      '서버 {{index}}은(는) 암호화되어 있지 않으며 allowInsecureTransport가 꺼져 있습니다.',
    NO_SERVER: '사용 가능한 서버 URL이 구성되어 있지 않습니다.',
    DEADLINE_EXCEEDED: '디렉터리가 제한 시간 안에 끝나지 않았습니다.',
    LDAP_RESULT: '서버가 LDAP 결과 {{result}}(으)로 응답했습니다.',
    UNKNOWN: '디렉터리를 사용할 수 없습니다.',
    USER_NOT_FOUND: '필터와 일치하는 사용자가 없습니다.',
    USER_AMBIGUOUS:
      '필터와 일치하는 사용자가 둘 이상입니다. 하나의 항목만 일치하도록 하세요.',
    USER_DISABLED: '디렉터리에서 사용자가 비활성화되어 있습니다.',
    USER_NO_IDENTIFIER:
      '사용자에게 사용 가능한 {{attribute}} 식별자가 없습니다.',
    USER_REFUSED: '사용자가 로그인할 수 없습니다.',
    NOT_REACHED: '도달하지 않았습니다.',
    RESOLVED: '확인되었습니다.',
    PARTLY_RESOLVED: '확인되었습니다. 확인되지 않음: {{hosts}}.',
    CONNECTED: '{{url}}에 연결했습니다.',
    CONNECTED_STARTTLS: '{{url}}에 연결하고 TLS를 시작했습니다.',
    SERVICE_BOUND: '서비스 계정이 로그인했습니다.',
    ANONYMOUS_BOUND: '익명으로 바인드했습니다.',
    NO_SEARCH_BASE:
      '사용자 검색 기준 없음: 사용자는 DN 템플릿으로 직접 바인드합니다.',
    SEARCH_BASE_READABLE: '사용자 검색 기준을 읽을 수 있습니다.',
    USER_FOUND: '{{dn}}을(를) 찾았습니다.',
    GROUPS_NOT_READ: '그룹을 읽지 않습니다.',
    GROUPS_COUNTED: '그룹 {{count}}개.',
    GROUPS_INCOMPLETE:
      '사용자의 그룹을 모두 읽지 못했습니다. 디렉터리가 일부 목록만 반환했거나 다른 서버를 참조했습니다.',
    GROUPS_USERNAME_MISSING:
      '그룹 검색 필터에 사용자의 {{attribute}} 속성이 필요하지만 디렉터리가 반환하지 않았습니다.',
    DN_TEMPLATE_NOT_TESTED:
      '사용자는 DN 템플릿으로 직접 바인딩합니다. 사용자 이름을 입력하면 해당 항목을 읽습니다.',
    DN_TEMPLATE_UNREADABLE:
      '항목 {{dn}}이(가) 없거나 사용자 비밀번호 없이는 읽을 수 없어 조회와 그룹은 테스트하지 않았습니다.',
    GROUPS_MAPPING_AMBIGUOUS:
      '이름 기준 매핑 {{group}}이(가) 사용자의 그룹 둘 이상과 일치하므로 이 사용자의 로그인은 거부됩니다. 해당 그룹은 전체 DN으로 매핑하세요.',
    STRONGER_AUTH_REQUIRED:
      '디렉터리가 이 연결에서 단순 바인드를 거부했습니다(strongerAuthRequired). ldaps:// 또는 startTls를 사용하세요. LDAP 서명을 요구하는 도메인 컨트롤러는 암호화되지 않은 LDAP에서의 단순 바인드를 거부합니다.',
    CLIENT_CERT_UNREADABLE:
      '클라이언트 인증서 또는 그 키(tls.cert, tls.key)를 읽을 수 없습니다.',
    CLIENT_CERT_REQUIRED:
      '서버가 TLS 핸드셰이크 중에 연결을 닫았습니다. 클라이언트 인증서를 요구할 수 있는데 설정된 인증서가 없습니다(tls.cert, tls.key).',
    CLIENT_CERT_REJECTED:
      '서버가 제시된 클라이언트 인증서를 거부했습니다. 서버가 그 인증서를 받아들이지 않습니다(신뢰하는 CA가 발급하지 않았거나, 만료되었거나, 폐기됨).',
    CLIENT_CERT_MAYBE_REJECTED:
      '클라이언트 인증서를 제시한 뒤 모든 서버가 이유 없이 연결을 닫았습니다. 서버가 그 인증서를 받아들이지 않거나(신뢰하는 CA가 발급하지 않았거나, 만료되었거나, 폐기됨) 네트워크가 연결을 끊었을 수 있습니다.',
  },
};

export default koKR;
