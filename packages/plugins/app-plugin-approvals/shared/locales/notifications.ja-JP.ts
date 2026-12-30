import type { LocaleResource } from '@nocobase/i18n';

import type notificationsEnUS from './notifications.en-US.js';

const notificationsJaJP: LocaleResource<typeof notificationsEnUS> = {
  noticeKinds: {
    contributor: '承認',
    category: '承認',
    todo: {
      name: '承認タスク',
      trigger:
        '対応待ちの申請が届いたとき、または担当者の指定が必要になったとき。',
    },
    cc: {
      name: '承認の CC',
      trigger: '申請が CC で届いたとき。',
    },
    result: {
      name: '承認結果',
      trigger: '自分の申請が承認、却下、差し戻し、または強制終了されたとき。',
    },
    recipients:
      '担当者、CC 先、または申請者。担当者が見つからないタスクは管理者に通知します。',
    businessRule:
      'タスクまたは結果ごとに1回、承認の管理者が選んだチャネルで送信します。',
    languagePolicy: '受信者ごとに、設定されている言語で送信します。',
    variables: {
      title: 'イベントの概要',
      body: '通知本文',
    },
  },
  audit: {
    operations: {
      executeAction: '承認のカスタム操作を実行',
      terminate: '申請を強制終了',
      handover: '承認タスクを引き継ぎ',
      publish: '承認フローを公開',
      createVersion: '承認フローのバージョンを作成',
      editVersion: '承認フローのバージョンを編集',
      deleteVersion: '承認フローのバージョンを削除',
      activate: '承認フローのバージョンを使用',
      rollback: '承認フローをロールバック',
      deleteFlow: '承認フローを削除',
      settings: '承認フローの設定を変更',
      copyVersion: '承認フローのバージョンをコピー',
      versionEnv: '承認フローのバージョンの担当者を設定',
      importPackages: '承認パッケージをインポート',
      retryExternalSync: '承認の外部同期を再試行',
    },
  },
};

export default notificationsJaJP;
