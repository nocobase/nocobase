import type { DocumentDisplay } from './document-display.en-US.js';

const display: DocumentDisplay = {
  status: {
    draft: 'Bản nháp',
    running: 'Đang phê duyệt',
    returned: 'Đã trả lại',
    approved: 'Đã phê duyệt',
    rejected: 'Đã từ chối',
    withdrawnToRevise: 'Đã rút lại',
    withdrawn: 'Đã hủy',
    terminated: 'Đã chấm dứt',
    unassigned: 'Cần người xử lý',
  },
  values: {
    yes: 'Có',
    no: 'Không',
  },
};

export default display;
