import type { DocumentDisplay } from './document-display.en-US.js';

const display: DocumentDisplay = {
  status: {
    draft: '草稿',
    running: '簽核中',
    returned: '退回修改',
    approved: '已核准',
    rejected: '已駁回',
    withdrawnToRevise: '已撤回，待修改',
    withdrawn: '已取消',
    terminated: '已終止',
    unassigned: '待指定處理人',
  },
  values: {
    yes: '是',
    no: '否',
  },
};

export default display;
