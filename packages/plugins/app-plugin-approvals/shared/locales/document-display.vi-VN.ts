import type { DocumentDisplay } from './document-display.en-US.js';

const display: DocumentDisplay = {
  status: {
    draft: 'Bản nháp',
    running: 'Đang phê duyệt',
    returned: 'Trả lại để chỉnh sửa',
    approved: 'Đã phê duyệt',
    rejected: 'Đã từ chối',
    withdrawnToRevise: 'Đã rút lại, chờ chỉnh sửa',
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
