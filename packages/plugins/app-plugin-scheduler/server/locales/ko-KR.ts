import type { SchedulerResource } from './en-US.js';

const koKR: SchedulerResource = {
  nav: {
    automation: '자동화',
  },
  authorization: {
    title: '예약 작업',
    read: '보기',
    manage: '관리',
  },
  jobs: {
    pruneOccurrences: {
      title: '예약 작업 실행 기록 정리',
      description:
        '보관 기간이 지난 실행 기록을 삭제하고 작업별 기록 수를 상한 이내로 유지합니다. 실패한 실행은 보관 기간이 끝날 때까지 남습니다.',
    },
  },
  audit: {
    operations: {
      enableSchedule: '예약 작업 활성화',
      disableSchedule: '예약 작업 비활성화',
      runSchedule: '예약 작업 지금 실행',
      retryOccurrence: '예약 작업 다시 실행',
      updateConfig: '예약 작업 설정 변경',
    },
  },
};

export default koKR;
