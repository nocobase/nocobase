import type { SchedulerResource } from './en-US.js';

const koKR: SchedulerResource = {
  nav: {
    automation: '자동화',
  },
  authorization: {
    title: '일정',
    read: '보기',
    manage: '관리',
  },
  jobs: {
    pruneOccurrences: {
      title: '예약 작업 실행 기록 정리',
      description:
        '보존 기간이 지난 실행 기록을 삭제하고 작업별 기록 수를 상한 이내로 유지합니다. 실패한 실행은 보존 기간 동안 유지됩니다.',
    },
  },
  audit: {
    operations: {
      enableSchedule: '예약 작업 사용',
      disableSchedule: '예약 작업 사용 중지',
      runSchedule: '예약 작업 지금 실행',
      retryOccurrence: '예약 작업 실행 재시도',
      updateConfig: '스케줄러 설정 변경',
    },
  },
};

export default koKR;
