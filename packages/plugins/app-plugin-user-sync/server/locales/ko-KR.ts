import type { UserSyncServerResource } from './en-US.js';

const koKR: UserSyncServerResource = {
  errors: {
    sourceNotFound: '이 동기화 소스가 더 이상 존재하지 않습니다.',
    nameTaken: '이미 같은 이름의 소스가 있습니다.',
    authenticatorTaken: '다른 소스에서 이미 이 인증 방법을 사용하고 있습니다.',
    sourceChanged: '다른 사용자가 설정을 변경했습니다. 다시 열어 시도하세요.',
    writing: '"{{name}}"을(를) 쓰는 중입니다. 완료된 후 다시 시도하세요.',
    identityLocked:
      '데이터가 기록되어 연결 방식, 인증 방법, 외부 ID 설정을 변경할 수 없습니다.',
    secretRequired: '서버 주소가 변경되었습니다. 비밀번호를 다시 입력하세요.',
    readOnly: '이 애플리케이션에서는 설정을 저장할 수 없습니다.',
    inDeployment:
      '이 소스는 배포 구성에 정의되어 있어 그곳에서만 삭제할 수 있습니다.',
    testLimit: '연결 테스트가 너무 많습니다. 1분 후 다시 시도하세요.',
    testUnsupported: '이 소스 유형은 연결 테스트를 지원하지 않습니다.',
    typeUnknown: '이 소스 유형의 플러그인이 활성화되어 있지 않습니다.',
    modeUnsupported: '이 소스 유형은 이 연결 방식을 지원하지 않습니다.',
    authenticatorRequired: '인증 방법을 선택하세요.',
    authenticatorMissing: '이 인증 방법이 더 이상 존재하지 않습니다.',
    nothingToSync: '"사용자 동기화" 또는 "부서 동기화"를 켜세요.',
    createAccountsRequired:
      '두 연결 방법이 모두 꺼져 있으면 "새 사용자의 계정 만들기"를 켜야 합니다.',
    departmentsUnavailable:
      '부서 플러그인이 활성화되어 있지 않아 부서를 동기화할 수 없습니다.',
    parentMissing: '상위 부서가 삭제되었습니다. 다른 부서를 선택하세요.',
    parentOwn:
      '이 소스가 동기화하는 부서나 그 하위 부서는 상위 부서로 지정할 수 없습니다.',
    parentRequired: '부서를 만들려면 상위 부서를 선택하세요.',
    departmentNameInvalid:
      '"/"를 포함하지 않고 100자 이내로 부서 이름을 입력하세요.',
    departmentNameTaken:
      '상위 부서에 같은 이름의 부서가 이미 있습니다. 다른 이름을 입력하세요.',
    departmentToCreateTaken:
      '이 소스에 만들 부서와 이름이 같은 부서가 상위 부서에 이미 있습니다. 해당 부서의 이름을 바꾸거나 소스 설정에서 부서 이름을 변경한 후 다시 동기화하세요.',
    fieldRequired: '{{label}}을(를) 입력하세요.',
    fieldInvalid: '{{label}}이(가) 올바르지 않습니다.',
    fieldUnknown: '이 소스 유형에는 "{{field}}" 설정이 없습니다.',
    runSuperseded: '이 동기화는 더 이상 유효하지 않습니다.',
    runSourceChanged: '소스가 변경되어 이 동기화는 더 이상 유효하지 않습니다.',
    planOutdated: '다른 탭에서 미리보기가 업데이트되었습니다. 다시 확인하세요.',
    runNotFound: '이 동기화가 더 이상 존재하지 않습니다.',
    sourceUnavailable:
      '이 소스에 문제가 있어 동기화할 수 없습니다. 설정을 확인하세요.',
    configBusy: '다른 설정을 저장하는 중입니다. 다시 시도하세요.',
    choiceInvalid:
      '더 이상 사용할 수 없는 처리 방법이 있습니다. 다시 선택하세요.',
  },
  connection: {
    tooManyUsers:
      '소스의 사용자가 10,000명을 초과합니다. 여러 소스로 나누세요.',
    tooManyDepartments:
      '소스의 부서가 2,500개를 초과합니다. 여러 소스로 나누세요.',
    CONFIG_INVALID:
      '소스 설정이 불완전하거나 사용할 수 없습니다. 설정을 확인하세요.',
    UNREACHABLE: '소스에 연결할 수 없습니다. 주소와 네트워크를 확인하세요.',
    ACCESS_DENIED: '자격 증명이 잘못되었거나 읽기 권한이 없습니다.',
    INCOMPLETE:
      '데이터를 모두 읽지 못했습니다. 나중에 다시 시도하거나 범위를 줄이세요.',
    INVALID_DATA:
      '소스가 잘못된 데이터를 반환했습니다. 소스 플러그인 제공자에게 문의하세요.',
    UNKNOWN: '연결하지 못했습니다. 서비스 로그를 확인하세요.',
  },
  review: {
    renamed: ' (이전)',
    renamedAgain: ' (이전 {{number}})',
  },
};

export default koKR;
