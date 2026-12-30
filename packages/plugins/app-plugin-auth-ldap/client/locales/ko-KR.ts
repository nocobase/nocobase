import type { AuthLdapResource } from './en-US.js';
import server from '../../locales/ko-KR.js';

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
    password: '비밀번호',
    showPassword: '비밀번호 표시',
    hidePassword: '비밀번호 숨기기',
    submit: '로그인',
    usernameRequired: '사용자 이름을 입력하세요.',
    passwordRequired: '비밀번호를 입력하세요.',
  },
  authenticator: {
    connection: '연결',
    attributes: '속성',
    users: '로그인하는 사용자',
    required: '필수 항목입니다.',
    choose: '선택…',
    locked: '배포에서 설정하므로 여기서 변경할 수 없습니다.',
    server: '서버 {{index}}',
    serversHint:
      'ldaps:// 또는 StartTLS로 암호화되는 ldap://을 사용합니다. 서버를 순서대로 시도합니다.',
    serverInvalid:
      '호스트와 선택적 포트로 이루어진 ldaps:// 또는 ldap:// 주소를 입력하세요.',
    addServer: '서버 추가',
    removeServer: '서버 {{index}} 제거',
    bindDnHint: '사용자를 검색하는 계정입니다. 비워 두면 익명으로 검색합니다.',
    keepPassword: '비워 두면 저장된 비밀번호를 유지합니다',
    passwordRequired: '서비스 계정의 비밀번호를 입력하세요.',
    caHint:
      '신뢰할 인증서의 PEM 텍스트입니다. 비워 두면 시스템 인증서를 사용합니다.',
    externalIdHint:
      '디렉터리에서 각 사람을 식별합니다. 변경하면 연결된 계정으로 로그인하지 못할 수 있고, 이미 데이터를 기록한 동기화 소스는 더 이상 동기화할 수 없습니다.',
    filterHint:
      '{{placeholder}}은(는) 입력한 사용자 이름을 나타냅니다. 비워 두면 디렉터리 유형의 기본 필터를 사용합니다.',
    autoCreateHint:
      '끄면 계정이 이미 연결되어 있거나 아래 설정으로 연결되는 사람만 로그인할 수 있습니다.',
    linkBy: {
      username: '사용자 이름이 같은 기존 계정 연결',
      email: '이메일이 같은 기존 계정 연결',
    },
    linkWarning:
      '사용자 이름이나 이메일이 다른 사람에게 다시 할당되면 그 사람이 기존 계정으로 로그인하게 됩니다.',
    syncEmailHint: '계정 복구에 사용하는 이메일도 바뀝니다.',
    setsNone: '없음',
    setsSearch: '권한 세트 검색',
    setsEmpty: '권한 세트를 찾을 수 없습니다.',
    setsUnavailable: '변경하려면 역할을 볼 수 있는 권한이 필요합니다.',
    setHidden: '저장됨(표시할 수 없음)',
    setMissing: '{{name}}(존재하지 않음)',
    legacyTitle: '기존 LDAP 로그인의 계정을 그대로 사용합니다',
    legacyDescription:
      '애플리케이션에서 이미 {{name}}(이)라는 이름의 LDAP로 로그인하고 있습니다. 같은 이름의 인증 방법은 그곳에 연결된 계정으로 로그인합니다.',
    legacyConfirm: '이 계정 사용',
    legacyRequired: '확인하거나 다른 이름을 선택하세요.',
  },
  syncSource: {
    externalIdHint:
      '디렉터리의 각 사용자와 부서를 식별합니다. 데이터를 쓴 뒤에는 변경할 수 없습니다.',
    bindDnHint: '동기화할 사용자와 조직 구성 단위를 읽는 계정입니다.',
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
  diagnostics: server.diagnostics,
};

export default koKR;
