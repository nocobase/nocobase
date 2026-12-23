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
            humanOnly: '承認フローの削除は元に戻せません。',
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
            humanOnly:
              '申請の強制終了などの管理者操作は、ほかのユーザーの業務に影響します。必ずユーザー本人が行ってください。',
          },
        },
      },
    },
  },
};

export default accessJaJP;
