import type { DemoModeResource } from './en-US.js';
const resource: DemoModeResource = {
  authorization: {
    title: 'デモデータ',
    read: '閲覧',
    manage: '生成と消去',
    configuration: 'デモの設定',
    configure: '設定を変更',
  },
  menu: {
    label: 'デモモード',
    shortLabel: 'デモ',
    switchAccount: 'アカウントを切り替え',
    title: 'デモ環境です',
    description: 'データは毎日自動でリセットされます。変更は保存されません。',
    accountsDescription:
      'アカウントを切り替えると、ロールごとに利用できる画面や機能を確認できます。',
    loading: 'アカウントを読み込み中…',
  },
  accounts: {
    title: 'アカウント',
    description:
      '好きなアカウントでデモに入り、アカウントごとの見え方を確認できます。',
    enter: 'デモに入る',
    current: '使用中',
    entering: '切り替え中…',
    failed: 'このアカウントに切り替えられませんでした。',
    unavailable: '現在利用できるアカウントはありません',
    password: 'パスワードでサインイン',
  },
  refused: {
    title: 'デモ環境のため、変更は保存できません。',
    description: 'そのほかの機能は通常どおり使えます。',
  },
  settings: {
    title: 'デモ環境',
    refresh: '再読み込み',
    retry: '再試行',
    busy: 'デモデータを生成または消去しています',
    busyHelp: '処理が終わるまでお待ちください。',
    disabled: {
      title: 'このアプリケーションはデモではありません',
      help: 'デモモードはオフです。デプロイ時に NOCOBASE_DEMO_MODE=true を設定すると有効になります。',
    },
    errors: {
      failed: '処理を完了できませんでした。もう一度お試しください。',
      demoModeRequired: 'デモモードがオンのときだけ利用できます。',
      signedOut: 'セッションが切れました。もう一度サインインしてください。',
      denied: 'デモの設定を表示する権限がありません。',
    },
    data: {
      reset: 'デモデータをリセット',
      warning: '現在のデモデータをすべて初期データに置き換えます。',
      passphrase: 'リセット用パスフレーズ',
      passphraseRequired: 'リセット用パスフレーズを入力してください。',
      confirm: 'リセットを確定',
      cancel: 'キャンセル',
      invalid: 'パスフレーズが違います。',
      locked:
        '試行回数の上限に達したため、サイト全体でパスフレーズによるリセットを15分間停止します。',
      viewOnly: '閲覧のみ',
      title: 'デモデータ',
      state: {
        importing: '生成中',
        clearing: '消去中',
        resetting: 'リセット中',
        failed: '失敗',
        ready: '準備完了',
        none: '未生成',
      },
      presentSummary: '言語：{{language}} · {{time}}に生成',
      resettingSummary:
        '現在のデータを消去してから、新しいデータを生成します（言語：{{language}}）。',
      phase: {
        clearing: '消去中',
        generating: '再生成中',
      },
      absentSummary: 'デモデータはまだ生成されていません',
      failed: '前回の処理は完了しませんでした',
      unavailable: 'デモデータはありません',
      unavailableHelp:
        'このアプリケーションにはデモ用のデータセットが登録されていません。',
      failures: {
        DEMO_DATA_INTERRUPTED:
          '処理が中断されました。もう一度実行してください。',
        DEMO_DATA_CLEAR_FAILED:
          'デモデータを完全に消去できませんでした。もう一度実行して完了してください。',
      },
    },
    visitors: {
      unavailable: '現在利用できるアカウントはありません',
      title: 'アカウント',
      username: 'ユーザー名：{{username}}',
      copyLink: 'リンクをコピー',
      copyLinkFor: '「{{name}}」でデモに入るリンクをコピー',
      openFor: '「{{name}}」でデモを開く',
      copied: 'コピーしました',
      copyFailed:
        'コピーできませんでした。アドレスバーのリンクをコピーしてください。',
    },
    schedule: {
      title: '毎日の自動リセット',
      description:
        'デモデータは毎日自動でリセットされます。リセットの時刻などは環境変数で設定します。',
      time: '時刻',
      language: '言語',
      timezone: 'タイムゾーン',
      next: '次回のリセット：{{time}}',
    },
  },
};
export default resource;
