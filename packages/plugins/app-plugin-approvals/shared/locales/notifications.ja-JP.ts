import type notificationsEnUS from './notifications.en-US.js';

const notificationsJaJP: typeof notificationsEnUS = {
  noticeKinds: {
    contributor: '承認',
    category: '承認',
    todo: {
      name: '承認タスク',
      trigger:
        '処理待ちの申請がある、督促された、または担当者の指定が必要なタスクがある。',
    },
    cc: {
      name: '承認のCC',
      trigger: '申請がCCされた。',
    },
    result: {
      name: '承認結果',
      trigger: '申請が承認、却下、差し戻し、または管理者により終了された。',
    },
    recipients:
      '担当者、CC先、または申請者。担当者が見つからないタスクは管理者へ。',
    businessRule:
      'タスクや結果ごとに、承認管理者が選んだチャネルで一度だけ通知します。',
    languagePolicy: '各受信者の設定言語で送信されます。',
    variables: {
      title: '起きたこと',
      body: '通知本文',
    },
  },
  audit: {
    operations: {
      retryExternalSync: '承認の外部同期を再試行',
      executeAction: '拡張承認操作を実行',
      terminate: '承認申請を中止',
      handover: '承認タスクを引き継ぎ',
      publish: '承認フローを公開',
      createVersion: '承認バージョンを作成',
      editVersion: '承認バージョンを編集',
      deleteVersion: '承認バージョンを削除',
      activate: '承認のバージョンを有効化',
      rollback: '承認フローをロールバック',
      deleteFlow: '承認フローを削除',
      settings: '承認フローの環境設定を変更',
      versionEnv: '承認バージョンの担当者を設定',
      importPackages: '承認パッケージをインポート',
    },
  },
};

export default notificationsJaJP;
