import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const jaJP: LocaleResource<typeof enUS> = {
  scheduler: {
    skills: {
      title: 'スキルファイルの整理',
      description: '猶予期間を過ぎた未参照のスキルファイルを削除します。',
    },
    runs: {
      title: '実行データの整理',
      description:
        '終了したエージェント実行の期限切れの処理データを削除します。',
    },
    archived: {
      title: 'アーカイブ済み会話の削除',
      description: '保存期間を過ぎたアーカイブ済みの会話を削除します。',
    },
  },
  access: {
    section: 'エージェントチーム',
    businessSection: 'エージェントチーム',
    businesses: {
      agents: {
        title: 'エージェントとスキル',
        description: 'チームのエージェントと彼らが使用するスキル。',
        actions: {
          edit: {
            title: 'Agentsとスキルの変更',
            description:
              'Agentの設定、スキル、変数の変更、アーカイブ、復元、削除、スキルの編集を行います。Agentには編集者以上の権限は与えられません',
            related: 'Agentsとスキルの変更（所有するAgentsと作成したスキル）',
            relatedLabel: '私が所有するエージェントと私が作成したスキル',
            relatedHint: '私がオーナーであるエージェントと私が作成したスキル',
            all: 'チェンジAgentsとスキル(全て)',
          },
        },
      },
      cli: {
        title: 'アプリ CLI',
        description:
          '外部のコーディングエージェントからアプリ CLI をインストールして使用します。',
        actions: {
          use: {
            title: '外部エージェントで使用',
            description:
              'アプリ CLI をダウンロードし、外部のコーディングエージェントからサインインします。',
            all: 'アプリ CLI を使用',
          },
        },
      },
      mcpClient: {
        title: 'MCP クライアント',
        description: 'API キーで外部の AI クライアントを接続します。',
        actions: {
          use: {
            title: 'MCP を使用',
            description:
              'MCP アクセスを通じて外部の AI クライアントをアプリケーションに接続します。呼び出し元に許可された範囲に限られます。',
            all: 'MCP を使用',
          },
        },
      },
    },
    settings: {
      agents: {
        agents: 'エージェント',
        runners: '実行環境',
        prices: 'モデルの価格',
        services: 'モデルサービス',
        skills: 'スキル',
        mcp: 'MCP アクセス',
      },
    },
    mcpSettings: { read: '設定を表示', manage: '設定を管理' },
    actions: {
      read: '表示',
      manage: '管理する',
    },
    humanOnly: {
      servicesManage:
        'モデルサービスの管理ではプロバイダーのキーを書き込みます。人のみが実行できます。',
      cliUse:
        'アプリ CLI のインストールにはサインインした本人が必要です。API キーではダウンロードトークンを発行できません。',
      mcpManage:
        'MCP アクセスの公開範囲の変更はサインインしたユーザー本人が行う必要があり、API キーでは行えません。',
    },
    keyScopes: {
      agents: {
        title: 'エージェント',
        description:
          'Agents、スキル、ランを参照。Agentsとスキルを変更し、実行をキャンセルして再試行します。',
      },
      runners: {
        title: '実行環境',
        description: '実行環境と登録トークンを参照。実行環境を管理します。',
      },
      prices: {
        title: 'モデルの価格',
        description:
          'モデルの価格を参照してください。コストは以下から推定されます。それらを変更してください。',
      },
      services: {
        title: 'モデルサービス',
        description:
          'モデル サービスとそれらが提供するモデルを参照し、そのキーを参照しないでください。',
      },
    },
  },
  runnerConversation: {
    title: '会話：{{title}}',
    other: '他の人の会話',
    untitled: '新しい会話',
  },
};

export default jaJP;
