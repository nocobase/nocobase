import type { AuthLdapServerResource } from './en-US.js';

const koKR: AuthLdapServerResource = {
  type: 'LDAP / Active Directory',
  fields: {
    label: '로그인 페이지에 표시할 이름',
    labelHint: '비워 두면 인증 방법의 이름이 표시됩니다.',
    directoryType: '디렉터리 유형',
    url: '서버',
    userSearch_base: '사용자 검색 기준',
    bindDn: '서비스 계정 DN',
    bindPassword: '서비스 계정 비밀번호',
    tls_ca: 'CA 인증서',
    attributes_id: '외부 ID 속성',
    userSearch_filter: '사용자 검색 필터',
    attributes_username: '사용자 이름 속성',
    attributes_email: '이메일 속성',
    attributes_name: '이름 속성',
    users_autoCreate: '처음 로그인할 때 사용자 만들기',
    users_linkExistingBy: '기존 사용자 자동 연결',
    users_syncName: '로그인할 때 이름 업데이트',
    users_syncEmail: '로그인할 때 이메일 업데이트',
    users_defaultPermissionSets: '새 사용자의 권한 세트',
    baseDn: '기준 DN',
    baseDnHint: '이 위치 아래에 있는 항목만 동기화합니다.',
    userFilter: '사용자 필터',
    userFilterHint:
      '동기화할 사용자를 고르는 LDAP 필터입니다. Active Directory에서 직접 만든 필터를 쓰면 컴퓨터 계정을 제외해야 합니다.',
  },
  problems: {
    hiddenSet:
      '저장된 권한 세트 중 여기에 표시할 수 없는 것이 있습니다. 제거한 후 권한 세트를 다시 선택하세요.',
    url: '{{label}}: 호스트와 선택적 포트로 이루어진 ldap:// 또는 ldaps:// 주소를 최대 10개까지 입력하세요.',
    ca: '{{label}}: PEM 인증서의 내용을 입력하세요.',
    filter:
      '{{label}}: 괄호로 묶이고 사용자 이름 자리 표시자를 포함한 필터 하나를 입력하세요.',
    attribute: '{{label}}: 디렉터리 속성의 이름을 입력하세요.',
    baseDn: '{{label}}: DC=example,DC=com과 같은 고유 이름을 입력하세요.',
    userFilter:
      '{{label}}: 사용자 이름 자리 표시자 없이 괄호로 묶은 올바른 LDAP 필터 하나를 입력하세요.',
  },
  syncErrors: {
    authenticatorInvalid:
      '인증기의 설정을 사용할 수 없습니다. 인증 페이지에서 확인하세요.',
    connectionInvalid:
      '연결 설정을 사용할 수 없습니다. 소스 설정에서 확인하세요.',
    baseDnMissing: '소스 설정에서 기준 DN을 입력하세요.',
    userFilterMissing: '소스 설정에서 사용자 필터를 입력하세요.',
    baseDnNotFound:
      '기준 DN이 없거나, 다른 서버에 있거나, 서비스 계정으로 볼 수 없습니다.',
    userFilterRefused: '디렉터리가 이 사용자 필터를 받아들이지 않습니다.',
    accessDenied:
      '서비스 계정에 기준 DN을 읽을 권한이 없습니다. 계정과 권한을 확인하세요.',
    tooManyUsers:
      '일치하는 사용자가 10,000명을 넘습니다. 기준 DN 또는 사용자 필터를 나누어 여러 소스로 분할하세요.',
    tooManyUnits:
      '기준 DN 아래에 조직 구성 단위가 2,500개를 넘습니다. 기준 DN을 나누어 여러 소스로 분할하세요.',
    serverLimit:
      '서버가 반환하는 수를 제한하여 전부 읽지 못했습니다. 서비스 계정에 대한 서버의 한도를 높이세요.',
    interrupted:
      '디렉터리를 읽는 중에 중단되어 내용이 완전하지 않습니다. 나중에 다시 시도하세요.',
    unitWithoutId:
      '사용할 수 있는 외부 ID가 없는 조직 구성 단위가 있습니다. 외부 ID 속성과 서비스 계정의 권한을 확인하세요.',
  },
  testFailures: {
    SERVICE_BIND_REFUSED:
      '디렉터리가 서비스 계정을 거부했습니다. DN과 비밀번호를 확인하세요.',
    BIND_FAILED: '디렉터리가 서비스 계정을 확인하지 못했습니다.',
    SEARCH_FAILED: '디렉터리가 사용자 검색 기준을 검색하지 못했습니다.',
    LDAP_RESULT: '디렉터리가 오류로 응답했습니다.',
    PERMISSION_SET_MISSING:
      '새 사용자의 권한 세트 중 삭제된 것이 있어 계정이 없는 사람은 로그인할 수 없습니다. 다시 선택하세요.',
    RATE_LIMITED: '연결 테스트가 너무 많습니다. 1분 후에 다시 시도하세요.',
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
