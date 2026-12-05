import type { AuthLdapResource } from './en-US.js';

const jaJP: AuthLdapResource = {
  method: {
    title: 'LDAP / Active Directory',
    description: 'LDAP サーバーが確認するディレクトリのユーザー名とパスワード',
  },
  login: {
    label: 'ドメインアカウント',
  },
  errors: {
    LDAP_SIGN_IN_DISABLED:
      'ディレクトリアカウントでのサインインは有効になっていません。',
    LDAP_UNAVAILABLE:
      'ディレクトリに接続できません。しばらくしてから再試行するか、管理者に連絡してください。',
    LDAP_USER_NOT_PROVISIONED:
      'お使いのディレクトリアカウントにはこのアプリケーションへのアクセス権がありません。管理者に連絡してください。',
    LDAP_ACCOUNT_CONFLICT:
      '同じメールアドレスのアカウントがすでに存在します。管理者に関連付けを依頼してください。',
    LDAP_SIGN_IN_REFUSED:
      'このサインインは拒否されました。管理者に連絡してください。',
  },
  settings: {
    title: 'LDAP / Active Directory',
    description:
      '読み取り専用です。設定の ldap セクションまたは LDAP_* 環境変数を変更し、アプリケーションを再起動してください。',
    enabled: '有効',
    disabled: '無効',
    issues: '修正が必要な設定',
    loadError: 'LDAP の設定を読み込めませんでした。',
    retry: '再試行',
    yes: 'はい',
    no: 'いいえ',
    none: 'なし',
    loading: '読み込み中',
    connection: {
      title: '接続',
      servers: 'サーバー',
      encryption: '暗号化',
      ldaps: 'LDAPS',
      startTls: 'StartTLS',
      unencrypted: 'なし（パスワードが平文で送信されます）',
      certificate: 'サーバー証明書',
      verified: '検証する',
      verifiedWithCa: '設定した CA で検証',
      notVerified: '検証しない',
      serviceAccount: 'サービスアカウント',
      anonymous: '匿名',
      passwordSet: 'パスワード設定済み',
      passwordMissing: 'パスワード未設定',
      timeouts: 'タイムアウト',
      timeoutValue: '接続 {{connect}} ミリ秒、操作 {{operation}} ミリ秒',
    },
    users: {
      title: 'ユーザー',
      searchBase: '検索ベース',
      filter: '検索フィルター',
      dnTemplate: 'バインド DN テンプレート',
      idAttribute: '関連付けのキー',
      attributes: '属性',
      autoCreate: '初回サインイン時にユーザーを作成',
      linkExisting: '既存ユーザーを関連付ける項目',
      updateOnSignIn: 'サインイン時に名前とメールを更新',
      defaultPermissionSets: '新規ユーザーの権限セット',
    },
    groups: {
      title: 'グループと権限セット',
      mode: 'グループの取得元',
      modes: {
        memberOf: 'グループ属性（{{attribute}}）',
        search: 'グループ検索',
        none: '取得しない',
      },
      nested: 'ネストされたグループ',
      mappings: 'グループのマッピング',
    },
    test: {
      title: '接続テスト',
      description:
        '上記の設定で接続し、サービスアカウントでサインインします。ユーザー名を入力すると、そのユーザーも検索します。パスワードは送信されず、誰もサインインしません。',
      username: 'ユーザー名（任意）',
      run: 'テスト',
      running: 'テスト中…',
      ok: 'ディレクトリを利用できます。',
      failed: 'テストに失敗しました。',
      error: 'テストを実行できませんでした。',
      stages: {
        config: '設定',
        dns: 'ホスト名',
        connect: '接続',
        tls: 'TLS',
        bind: 'サービスアカウント',
        search: '検索',
        groups: 'グループ',
      },
      status: {
        ok: '成功',
        failed: '失敗',
        skipped: 'スキップ',
      },
    },
  },
};

export default jaJP;
