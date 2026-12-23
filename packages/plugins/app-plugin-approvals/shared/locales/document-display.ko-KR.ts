import type { DocumentDisplay } from './document-display.en-US.js';

const display: DocumentDisplay = {
  status: {
    draft: '임시 저장',
    running: '결재 중',
    returned: '보완 요청',
    approved: '승인됨',
    rejected: '반려됨',
    withdrawnToRevise: '회수됨, 수정 대기',
    withdrawn: '취소됨',
    terminated: '강제 종료됨',
    unassigned: '담당자 지정 필요',
  },
  values: {
    yes: '예',
    no: '아니요',
  },
};

export default display;
