import type enUS from './en-US.js';

export default {
  title: 'エディションとサポート',
  description:
    '利用中のエディションと商用エディションの高度な機能を確認できます。サポートが必要な場合は、お問い合わせください。',
  current: {
    title: 'Community エディション',
    description:
      '無料のオープンソースで、本番環境でも利用できます。コードとデータは自社のサーバーに保存されます。',
  },
  upgrade: {
    title: '商用エディションへアップグレード',
    description:
      '買い切りで、永久に利用できます。このアプリをそのままアップグレードし、コードとデータを引き継げます。',
    portal: 'Customer Portal でアップグレード',
    pricing: 'エディションと価格を比較',
  },
  professional: {
    title: 'Professional',
    description: '業務システムを開発、運用するチーム向けです。',
    features: {
      approvals: '高度な承認',
      sso: 'エンタープライズ SSO',
      support: '1 年間のアップデートと技術サポート',
      setup: 'NocoBase チームによる導入 1 回',
    },
  },
  enterprise: {
    title: 'Enterprise',
    description:
      '複数のチームや基幹システム向けです。Professional のすべてを含みます。',
    features: {
      cluster: 'クラスタと高可用性',
      architecture:
        'マルチテナント、マルチアプリ、マルチポータルのアーキテクチャ',
      audit: '監査ログ、オフライン納品',
      priority: '優先サポートと、3 日間の導入・トレーニング・実装支援',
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
