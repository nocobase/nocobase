import type { LocaleResource } from '@nocobase/i18n';

import type accessEnUS from './access.en-US.js';

const accessJaJP: LocaleResource<typeof accessEnUS> = {
  access: {
    retainedAction:
      '承認 Pro を導入している場合にのみ有効です。承認 Pro の導入中にこの権限を付与したロールを引き続き読み込めるよう、残してあります。承認 Pro を再導入しない場合はオフにしてください。',
    businesses: {
      flows: {
        title: '承認フロー',
        description: '承認フローの定義と、その下書き、バージョン、設定。',
        actions: {
          view: {
            title: '承認フローを表示',
          },
          manage: {
            title: '承認フローを管理',
            description:
              '承認フローの作成と設計、コードの記述、テストの実行、バージョンのインポート、使用するバージョンの選択ができます。この権限を持つユーザーと、その代わりに操作するエージェントは、フックを作成できます。フックは承認のトランザクション内でシステムレベルのデータベース権限で実行され、承認専用のテーブルを除くすべてのテーブルを読み書きできます。システム管理者と同等の権限になるため、システム管理者にのみ付与してください。',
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
        title: '申請',
        description:
          'すべての承認フローで提出された申請と、申請に対する管理者の操作。',
        actions: {
          view: {
            title: 'すべての申請を表示',
          },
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
