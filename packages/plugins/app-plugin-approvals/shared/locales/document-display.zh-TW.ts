import type { DocumentDisplay } from './document-display.en-US.js';

const display: DocumentDisplay = {
  status: {
    draft: '草稿',
    running: '審批中',
    returned: '退回修改',
    approved: '已通過',
    rejected: '已拒絕',
    withdrawn: '已撤回',
    terminated: '已終止',
    unassigned: '待指定處理人',
  },
  values: {
    yes: '是',
    no: '否',
  },
};

export default display;
