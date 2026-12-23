import type accessEnUS from './access.en-US.js';

const accessJaJP: typeof accessEnUS = {
  access: {
    retainedAction:
      '承認 Pro を導入している場合にのみ有効です。承認 Pro の導入中にこの権限を付与したロールを引き続き読み込めるよう残しています。承認 Pro を再導入しない場合はオフにしてください。',
    businesses: {
      flows: {
        title: '承認フロー',
        description: '承認フローの定義とその下書き、バージョン、設定。',
        actions: {
          view: { title: '承認フローを表示' },
          manage: {
            title: '承認フローの管理',
            description:
              '承認フローの作成と設計、コードの作成、テストの実行、バージョンのインポート、使用するバージョンの選択ができます。権限の保有者またはその代わりに操作する Agent はフックを作成でき、フックは承認トランザクション内でシステムレベルのデータベース権限で実行され、承認専用テーブル以外のあらゆるテーブルを読み書きできます。システム管理者と同等の権限のため、システム管理者にのみ付与してください。',
          },
          configure: {
            title: '承認の参加者を設定',
          },
          delete: {
            title: '承認フローを削除',
          },
        },
      },
      documents: {
        title: '承認申請',
        description:
          'すべてのフローから提出されたすべての申請と、それに対する管理者の操作。',
        actions: {
          view: { title: 'すべての申請を表示' },
          manage: {
            title: '申請を管理',
          },
          // Approvals Pro's action, kept registered without it (`RETAINED_PRO_ACTIONS`).
          handover: { title: '承認タスクを引き継ぎ' },
        },
      },
    },
  },
};

export default accessJaJP;
