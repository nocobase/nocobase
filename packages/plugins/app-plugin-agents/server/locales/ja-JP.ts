import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const jaJP: LocaleResource<typeof enUS> = {
  scheduler: {
    skills: {
      title: 'スキルファイルの整理',
      description:
        'どこからも参照されていないスキルファイルを、猶予期間の経過後に削除します。',
    },
    runs: {
      title: '実行データの整理',
      description:
        '終了したエージェントの実行から、保存期間を過ぎた処理データを削除します。',
    },
    archived: {
      title: 'アーカイブ済みの会話の削除',
      description: 'アーカイブした会話を、保存期間の経過後に削除します。',
    },
  },
  access: {
    section: 'AI',
    businessSection: 'AI',
    businesses: {
      agents: {
        title: 'エージェントとスキル',
        description: 'エージェントと、エージェントが使うスキルです。',
        actions: {
          edit: {
            title: 'エージェントとスキルを管理',
            description:
              'エージェントの設定・スキル・変数の変更、アーカイブ・復元・削除と、スキルの編集ができます。編集するユーザーが持っていない権限をエージェントに付与することはできません。',
            related: '管理（所有と作成分）',
            relatedDescription:
              '所有するエージェントと作成したスキルが対象です。エージェントの設定、スキル、変数の変更、アーカイブ、復元、削除と、スキルの編集ができます。編集するユーザーが持っていない権限をエージェントに付与することはできません。',
            relatedLabel: '自分が所有するエージェントと作成したスキル',
            relatedHint: '自分が所有者のエージェントと、自分が作成したスキル',
            all: '管理（すべて）',
          },
        },
      },
      cli: {
        title: 'アプリケーション CLI',
        description:
          '外部のコーディングエージェントにアプリケーション CLI をインストールして使います。',
        actions: {
          use: {
            title: '外部エージェントで使用',
            description:
              'アプリケーション CLI をダウンロードし、外部のコーディングエージェントからサインインできます。',
            all: 'アプリケーション CLI を使用',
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
              'MCP アクセスを使って、外部の AI クライアントをアプリケーションに接続できます。使えるのは、呼び出すユーザー本人の権限の範囲だけです。',
            all: 'MCP を使用',
          },
        },
      },
    },
    settings: {
      agents: {
        agents: 'エージェント',
        runners: '実行環境',
        prices: '使用量',
        services: 'モデルサービス',
        skills: 'スキル',
        mcp: 'MCP アクセス',
        cliAccess: 'CLI アクセス',
      },
    },
    mcpSettings: { read: '設定を表示', manage: '設定を管理' },
    cliSettings: { read: '設定を表示', manage: '設定を管理' },
    actions: { read: '表示', manage: '管理' },
    keyScopes: {
      agents: {
        title: 'エージェント',
        description:
          'エージェント、スキル、実行の表示。エージェントとスキルの変更、実行のキャンセルと再試行。',
      },
      runners: {
        title: '実行環境',
        description: '実行環境と登録トークンの表示。実行環境の管理。',
      },
      prices: {
        title: '使用量',
        description:
          'すべての実行の使用量と、コストの推定に使うモデルの価格の表示。価格の変更。',
      },
      services: {
        title: 'モデルサービス',
        description:
          'モデルサービスと提供されるモデルの表示。キーは表示されません。',
      },
    },
  },
  runnerConversation: {
    title: '会話：{{title}}',
    other: '他のユーザーの会話',
    untitled: '新しい会話',
  },
};

export default jaJP;
