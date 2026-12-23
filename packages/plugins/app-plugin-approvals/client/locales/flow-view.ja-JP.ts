import type { LocaleResource } from '@nocobase/i18n';

import type admin from './admin.en-US.js';

const flowView: LocaleResource<(typeof admin)['flowView']> = {
  diagram: {
    label: 'フロー図',
    zoom: 'ズーム',
    zoomIn: '拡大',
    zoomOut: '縮小',
    zoomReset: '倍率をリセット',
    fit: '全体を表示',
    applicant: '申請者',
    initiators: '申請可能：',
    ccTo: 'CC 先',
    approvers: '承認者',
    handlers: '担当者',
    end: '終了',
    emptyBranch: 'この分岐にはステップがありません',
    priority: '優先度{{n}}',
    fallback: '既定の分岐',
    fallbackSummary: 'ほかの条件に一致しない場合',
  },
  nodeTypes: {
    start: '申請',
    approve: '承認',
    handle: '処理',
    branch: '条件分岐',
    cc: 'CC',
  },
  people: {
    allUsers: 'すべてのユーザー',
    missing: '未設定',
    roleEmpty: 'このロールにはメンバーがいません',
    rolesCount_one: 'ロール{{count}}件',
    rolesCount_other: 'ロール{{count}}件',
    usersCount_one: 'ユーザー{{count}}人',
    usersCount_other: 'ユーザー{{count}}人',
    role: 'ロール「{{role}}」',
    specific: '指定：{{names}}',
    applicant: '申請者',
    subject: '申請者',
    andMore_one: '{{names}}、ほか{{count}}人',
    andMore_other: '{{names}}、ほか{{count}}人',
    separator: '、',
  },
  modes: {
    any: 'いずれか1人',
    all: '全員',
    seq: '全員が順番に対応',
  },
  tags: {
    draft: '下書き保存可',
    return: '差し戻し可',
  },
  details: {
    branches: '分岐',
    condition: '条件',
    steps_one: '{{count}}ステップ',
    steps_other: '{{count}}ステップ',
    noSteps: 'ステップなし',
  },
  fields: {
    empty: 'このバージョンにはフォームの項目がありません。',
  },
  notifications: {
    title: '通知',
    description:
      '通知の対象と内容、使用するチャネルを確認できます。アプリケーションで設定済みのチャネルが使用されます。',
    event: 'イベント',
    recipients: '受信者',
    channels: 'チャネル',
    customized:
      'このバージョンでは、notifications.json またはステップで独自のチャネルが設定されています。この設定は承認 Pro の導入後に有効になります。それまでは以下のチャネルを使用します。',
    events: {
      todo: 'タスクが届いたとき',
      cc: 'CC で届いたとき',
      approved: '承認されたとき',
      rejected: '却下されたとき',
      returned: '差し戻されたとき',
    },
    eventRecipients: {
      todo: 'ステップの担当者',
      cc: 'CC 先',
      approved: '申請者',
      rejected: '申請者',
      returned: '申請者',
    },
    channelNames: {
      'in-app': 'アプリ内通知',
      email: 'メール',
      'web-push': 'Web プッシュ',
    },
  },
};

export default flowView;
