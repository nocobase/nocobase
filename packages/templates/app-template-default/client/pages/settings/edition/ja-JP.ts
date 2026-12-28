import type enUS from './en-US.js';

export default {
  title: 'エディションとサポート',
  description:
    '利用中のエディションと商用エディションの高度な機能を確認できます。サポートが必要な場合は、お問い合わせください。',
  current: {
    title: 'Community エディション',
    description:
      '無料のオープンソースで、本番環境でも利用できます。コードとデータは自社サーバーに保存され、完全オフライン環境にも対応します。',
  },
  upgrade: {
    title: '商用エディションへアップグレード',
    description:
      '買い切りの永久ライセンスで、ユーザー数やアプリ数による課金はありません。このアプリをそのままアップグレードし、コードとデータを引き継げます。',
    portal: 'Customer Portal でアップグレード',
    pricing: 'エディションと価格を比較',
  },
  professional: {
    title: 'Professional',
    description:
      'ビジュアル承認、エンタープライズ認証、公式サポートが必要なチーム向け。',
    includes: 'Community の全機能に加え',
    features: {
      approvals:
        '承認 Pro：ビジュアルデザイナー、投票、承認者追加、転送、代理承認と引き継ぎ',
      lifecycle: 'レコードライフサイクルの条件分岐と親子サブフロー連携',
      sso: 'LDAP / Active Directory、Feishu、DingTalk、WeCom 連携',
      databases: 'その他のデータベース：Dameng、KingbaseES、OceanBase',
      studio:
        'Studio のマルチロールワークフロー、デプロイ承認、エンタープライズログイン',
      support:
        '1 回のデプロイ支援と専用チケットサポート（初回応答 12 時間以内）',
    },
  },
  enterprise: {
    title: 'Enterprise',
    description:
      '複数チーム連携、基幹業務システム、複数顧客向け導入に最適です。',
    includes: 'Professional の全機能に加え',
    features: {
      orgChart: '指揮命令系統と組織図（Excel インポート、変更履歴対応）',
      audit:
        'データベースレベルの監査ログ、変更前後差分、エクスポート、保持期間管理',
      architecture:
        'マルチポータル、マルチアプリワークスペース、マルチテナント',
      cluster: 'クラスタ高可用性（レディネスチェック、Redis、RabbitMQ 連携）',
      studio:
        'Studio の品質計画、リリース自動リグレッション、環境間リリース管理',
      priority:
        '3 日間のデプロイ、研修、導入支援、優先サポート（初回応答 4 時間以内）',
    },
  },
  contact: {
    title: 'どのエディションが合うか迷ったら',
    description:
      '開発中のシステム、利用人数、稼働予定時期をお知らせください。Community エディションの使い方は、フォーラムで質問できます。',
    sales: 'お問い合わせ',
    forum: 'コミュニティフォーラム',
  },
} satisfies typeof enUS;
