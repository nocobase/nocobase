import type { AuthLdapResource } from './en-US.js';

const jaJP: AuthLdapResource = {
  method: {
    title: 'LDAP / Active Directory',
    description: 'LDAP サーバーが確認するディレクトリのユーザー名とパスワード',
  },
  login: {
    label: 'LDAP ログイン',
    usernameLabel: 'ディレクトリのユーザー名',
    usernamePlaceholder: {
      activeDirectory: 'ユーザー名、ユーザー名@ドメイン、ドメイン\\ユーザー名',
      openldap: 'ユーザー ID（uid）',
    },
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
      '読み取り専用です。設定の ldap セクションまたは LDAP_* 環境変数を変更し、設定を再読み込みするかアプリケーションを再起動してください。',
    enabled: '有効',
    disabled: '無効',
    issues: '修正が必要な設定',
    warnings: '設定を確認',
    endpointMissing:
      'LDAP サインインは有効ですが、アプリケーションが提供していません。server/config/auth.ts の auth.plugins に @nocobase/app-plugin-auth-ldap/server の ldap(runtime) を追加してください。',
    loading: '読み込み中',
    loadError: 'LDAP の設定を読み込めませんでした。',
    retry: '再試行',
    yes: 'はい',
    no: 'いいえ',
    none: 'なし',
    connection: {
      title: '接続',
      servers: 'サーバー',
      encryption: '暗号化',
      ldaps: 'LDAPS',
      startTls: 'StartTLS',
      unencrypted: 'なし（パスワードが平文で送信されます）',
      insecureAllowed:
        'allowInsecureTransport が有効です。パスワードが暗号化されずにネットワークを流れる可能性があります。テスト用ディレクトリでのみ使用してください。',
      certificate: 'サーバー証明書',
      verified: '検証する',
      verifiedWithCa: '設定した CA で検証',
      notVerified: '検証しない',
      serviceAccount: 'サービスアカウント',
      anonymous: '匿名',
      passwordSet: 'パスワード設定済み',
      passwordMissing: 'パスワード未設定',
      timeouts: 'タイムアウト',
      timeoutValue:
        '接続 {{connect}} ミリ秒、操作 {{operation}} ミリ秒、サインイン全体 {{deadline}} ミリ秒',
      clientCertificate: 'クライアント証明書',
      clientCertificateSet: '設定済み（サーバーが求めたときに提示）',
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
      syncName: 'サインイン時に名前を更新',
      syncEmail: 'サインイン時にメールを更新',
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
      matchByName: 'グループを名前で照合',
      mappings: 'グループのマッピング',
      missingSet: '（存在しません）',
    },
    test: {
      title: '接続テスト',
      description:
        '上記の設定で接続し、サービスアカウントでサインインします。ユーザー名を入力すると、そのユーザーを検索し、所属グループとそれらが付与する権限セットを一覧表示します。パスワードは送信されず、誰もサインインしません。',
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
      noPermission:
        '接続テストには LDAP ディレクトリの「接続をテスト」権限が必要ですが、あなたのロールにはありません。',
      groupsTitle: 'ユーザーのグループと、それらが付与する権限セット',
      noSets: '権限セットなし',
    },
    enabledWithErrors: '有効（エラーあり）',
  },
  permissions: {
    directory: 'LDAP ディレクトリ',
    testConnection: '接続テスト',
    humanOnly:
      'このテストはディレクトリのサービスアカウントをバインドするため、実行できるのは人のみです。',
  },
  audit: {
    operations: {
      testConnection: 'LDAP 接続をテスト',
    },
  },
  issues: {
    BOOLEAN: 'true または false である必要があります。',
    TEXT: 'テキストである必要があります。',
    ONE_OF: '次のいずれかである必要があります：{{values}}。',
    PROVIDER_ID:
      '小文字で始まり、小文字・数字・ハイフンのみ（最大 64 文字）で構成する必要があります。',
    NUMBER_RANGE: '{{min}} から {{max}} までの整数である必要があります。',
    URL_LIST: 'URL または URL のリストである必要があります。',
    URL_INVALID:
      'サーバー {{index}} は、ホストと任意のポートからなる ldap:// または ldaps:// の URL ではありません。ユーザー名、パスワード、パス、クエリ、フラグメントを含めることはできません。',
    URL_TOO_MANY: 'サーバーが {{max}} 件を超えています。',
    URL_INSECURE:
      'サーバー {{index}} は暗号化されていない ldap:// で、startTls もないため、パスワードが平文でネットワークを流れます。ldaps:// または startTls を使用するか、テスト用ディレクトリでは allowInsecureTransport を設定してください。',
    STARTTLS_WITH_LDAPS:
      'ldap:// の URL にのみ適用されます。ldaps:// の URL はすでに暗号化されています。',
    CERTIFICATE_UNCHECKED:
      'false のため、アプリケーションとディレクトリの間にいる誰でもパスワードを読み取れます。代わりに tls.ca を設定するか、テスト用ディレクトリでは allowInsecureTransport を設定してください。',
    INSECURE_ALLOWED:
      '有効です。パスワードが暗号化されずに流れたり、検証されていないサーバーに届いたりする可能性があります。テスト用ディレクトリでのみ使用してください。',
    PLACEHOLDER_UNKNOWN:
      'プレースホルダー {{name}} を使用しています。使用できるのは {{allowed}} のみです。',
    PLACEHOLDER_MISSING:
      '{{placeholders}} を使用する必要があります。使用しないと、すべてのサインインが同じエントリに一致します。',
    FILTER_SHAPE:
      'かっこで囲まれた LDAP フィルターを 1 つ指定する必要があります。',
    ATTRIBUTE_NAME: '属性名である必要があります。',
    IDENTIFIER_UNSUPPORTED:
      'objectGUID または entryUUID である必要があります。DN や objectSid などのバイナリ属性を含む他の属性は、サポートされる識別子ではありません。',
    LINK_ATTRIBUTES: 'username と email のリストである必要があります。',
    PERMISSION_SETS: '権限セットのキーのリストである必要があります。',
    MAPPINGS: '{ group, permissionSets } のリストである必要があります。',
    MAPPING_NOT_DN:
      'エントリ {{index}} はグループを名前で指定しています。グループの完全な DN を記述するか、groups.matchByName を有効にしてください。',
    MAPPING_INVALID_DN: 'エントリ {{index}} は有効な DN ではありません。',
    MATCH_BY_NAME:
      '有効です。名前によるマッピングは、組織単位に関係なく同名のすべてのグループに一致します。完全な DN を推奨します。',
    REQUIRED: 'LDAP が有効な場合は必須です。',
    SEARCH_BASE_REQUIRED:
      'LDAP が有効な場合は必須です（userDnTemplate を設定している場合を除く）。',
    BIND_PASSWORD_REQUIRED:
      'bindDn を使用する場合は必須です。LDAP_BIND_PASSWORD を設定してください。',
    NESTED_NEEDS_AD:
      'Active Directory が必要です。他のディレクトリには推移的なメンバーシップのルールがありません。',
    CA_UNREADABLE: 'PEM テキストでも、読み取り可能なファイルでもありません。',
    AUTHORIZATION_MISSING:
      '権限セットを割り当てるには認可プラグインが必要です。プラグインを登録するか、この設定を削除してください。',
    ENDPOINT_MISSING:
      'true ですが、auth.plugins に ldap(runtime) プラグインがありません。server/config/auth.ts の auth.plugins に @nocobase/app-plugin-auth-ldap/server の ldap(runtime) を追加してください。',
    ENDPOINT_DUPLICATE:
      'true ですが、auth.plugins に ldap(runtime) が複数あります。',
    PERMISSION_SET_MISSING:
      '存在しない権限セットを参照しています: {{keys}}。作成されるまで、それらを付与されるユーザーのサインインは拒否されます。',
    LABEL:
      'ロケール（{{locales}}）を空でないテキストに対応付ける必要があります。',
    ENDPOINT_FOREIGN:
      'を適用できません。auth.plugins に、このアプリケーションの runtime で作成されていない ldap(runtime) があります。このアプリケーションの server/config/auth.ts で、defineAuthConfig({ defaults: (runtime) => … }) が渡す runtime を使って ldap(runtime) を作成し、1 つのインスタンスを複数のアプリケーションで共有しないでください。',
    ENDPOINT_NOT_SERVED:
      'が true ですが、認証サービスはこのアプリケーション用に作成された ldap(runtime) エンドポイントを 1 つだけ提供していません。server/config/auth.ts の auth.plugins に @nocobase/app-plugin-auth-ldap/server の ldap(runtime) を追加してください。',
    PROVIDER_ID_RESERVED:
      'は別のサインイン方法（{{method}}）のアカウント provider id として既に使われており、LDAP がそのアカウントの関連付けを共有してしまいます。ldap や ldap-corp など、LDAP 専用の id を指定してください。',
    CLIENT_CERT_PAIR:
      'には tls.cert と tls.key の両方が必要です。クライアント証明書は秘密鍵とともに提示します。',
    CLIENT_PASSPHRASE_WITHOUT_KEY:
      'が設定されていますが、tls.key が設定されていません。',
    CLIENT_CERT_UNREADABLE:
      'が PEM テキストでも、証明書を含む読み取り可能なファイルでもありません。',
    CLIENT_KEY_UNREADABLE:
      'が PEM テキストでも、秘密鍵を含む読み取り可能なファイルでもないか、そのパスフレーズ（tls.passphrase）がないか間違っています。',
    CLIENT_KEY_MISMATCH: 'が tls.cert の証明書の秘密鍵ではありません。',
  },
  diagnostics: {
    CONNECTION_REFUSED: 'サーバーが接続を拒否しました。',
    HOST_NOT_FOUND: 'ホスト名を解決できませんでした。',
    HOST_UNREACHABLE: 'ホストに到達できません。',
    CONNECTION_CLOSED: 'サーバーが接続を閉じました。',
    TIMEOUT: 'サーバーが時間内に応答しませんでした。',
    TLS_FAILED:
      'TLS ハンドシェイクに失敗しました。サーバー証明書が信頼されていないか、ホスト名と一致しません。',
    STARTTLS_FAILED:
      'StartTLS に失敗しました。サーバーが拒否したか、証明書が信頼されていない、またはホスト名と一致しません。',
    SERVICE_BIND_REFUSED:
      'ディレクトリがサービスアカウント（bindDn / bindPassword）を拒否しました。',
    BIND_FAILED: 'LDAP 結果 {{result}} でバインドに失敗しました。',
    SEARCH_BASE_MISSING: 'ユーザー検索ベースが存在しません。',
    SEARCH_FAILED: 'LDAP 結果 {{result}} で検索に失敗しました。',
    GROUPS_FAILED:
      'LDAP 結果 {{result}} でユーザーのグループの読み取りに失敗しました。',
    CA_UNREADABLE: 'CA 証明書ファイルを読み取れません。',
    INSECURE_TRANSPORT:
      'サーバー {{index}} は暗号化されておらず、allowInsecureTransport も無効です。',
    NO_SERVER: '使用可能なサーバー URL が設定されていません。',
    DEADLINE_EXCEEDED: 'ディレクトリが制限時間内に完了しませんでした。',
    LDAP_RESULT: 'サーバーが LDAP 結果 {{result}} を返しました。',
    UNKNOWN: 'ディレクトリを利用できませんでした。',
    USER_NOT_FOUND: 'フィルターに一致するユーザーがいません。',
    USER_AMBIGUOUS:
      'フィルターに複数のユーザーが一致しています。1 つのエントリだけに一致するようにしてください。',
    USER_DISABLED: 'このユーザーはディレクトリで無効になっています。',
    USER_NO_IDENTIFIER:
      'このユーザーには使用可能な {{attribute}} 識別子がありません。',
    USER_REFUSED: 'このユーザーはサインインできません。',
    NOT_REACHED: '未到達です。',
    RESOLVED: '解決しました。',
    PARTLY_RESOLVED: '解決しました。未解決：{{hosts}}。',
    CONNECTED: '{{url}} に接続しました。',
    CONNECTED_STARTTLS: '{{url}} に接続し、TLS を開始しました。',
    SERVICE_BOUND: 'サービスアカウントでサインインしました。',
    ANONYMOUS_BOUND: '匿名でバインドしました。',
    NO_SEARCH_BASE:
      'ユーザー検索ベースがありません。ユーザーは DN テンプレートで直接バインドします。',
    SEARCH_BASE_READABLE: 'ユーザー検索ベースを読み取れます。',
    USER_FOUND: '{{dn}} が見つかりました。',
    GROUPS_NOT_READ: 'グループは読み取っていません。',
    GROUPS_COUNTED: '{{count}} 件のグループ。',
    GROUPS_INCOMPLETE:
      'ユーザーのグループを完全に読み取れませんでした。ディレクトリが一部のみを返したか、別のサーバーを参照しました。',
    GROUPS_USERNAME_MISSING:
      'グループ検索フィルターにはユーザーの {{attribute}} 属性が必要ですが、ディレクトリが返しませんでした。',
    DN_TEMPLATE_NOT_TESTED:
      'ユーザーは DN テンプレートで直接バインドします。ユーザー名を入力すると、対応するエントリを読み取ります。',
    DN_TEMPLATE_UNREADABLE:
      'エントリ {{dn}} が存在しないか、ユーザーのパスワードなしでは読み取れないため、ユーザーの検索とグループはテストされていません。',
    GROUPS_MAPPING_AMBIGUOUS:
      '名前によるマッピング {{group}} がユーザーの複数のグループに一致するため、このユーザーのサインインは拒否されます。これらのグループは完全な DN でマッピングしてください。',
    STRONGER_AUTH_REQUIRED:
      'ディレクトリはこの接続での単純バインドを拒否しました（strongerAuthRequired）。ldaps:// または startTls を使用してください。LDAP 署名を必須にしているドメインコントローラーは、暗号化されていない LDAP での単純バインドを拒否します。',
    CLIENT_CERT_UNREADABLE:
      'クライアント証明書またはその秘密鍵（tls.cert、tls.key）を読み取れません。',
    CLIENT_CERT_REQUIRED:
      'サーバーが TLS ハンドシェイク中に接続を閉じました。クライアント証明書を必須にしている可能性がありますが、設定されていません（tls.cert、tls.key）。',
    CLIENT_CERT_REJECTED:
      'サーバーは提示されたクライアント証明書を拒否しました。その証明書を受け付けていません（信頼する CA が発行していない、期限切れ、または失効）。',
    CLIENT_CERT_MAYBE_REJECTED:
      'クライアント証明書の提示後、どのサーバーも理由を示さずに接続を閉じました。その証明書を受け付けていない（信頼する CA が発行していない、期限切れ、または失効）か、ネットワークで接続が切れた可能性があります。',
  },
};

export default jaJP;
