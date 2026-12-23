import type { DirectoryResource } from './en-US.js';

const koKR: DirectoryResource = {
  Departments: '부서',
  Read: '보기',
  Manage: '관리',
  recordAccess: {
    myDepartment: '내 부서',
    myDepartmentHint: '내가 소속된 부서의 레코드입니다.',
    myDepartmentAndBelow: '내 부서 및 하위 부서',
    myDepartmentAndBelowHint: '내가 소속된 부서와 그 하위 부서의 레코드입니다.',
  },
  userScopes: {
    members: '부서 구성원',
    leaders: '부서장',
    subjectLeaders: '기준 사용자의 주 소속 부서장',
    subjectSuperiors: '기준 사용자의 상사',
  },
  choose: '부서 선택',
  noDepartmentOptions: '부서를 찾을 수 없습니다',
  missing: '존재하지 않는 부서({{id}})',
  loadError: '부서를 불러오지 못했습니다.',
  below: '하위 부서 포함',
  level: '상사 단계',
  direct: '직속 상사 우선',
};

export default koKR;
