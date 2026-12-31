import type { HrLocale } from './en-US.js';

const koKR: HrLocale = {
  title: 'HR 시스템',
  baseUrl: 'API 주소',
  baseUrlHint: 'https://hr.example.com/api와 같은 전체 주소를 입력하세요.',
  apiKey: 'API 키',
  invalidUrl: 'https:// 또는 http://로 시작하는 전체 주소를 입력하세요.',
  unreachable: 'HR 시스템에 연결할 수 없습니다. API 주소를 확인하세요.',
  denied: 'HR 시스템이 API 키를 거부했습니다.',
  failed: 'HR 시스템이 오류를 반환했습니다.',
  invalidData: 'HR 시스템이 반환한 데이터의 형식을 인식할 수 없습니다.',
};

export default koKR;
