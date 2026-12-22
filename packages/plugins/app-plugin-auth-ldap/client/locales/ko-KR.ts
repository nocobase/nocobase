import type { AuthLdapResource } from './en-US.js';

const koKR: AuthLdapResource = {
  method: {
    title: 'LDAP / Active Directory',
    description: '디렉터리 사용자 이름과 비밀번호를 LDAP 서버에서 확인',
  },
  login: {
    label: 'LDAP',
    usernameLabel: '디렉터리 사용자 이름',
    usernamePlaceholder: {
      activeDirectory: '이름, 이름@도메인, 도메인\\이름 중 하나',
      openldap: '사용자 ID(uid)',
    },
  },
  errors: {
    LDAP_SIGN_IN_DISABLED: '디렉터리 계정으로 로그인하는 기능이 꺼져 있습니다.',
    LDAP_UNAVAILABLE:
      '디렉터리에 연결하지 못했습니다. 잠시 후 다시 시도하거나 관리자에게 문의해 주세요.',
    LDAP_USER_NOT_PROVISIONED:
      '이 디렉터리 계정으로는 애플리케이션에 접근할 수 없습니다. 관리자에게 문의해 주세요.',
    LDAP_ACCOUNT_CONFLICT:
      '같은 이메일을 사용하는 계정이 이미 있습니다. 관리자에게 계정 연결을 요청해 주세요.',
    LDAP_SIGN_IN_REFUSED: '로그인이 거부되었습니다. 관리자에게 문의해 주세요.',
  },
  settings: {
    title: 'LDAP / Active Directory',
    description:
      '읽기 전용입니다. 변경하려면 설정의 ldap 섹션 또는 LDAP_* 환경 변수를 수정한 후 설정을 다시 불러오거나 애플리케이션을 다시 시작하세요.',
    enabled: '켜짐',
    disabled: '꺼짐',
    issues: '수정이 필요한 설정',
    warnings: '확인이 필요한 설정',
    endpointMissing:
      'LDAP 로그인이 켜져 있지만 애플리케이션에 추가되지 않아 사용할 수 없습니다. server/config/auth.ts의 auth.plugins에 @nocobase/app-plugin-auth-ldap/server의 ldap(runtime)을 추가하세요.',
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
        'allowInsecureTransport가 켜져 있습니다. 비밀번호가 암호화되지 않은 채 전송될 수 있으므로 테스트용 디렉터리에서만 사용하세요.',
      certificate: '서버 인증서',
      verified: '검증함',
      verifiedWithCa: '설정한 CA로 검증함',
      notVerified: '검증 안 함',
      serviceAccount: '서비스 계정',
      anonymous: '익명',
      passwordSet: '비밀번호 설정됨',
      passwordMissing: '비밀번호 없음',
      timeouts: '제한 시간',
      timeoutValue:
        '연결 {{connect}}ms, 작업 {{operation}}ms, 로그인 전체 {{deadline}}ms',
      clientCertificate: '클라이언트 인증서',
      clientCertificateSet: '설정됨(서버가 요청하면 제시)',
    },
    users: {
      title: '사용자',
      searchBase: '검색 기준 DN',
      filter: '검색 필터',
      dnTemplate: '바인드 DN 템플릿',
      idAttribute: '계정 연결 기준',
      attributes: '속성',
      autoCreate: '처음 로그인할 때 사용자 만들기',
      linkExisting: '기존 사용자 연결 기준',
      syncName: '로그인할 때 이름 업데이트',
      syncEmail: '로그인할 때 이메일 업데이트',
      defaultPermissionSets: '새 사용자의 권한 세트',
    },
    groups: {
      title: '그룹과 권한 세트',
      mode: '그룹을 가져오는 방법',
      modes: {
        memberOf: '그룹 속성({{attribute}})',
        search: '그룹 검색',
        none: '읽지 않음',
      },
      nested: '중첩 그룹',
      matchByName: '이름으로 그룹 매칭',
      mappings: '그룹 매핑',
      missingSet: '(없음)',
    },
    test: {
      title: '연결 테스트',
      description:
        '위 설정으로 연결합니다. 서비스 계정이 설정되어 있으면 해당 계정의 인증 정보를 사용합니다. 사용자 이름을 입력하면 해당 사용자와 소속 그룹, 그룹별 권한 세트도 확인할 수 있습니다. 해당 사용자의 비밀번호를 전송하거나 해당 사용자로 로그인하지 않습니다.',
      username: '사용자 이름(선택 사항)',
      run: '테스트',
      running: '테스트 중…',
      ok: '디렉터리를 정상적으로 사용할 수 있습니다.',
      failed: '테스트에서 문제가 발견되었습니다.',
      error: '테스트를 실행하지 못했습니다.',
      stages: {
        config: '설정',
        dns: '호스트 이름',
        connect: '연결',
        tls: 'TLS',
        bind: '서비스 계정',
        search: '검색',
        groups: '그룹',
      },
      status: {
        ok: '정상',
        failed: '실패',
        skipped: '건너뜀',
      },
      noPermission:
        '연결을 테스트하려면 LDAP 디렉터리의 “연결 테스트” 권한이 필요하지만 현재 역할에는 이 권한이 없습니다.',
      groupsTitle: '사용자의 그룹과 그룹별 권한 세트',
      noSets: '권한 세트 없음',
    },
    enabledWithErrors: '켜짐(오류 있음)',
  },
  permissions: {
    directory: 'LDAP 디렉터리',
    testConnection: '연결 테스트',
    humanOnly:
      '이 테스트는 디렉터리의 서비스 계정으로 연결하므로 로그인한 사용자만 직접 실행할 수 있습니다.',
  },
  audit: {
    operations: {
      testConnection: 'LDAP 연결 테스트',
    },
  },
  issues: {
    BOOLEAN: '값은 true 또는 false여야 합니다.',
    TEXT: '값은 텍스트여야 합니다.',
    ONE_OF: '값은 다음 중 하나여야 합니다: {{values}}.',
    PROVIDER_ID:
      '값은 영문 소문자로 시작하고 영문 소문자, 숫자, 하이픈만 사용해 64자 이하로 입력해야 합니다.',
    NUMBER_RANGE: '값은 {{min}}~{{max}} 범위의 정수여야 합니다.',
    URL_LIST: '값은 URL 또는 URL 목록이어야 합니다.',
    URL_INVALID:
      '설정의 {{index}}번째 서버 URL이 올바르지 않습니다. ldap:// 또는 ldaps:// 뒤에 호스트와 포트(선택 사항)만 입력해야 하며, 사용자 이름, 비밀번호, 경로, 쿼리, 프래그먼트는 포함할 수 없습니다.',
    URL_TOO_MANY: '설정에는 서버를 최대 {{max}}개까지 지정할 수 있습니다.',
    URL_INSECURE:
      '설정의 {{index}}번째 서버는 startTls 없이 암호화되지 않은 ldap://를 사용하므로 비밀번호가 평문으로 전송됩니다. ldaps:// 또는 startTls를 사용하세요. 테스트용 디렉터리라면 allowInsecureTransport를 설정할 수 있습니다.',
    STARTTLS_WITH_LDAPS:
      '설정은 ldap:// URL에만 적용됩니다. ldaps:// URL은 이미 암호화되어 있습니다.',
    CERTIFICATE_UNCHECKED:
      '값이 false이므로 애플리케이션과 디렉터리 사이에서 다른 사람이 비밀번호를 가로챌 수 있습니다. 대신 tls.ca를 설정하세요. 테스트용 디렉터리라면 allowInsecureTransport를 설정할 수 있습니다.',
    INSECURE_ALLOWED:
      '설정이 켜져 있습니다. 비밀번호가 암호화되지 않은 채 전송되거나 검증되지 않은 서버로 전송될 수 있으므로 테스트용 디렉터리에서만 사용하세요.',
    PLACEHOLDER_UNKNOWN:
      '설정에 사용할 수 없는 자리 표시자가 있습니다: {{name}}. 사용할 수 있는 자리 표시자: {{allowed}}.',
    PLACEHOLDER_MISSING:
      '설정에 다음 자리 표시자가 있어야 합니다: {{placeholders}}. 없으면 누가 로그인해도 같은 항목과 일치합니다.',
    FILTER_SHAPE: '값은 괄호로 묶은 LDAP 필터 하나여야 합니다.',
    ATTRIBUTE_NAME: '값은 속성 이름이어야 합니다.',
    IDENTIFIER_UNSUPPORTED:
      '값은 objectGUID 또는 entryUUID여야 합니다. DN이나 objectSid 같은 바이너리 속성을 포함한 다른 속성은 식별자로 사용할 수 없습니다.',
    LINK_ATTRIBUTES: '값은 username과 email로 이루어진 목록이어야 합니다.',
    PERMISSION_SETS: '값은 권한 세트 키의 목록이어야 합니다.',
    MAPPINGS: '값은 { group, permissionSets } 목록이어야 합니다.',
    MAPPING_NOT_DN:
      '설정의 {{index}}번째 항목은 그룹을 이름으로 지정합니다. 그룹의 전체 DN을 입력하거나 groups.matchByName을 켜세요.',
    MAPPING_INVALID_DN: '설정의 {{index}}번째 항목은 올바른 DN이 아닙니다.',
    MATCH_BY_NAME:
      '설정이 켜져 있습니다. 이름으로 매핑하면 조직 단위와 관계없이 이름이 같은 모든 그룹과 일치합니다. 전체 DN을 사용하는 것이 좋습니다.',
    REQUIRED: '설정은 LDAP이 켜져 있으면 필수입니다.',
    SEARCH_BASE_REQUIRED:
      '설정은 LDAP이 켜져 있으면 필수입니다. userDnTemplate을 설정한 경우에는 필요하지 않습니다.',
    BIND_PASSWORD_REQUIRED:
      '설정은 bindDn을 사용할 때 필수입니다. LDAP_BIND_PASSWORD를 설정하세요.',
    NESTED_NEEDS_AD:
      '설정은 Active Directory에서만 사용할 수 있습니다. 다른 디렉터리에는 중첩된 그룹을 확인하는 규칙이 없습니다.',
    CA_UNREADABLE: '값이 PEM 텍스트도 아니고 읽을 수 있는 파일도 아닙니다.',
    AUTHORIZATION_MISSING:
      '설정으로 권한 세트를 할당하려면 권한 관리 플러그인이 필요합니다. 플러그인을 등록하거나 이 설정을 삭제하세요.',
    ENDPOINT_MISSING:
      '값은 true이지만 auth.plugins에 ldap(runtime) 플러그인이 없습니다. server/config/auth.ts의 auth.plugins에 @nocobase/app-plugin-auth-ldap/server의 ldap(runtime)을 추가하세요.',
    ENDPOINT_DUPLICATE:
      '값은 true이지만 auth.plugins에 ldap(runtime)이 두 개 이상 있습니다.',
    PERMISSION_SET_MISSING:
      '설정에 없는 권한 세트가 지정되어 있습니다: {{keys}}. 권한 세트를 만들기 전까지 이를 할당받을 사용자는 로그인할 수 없습니다.',
    LABEL:
      '설정에는 언어({{locales}})별로 비어 있지 않은 텍스트를 지정해야 합니다.',
    ENDPOINT_FOREIGN:
      '설정을 적용할 수 없습니다. auth.plugins의 ldap(runtime)이 이 애플리케이션의 runtime으로 만들어지지 않았습니다. 이 애플리케이션의 server/config/auth.ts에서 defineAuthConfig({ defaults: (runtime) => … })가 받는 runtime으로 ldap(runtime)을 만들고, 한 인스턴스를 여러 애플리케이션에서 공유하지 마세요.',
    ENDPOINT_NOT_SERVED:
      '값은 true이지만 인증 서비스에 이 애플리케이션용 ldap(runtime)이 정확히 하나 등록되어 있지 않습니다. server/config/auth.ts의 auth.plugins에 @nocobase/app-plugin-auth-ldap/server의 ldap(runtime)을 추가하세요.',
    PROVIDER_ID_RESERVED:
      '값은 다른 로그인 방식({{method}})의 계정 provider id로 이미 사용 중이어서 계정 연결이 LDAP과 섞이게 됩니다. ldap이나 ldap-corp처럼 LDAP 전용 id를 지정하세요.',
    CLIENT_CERT_PAIR:
      '설정에는 tls.cert와 tls.key가 모두 필요합니다. 클라이언트 인증서는 개인 키와 함께 사용합니다.',
    CLIENT_PASSPHRASE_WITHOUT_KEY: '값은 설정되어 있지만 tls.key가 없습니다.',
    CLIENT_CERT_UNREADABLE:
      '값이 PEM 텍스트도 아니고, 인증서가 들어 있는 읽을 수 있는 파일도 아닙니다.',
    CLIENT_KEY_UNREADABLE:
      '값을 개인 키로 읽을 수 없습니다. PEM 텍스트 또는 개인 키 파일이 맞는지, 암호(tls.passphrase)가 빠졌거나 틀리지 않았는지 확인하세요.',
    CLIENT_KEY_MISMATCH: '값이 tls.cert 인증서의 개인 키가 아닙니다.',
  },
  diagnostics: {
    CONNECTION_REFUSED: '서버가 연결을 거부했습니다.',
    HOST_NOT_FOUND: '호스트 이름의 주소를 찾지 못했습니다.',
    HOST_UNREACHABLE: '호스트에 연결할 수 없습니다.',
    CONNECTION_CLOSED: '서버가 연결을 끊었습니다.',
    TIMEOUT: '서버가 제한 시간 안에 응답하지 않았습니다.',
    TLS_FAILED:
      'TLS 연결을 설정하지 못했습니다. 서버 인증서를 신뢰할 수 없거나 호스트 이름과 일치하지 않습니다.',
    STARTTLS_FAILED:
      'StartTLS를 시작하지 못했습니다. 서버가 거부했거나, 인증서를 신뢰할 수 없거나, 인증서가 호스트 이름과 일치하지 않습니다.',
    SERVICE_BIND_REFUSED:
      '디렉터리가 서비스 계정(bindDn / bindPassword)의 로그인을 거부했습니다.',
    BIND_FAILED: '바인드하지 못했습니다(LDAP 결과: {{result}}).',
    SEARCH_BASE_MISSING: '사용자 검색 기준 DN이 없습니다.',
    SEARCH_FAILED: '검색하지 못했습니다(LDAP 결과: {{result}}).',
    GROUPS_FAILED: '사용자의 그룹을 읽지 못했습니다(LDAP 결과: {{result}}).',
    CA_UNREADABLE: 'CA 인증서 파일을 읽을 수 없습니다.',
    INSECURE_TRANSPORT:
      '{{index}}번째 서버는 암호화되어 있지 않고 allowInsecureTransport도 꺼져 있습니다.',
    NO_SERVER: '사용할 수 있는 서버 URL이 설정되어 있지 않습니다.',
    DEADLINE_EXCEEDED: '디렉터리 작업이 제한 시간 안에 끝나지 않았습니다.',
    LDAP_RESULT: '서버 응답: LDAP 결과 {{result}}.',
    UNKNOWN: '디렉터리를 사용할 수 없습니다.',
    USER_NOT_FOUND: '필터에 맞는 사용자가 없습니다.',
    USER_AMBIGUOUS:
      '필터에 맞는 사용자가 두 명 이상입니다. 한 명만 일치하도록 수정하세요.',
    USER_DISABLED: '디렉터리에서 비활성화된 사용자입니다.',
    USER_NO_IDENTIFIER:
      '이 사용자에게는 사용할 수 있는 {{attribute}} 식별자가 없습니다.',
    USER_REFUSED: '이 사용자는 로그인할 수 없습니다.',
    NOT_REACHED: '실행하지 않았습니다.',
    RESOLVED: '주소를 찾았습니다.',
    PARTLY_RESOLVED: '일부 주소를 찾았습니다. 찾지 못한 호스트: {{hosts}}.',
    CONNECTED: '연결했습니다: {{url}}.',
    CONNECTED_STARTTLS: '연결하고 TLS를 시작했습니다: {{url}}.',
    SERVICE_BOUND: '서비스 계정으로 로그인했습니다.',
    ANONYMOUS_BOUND: '익명으로 연결했습니다.',
    NO_SEARCH_BASE:
      '사용자 검색 기준 DN이 없습니다. 사용자는 DN 템플릿으로 직접 바인드합니다.',
    SEARCH_BASE_READABLE: '사용자 검색 기준 DN을 읽을 수 있습니다.',
    USER_FOUND: '찾았습니다: {{dn}}.',
    GROUPS_NOT_READ: '그룹을 읽지 않습니다.',
    GROUPS_COUNTED: '그룹 {{count}}개.',
    GROUPS_INCOMPLETE:
      '사용자의 그룹을 모두 읽지 못했습니다. 디렉터리가 일부 목록만 반환했거나 다른 서버를 참조하도록 응답했습니다.',
    GROUPS_USERNAME_MISSING:
      '그룹 검색 필터에는 사용자의 {{attribute}} 속성이 필요하지만 디렉터리가 반환하지 않았습니다.',
    DN_TEMPLATE_NOT_TESTED:
      '사용자는 DN 템플릿으로 직접 바인드합니다. 사용자 이름을 입력하면 해당 항목을 읽어 확인합니다.',
    DN_TEMPLATE_UNREADABLE:
      '다음 항목이 없거나 사용자 비밀번호 없이는 읽을 수 없어 사용자 조회와 그룹은 테스트하지 않았습니다: {{dn}}.',
    GROUPS_MAPPING_AMBIGUOUS:
      '“{{group}}” 이름으로 지정한 매핑이 사용자의 그룹 두 개 이상과 일치하므로 이 사용자는 로그인할 수 없습니다. 해당 그룹은 전체 DN으로 매핑하세요.',
    STRONGER_AUTH_REQUIRED:
      '디렉터리가 이 연결의 단순 바인드를 거부했습니다(strongerAuthRequired). ldaps:// 또는 startTls를 사용하세요. LDAP 서명이 필수인 도메인 컨트롤러는 암호화되지 않은 LDAP의 단순 바인드를 거부합니다.',
    CLIENT_CERT_UNREADABLE:
      '클라이언트 인증서 또는 개인 키(tls.cert, tls.key)를 읽을 수 없습니다.',
    CLIENT_CERT_REQUIRED:
      'TLS 연결을 설정하는 중에 서버가 연결을 끊었습니다. 서버에서 클라이언트 인증서를 요구하고 있을 수 있으나 설정된 인증서가 없습니다(tls.cert, tls.key).',
    CLIENT_CERT_REJECTED:
      '서버가 클라이언트 인증서를 거부했습니다. 신뢰하는 CA에서 발급하지 않았거나, 만료되었거나, 폐기된 인증서입니다.',
    CLIENT_CERT_MAYBE_REJECTED:
      '클라이언트 인증서를 제시한 후 모든 서버가 이유를 알리지 않고 연결을 끊었습니다. 인증서가 거부되었거나(신뢰하는 CA에서 발급하지 않음, 만료 또는 폐기) 네트워크 연결이 끊겼을 수 있습니다.',
  },
};

export default koKR;
