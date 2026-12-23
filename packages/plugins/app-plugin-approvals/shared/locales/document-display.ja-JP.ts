import type { DocumentDisplay } from './document-display.en-US.js';

const display: DocumentDisplay = {
  status: {
    draft: '下書き',
    running: '承認中',
    returned: '差し戻し',
    approved: '承認済み',
    rejected: '却下',
    withdrawnToRevise: '取り下げ（修正待ち）',
    withdrawn: '取り消し',
    terminated: '強制終了',
    unassigned: '担当者未定',
  },
  values: {
    yes: 'はい',
    no: 'いいえ',
  },
};

export default display;
