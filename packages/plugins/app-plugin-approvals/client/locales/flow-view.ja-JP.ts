import type admin from './admin.en-US.js';

const flowView: (typeof admin)['flowView'] = {
  diagram: {
    label: 'フロー図',
    zoom: 'ズーム',
    zoomIn: '拡大',
    zoomOut: '縮小',
    zoomReset: 'ズームをリセット',
    fit: '全体を表示',
    applicant: '申請者',
    initiators: '申請できる人：',
    ccTo: 'CC 先',
    approvers: '承認者',
    handlers: '処理者',
    end: '終了',
    emptyBranch: 'この分岐では何もしません',
    priority: '優先度 {{n}}',
    fallback: '既定の分岐',
    fallbackSummary: 'ほかの条件に一致しない場合',
  },
  nodeTypes: {
    start: '申請',
    approve: '承認',
    handle: '処理',
    branch: '条件',
    cc: 'CC',
  },
  people: {
    allUsers: 'すべてのユーザー',
    missing: 'まだ誰もいません',
    roleEmpty: 'このロールにはメンバーがいません',
    rolesCount_one: '{{count}} 件のロール',
    rolesCount_other: '{{count}} 件のロール',
    usersCount_one: '{{count}} 人のユーザー',
    usersCount_other: '{{count}} 人のユーザー',
    role: 'ロール「{{role}}」',
    specific: '指定：{{names}}',
    applicant: '申請者',
    subject: '申請者',
    andMore_one: '{{names}} ほか {{count}} 人',
    andMore_other: '{{names}} ほか {{count}} 人',
    separator: '、',
  },
  modes: {
    any: 'いずれか 1 人',
    all: '全員',
    seq: '全員が順番に',
  },
  tags: {
    draft: '下書き可',
    return: '差し戻し可',
  },
  details: {
    branches: '分岐',
    condition: '条件',
    steps_one: '{{count}} ステップ',
    steps_other: '{{count}} ステップ',
    noSteps: 'ステップなし',
  },
  fields: {
    empty: 'このバージョンにはフォーム項目がありません。',
  },
  notifications: {
    title: '通知',
    description:
      '誰に何を知らせるか、またアプリケーションで設定済みの場合に使うチャネル。',
    event: 'イベント',
    recipients: '受信者',
    channels: 'チャネル',
    customized:
      'このバージョンは notifications.json またはステップで独自のチャネルを設定しています。承認 Pro を導入すると有効になり、それまでは下記のチャネルを使います。',
    events: {
      todo: 'タスクが届く',
      cc: 'CC が届く',
      approved: '承認された',
      rejected: '却下された',
      returned: '差し戻された',
    },
    eventRecipients: {
      todo: 'ステップの担当者',
      cc: 'CC を受け取る人',
      approved: '申請者',
      rejected: '申請者',
      returned: '申請者',
    },
    channelNames: {
      'in-app': 'アプリ内メッセージ',
      email: 'メール',
      'web-push': 'Web プッシュ',
    },
  },
};

export default flowView;
