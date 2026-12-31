import accessJaJP from '../../shared/locales/access.ja-JP.js';
import notificationsJaJP from '../../shared/locales/notifications.ja-JP.js';
import taskCenterUiJaJP from '../extensions/nocobase-task-center-ui/locales/ja-JP.js';
import adminJaJP from './admin.ja-JP.js';
import centerJaJP from './center.ja-JP.js';
import type { ApprovalFlowsResource } from './en-US.js';
import { todoCenterUi } from './task-center-ui.js';

const jaJP: ApprovalFlowsResource = {
  ...todoCenterUi(taskCenterUiJaJP, {
    label: '対応待ちの一覧',
    search: '承認フローを検索',
    noMatches: '一致する承認フローはありません',
    subjects: '{{name}}の承認フロー',
    summary: '{{page}}／{{pages}}ページ（全{{total}}件）',
  }),
  ...accessJaJP,
  ...notificationsJaJP,
  delivery: {
    pending: '未有効化',
    unpublished: 'V{{no}} 未公開',
  },
  fileUsage: '承認の添付ファイル',
  nav: {
    center: '承認',
    groupApprovals: '承認',
    admin: '承認',
    administration: '承認の管理',
    adminDescription: '提出された申請を確認し、承認フローを管理します。',
  },
  center: centerJaJP,
  admin: adminJaJP,
  timeControl: {
    hour: '時',
    minute: '分',
  },
  actions: {
    close: '閉じる',
    done: '完了',
  },
  status: {
    loading: '読み込み中',
  },
};

export default jaJP;
