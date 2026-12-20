import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const jaJP: LocaleResource<typeof enUS> = {
  providerDescription:
    'このページは、同じクライアント プラグインによって提供されたプロバイダーを使用しています。',
  loadError: 'サーバールートをロードできません。',
  clientExample: 'クライアントルートの例',
  title: 'ルートの例',
  pageDescription:
    '遅延ロードされており、同じプラグインのサーバー ルートから応答を読み取ります。',
  loading: 'サーバーデータをロード中…',
  retry: 'リクエストを再試行',
  plugin: 'プラグイン',
  scope: 'スコープ',
  message: 'メッセージ',
  settingsTitle: 'ルート例の設定',
  settingsDescription:
    'ルート例プラグインが defineSystemSettingsRoutes() で宣言しています。',
  settingsBody:
    'この設定ページはプラグインから提供されます。defineSystemSettingsRoutes() で宣言され、「システム」カテゴリに加わり、/settings の下に配置されます。',
  workspaceTitle: 'リクエストデスク',
  workspaceSections: 'リクエストデスクのセクション',
  workspaceGroup: 'リクエスト',
  workspaceInbox: '受信トレイ',
  workspaceMine: '自分',
  workspaceDone: '完了',
  workspaceListDescription:
    'このボックスのサンプルリクエストです。開いてもサイドバーのボックスは選択されたままです。',
  workspaceRequest: 'リクエスト #{{id}}',
  workspaceRequestTitle: 'リクエスト',
  workspaceRequestDescription:
    'この詳細ページには独自のメニュー項目がなく、開いたボックスが選択されたままになります。',
  workspaceRequestMissing: 'このリクエストは存在しません。',
  workspaceNew: '新規リクエスト',
  workspaceNewDescription:
    'リクエストデスクのサイドバーのメインアクションでこのページが開きます。',
  libraryTitle: 'ドキュメントライブラリ',
  libraryNavigation: 'ライブラリのフォルダとラベル',
  libraryFolders: 'フォルダ',
  libraryLabels: 'ラベル',
  libraryFolderProjects: 'プロジェクト',
  libraryFolderWebsite: 'ウェブサイト',
  libraryFolderMobile: 'モバイルアプリ',
  libraryFolderContracts: '契約',
  libraryFolderArchive: 'アーカイブ',
  libraryLabelUrgent: '緊急',
  libraryLabelReview: 'レビュー中',
  libraryLabelFinance: '経理',
  libraryFolder: 'フォルダ',
  libraryLabel: 'ラベル',
  libraryDescription:
    'サンプルのドキュメントです。サイドバーのフォルダとラベルはルートではなくライブラリのデータから表示されます。',
  libraryDocument: 'ドキュメント #{{id}}',
  libraryEmpty: 'まだドキュメントはありません。',
  libraryMissing: 'このフォルダまたはラベルは存在しません。',
  libraryNew: '新規ドキュメント',
  libraryNewDescription:
    'ドキュメントライブラリのサイドバーのメインアクションでこのページが開きます。',
};

export default jaJP;
