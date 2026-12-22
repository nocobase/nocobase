import type { AuthLdapResource } from './en-US.js';

const jaJP: AuthLdapResource = {
  method: {
    title: 'LDAP / Active Directory',
    description: 'ディレクトリのユーザー名とパスワードを LDAP サーバーで確認',
  },
  login: {
    label: 'LDAP',
    usernameLabel: 'ディレクトリのユーザー名',
    usernamePlaceholder: {
      activeDirectory:
        'ユーザー名、ユーザー名@ドメイン、またはドメイン\\ユーザー名',
      openldap: 'ユーザー ID（uid）',
    },
  },
  errors: {
    LDAP_SIGN_IN_DISABLED:
      'ディレクトリアカウントでのサインインは無効になっています。',
    LDAP_UNAVAILABLE:
      'ディレクトリに接続できません。しばらくしてからもう一度お試しいただくか、管理者に問い合わせてください。',
    LDAP_USER_NOT_PROVISIONED:
      'このディレクトリアカウントには、アプリケーションへのアクセス権がありません。管理者に問い合わせてください。',
    LDAP_ACCOUNT_CONFLICT:
      '同じメールアドレスのアカウントがすでにあります。管理者に連携を依頼してください。',
    LDAP_SIGN_IN_REFUSED:
      'サインインできませんでした。管理者に問い合わせてください。',
  },
  settings: {
    title: 'LDAP / Active Directory',
    description:
      '読み取り専用です。変更するには、設定ファイルの ldap セクションまたは環境変数 LDAP_* を編集し、設定を再読み込みするかアプリケーションを再起動してください。',
    enabled: '有効',
    disabled: '無効',
    issues: '修正が必要な設定',
    warnings: '設定の確認事項',
    endpointMissing:
      'LDAP サインインは有効ですが、アプリケーションに組み込まれていないため使えません。server/config/auth.ts の auth.plugins に、@nocobase/app-plugin-auth-ldap/server の ldap(runtime) を追加してください。',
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
      unencrypted: 'なし（パスワードは平文で送信されます）',
      insecureAllowed:
        'allowInsecureTransport が有効です。パスワードが暗号化されずに送信されることがあります。テスト用のディレクトリでだけ使ってください。',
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
        '接続：{{connect}}ミリ秒、操作：{{operation}}ミリ秒、サインイン全体：{{deadline}}ミリ秒',
      clientCertificate: 'クライアント証明書',
      clientCertificateSet: '設定済み（サーバーから求められたときに提示）',
    },
    users: {
      title: 'ユーザー',
      searchBase: '検索ベース',
      filter: '検索フィルター',
      dnTemplate: 'バインド DN テンプレート',
      idAttribute: '連携に使う識別子',
      attributes: '属性',
      autoCreate: '初回サインイン時にユーザーを作成',
      linkExisting: '既存ユーザーとの連携に使う項目',
      syncName: 'サインイン時に名前を更新',
      syncEmail: 'サインイン時にメールアドレスを更新',
      defaultPermissionSets: '新しいユーザーの権限セット',
    },
    groups: {
      title: 'グループと権限セット',
      mode: 'グループの取得元',
      modes: {
        memberOf: 'グループ属性（{{attribute}}）',
        search: 'グループ検索',
        none: '読み取らない',
      },
      nested: 'ネストされたグループ',
      matchByName: 'グループを名前で照合',
      mappings: 'グループのマッピング',
      missingSet: '（存在しません）',
    },
    test: {
      title: '接続テスト',
      description:
        '上の設定で接続します。サービスアカウントが設定されている場合は、その認証情報を使用します。ユーザー名を入力すると、そのユーザーと所属グループ、グループごとの権限セットも確認できます。対象ユーザーのパスワードは送信せず、そのユーザーとしてサインインすることもありません。',
      username: 'ユーザー名（任意）',
      run: 'テスト',
      running: 'テスト中…',
      ok: 'ディレクトリは正常に使えます。',
      failed: 'テストで問題が見つかりました。',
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
        ok: '正常',
        failed: '失敗',
        skipped: 'スキップ',
      },
      noPermission:
        '接続をテストするには、LDAP ディレクトリの「接続をテスト」の権限が必要です。現在のロールにはこの権限がありません。',
      groupsTitle: 'ユーザーの所属グループと、割り当てられる権限セット',
      noSets: '権限セットなし',
    },
    enabledWithErrors: '有効（エラーあり）',
  },
  permissions: {
    directory: 'LDAP ディレクトリ',
    testConnection: '接続をテスト',
    humanOnly:
      'このテストではディレクトリのサービスアカウントで接続するため、サインインしたユーザーのみ実行できます。',
  },
  audit: {
    operations: {
      testConnection: 'LDAP 接続をテスト',
    },
  },
  issues: {
    BOOLEAN: 'は true または false で指定してください。',
    TEXT: 'はテキストで指定してください。',
    ONE_OF: 'は次のいずれかで指定してください：{{values}}。',
    PROVIDER_ID:
      'は半角の英小文字で始め、英小文字、数字、ハイフンだけを使って64文字以内で指定してください。',
    NUMBER_RANGE: 'は{{min}}〜{{max}}の整数で指定してください。',
    URL_LIST: 'は URL または URL のリストで指定してください。',
    URL_INVALID:
      'の{{index}}番目のサーバーは、正しい URL ではありません。ldap:// または ldaps:// に続けてホストと、必要ならポートだけを指定してください。ユーザー名、パスワード、パス、クエリ、フラグメントは含められません。',
    URL_TOO_MANY: 'に指定できるサーバーは{{max}}台までです。',
    URL_INSECURE:
      'の{{index}}番目のサーバーは、暗号化されていない ldap:// で startTls も使っていないため、パスワードが平文で送信されます。ldaps:// または startTls を使ってください。テスト用のディレクトリであれば allowInsecureTransport を設定できます。',
    STARTTLS_WITH_LDAPS:
      'は ldap:// の URL でだけ使えます。ldaps:// の URL はすでに暗号化されています。',
    CERTIFICATE_UNCHECKED:
      'が false のため、アプリケーションとディレクトリの間の通信からパスワードを盗聴されるおそれがあります。代わりに tls.ca を設定してください。テスト用のディレクトリであれば allowInsecureTransport を設定できます。',
    INSECURE_ALLOWED:
      'が有効です。パスワードが暗号化されずに送信されたり、検証していないサーバーに送信されたりすることがあります。テスト用のディレクトリでだけ使ってください。',
    PLACEHOLDER_UNKNOWN:
      'でプレースホルダー {{name}} が使われています。使えるのは {{allowed}} だけです。',
    PLACEHOLDER_MISSING:
      'には {{placeholders}} が必要です。ないと、誰がサインインしても同じエントリに一致します。',
    FILTER_SHAPE: 'は、かっこで囲んだ LDAP フィルターを1つ指定してください。',
    ATTRIBUTE_NAME: 'は属性名で指定してください。',
    IDENTIFIER_UNSUPPORTED:
      'は objectGUID または entryUUID で指定してください。DN や、objectSid などのバイナリ属性を含むほかの属性は、識別子として使えません。',
    LINK_ATTRIBUTES:
      'は username と email から選び、リストで指定してください。',
    PERMISSION_SETS: 'は権限セットのキーのリストで指定してください。',
    MAPPINGS: 'は { group, permissionSets } のリストで指定してください。',
    MAPPING_NOT_DN:
      'の{{index}}番目の項目は、グループを名前で指定しています。グループの完全な DN を指定するか、groups.matchByName を有効にしてください。',
    MAPPING_INVALID_DN: 'の{{index}}番目の項目は、正しい DN ではありません。',
    MATCH_BY_NAME:
      'が有効です。名前で指定すると、組織単位に関係なく同じ名前のグループすべてに一致します。完全な DN での指定をおすすめします。',
    REQUIRED: 'は、LDAP を有効にしている間は必須です。',
    SEARCH_BASE_REQUIRED:
      'は、LDAP を有効にしている間は必須です。userDnTemplate を設定している場合は不要です。',
    BIND_PASSWORD_REQUIRED:
      'は、bindDn を使う場合に必須です。LDAP_BIND_PASSWORD を設定してください。',
    NESTED_NEEDS_AD:
      'は Active Directory でだけ使えます。ほかのディレクトリには、ネストされたグループをたどる仕組みがありません。',
    CA_UNREADABLE:
      'は、PEM 形式のテキストでも読み取り可能なファイルでもありません。',
    AUTHORIZATION_MISSING:
      'で権限セットを割り当てるには、権限管理プラグインが必要です。プラグインを登録するか、この設定を削除してください。',
    ENDPOINT_MISSING:
      'は true ですが、auth.plugins に ldap(runtime) プラグインがありません。server/config/auth.ts の auth.plugins に、@nocobase/app-plugin-auth-ldap/server の ldap(runtime) を追加してください。',
    ENDPOINT_DUPLICATE:
      'は true ですが、auth.plugins に ldap(runtime) が2つ以上あります。',
    PERMISSION_SET_MISSING:
      'に、存在しない権限セットが指定されています：{{keys}}。作成するまで、この権限セットが割り当てられるユーザーはサインインできません。',
    LABEL: 'は、言語（{{locales}}）ごとに空でないテキストを指定してください。',
    ENDPOINT_FOREIGN:
      'を適用できません。auth.plugins の ldap(runtime) が、このアプリケーションの runtime で作成されていません。このアプリケーションの server/config/auth.ts で、defineAuthConfig({ defaults: (runtime) => … }) に渡される runtime を使って ldap(runtime) を作成してください。1つのインスタンスを複数のアプリケーションで共有しないでください。',
    ENDPOINT_NOT_SERVED:
      'を true にするには、このアプリケーション用に作成した ldap(runtime) が、認証サービスに1つだけ登録されている必要があります。server/config/auth.ts の auth.plugins に、@nocobase/app-plugin-auth-ldap/server の ldap(runtime) を追加してください。',
    PROVIDER_ID_RESERVED:
      'は、別のサインイン方法（{{method}}）のプロバイダー ID としてすでに使われているため、アカウントの連携が LDAP と混在してしまいます。ldap や ldap-corp など、LDAP 専用の ID を指定してください。',
    CLIENT_CERT_PAIR:
      'には tls.cert と tls.key の両方が必要です。クライアント証明書は秘密鍵と組み合わせて使います。',
    CLIENT_PASSPHRASE_WITHOUT_KEY:
      'は設定されていますが、tls.key が設定されていません。',
    CLIENT_CERT_UNREADABLE:
      'は、PEM 形式のテキストでも、証明書を含む読み取り可能なファイルでもありません。',
    CLIENT_KEY_UNREADABLE:
      'を秘密鍵として読み取れません。PEM 形式のテキストまたは秘密鍵を含むファイルか、パスフレーズ（tls.passphrase）が正しいかを確認してください。',
    CLIENT_KEY_MISMATCH:
      'は、tls.cert の証明書に対応する秘密鍵ではありません。',
  },
  diagnostics: {
    CONNECTION_REFUSED: 'サーバーが接続を拒否しました。',
    HOST_NOT_FOUND: 'ホスト名からアドレスを取得できませんでした。',
    HOST_UNREACHABLE: 'ホストに接続できません。',
    CONNECTION_CLOSED: 'サーバーが接続を切断しました。',
    TIMEOUT: 'サーバーが時間内に応答しませんでした。',
    TLS_FAILED:
      'TLS 接続を確立できませんでした。サーバー証明書が信頼されていないか、ホスト名と一致していません。',
    STARTTLS_FAILED:
      'StartTLS を開始できませんでした。サーバーが拒否したか、証明書が信頼されていないか、ホスト名と一致していません。',
    SERVICE_BIND_REFUSED:
      'ディレクトリにサービスアカウント（bindDn / bindPassword）でサインインできませんでした。',
    BIND_FAILED: 'バインドできませんでした（LDAP の結果：{{result}}）。',
    SEARCH_BASE_MISSING: 'ユーザーの検索ベースが存在しません。',
    SEARCH_FAILED: '検索できませんでした（LDAP の結果：{{result}}）。',
    GROUPS_FAILED:
      'ユーザーのグループを読み取れませんでした（LDAP の結果：{{result}}）。',
    CA_UNREADABLE: 'CA 証明書ファイルを読み取れません。',
    INSECURE_TRANSPORT:
      '{{index}}番目のサーバーは暗号化されていません。また、allowInsecureTransport も無効です。',
    NO_SERVER: '使えるサーバー URL が設定されていません。',
    DEADLINE_EXCEEDED: 'ディレクトリの処理が制限時間内に終わりませんでした。',
    LDAP_RESULT: 'サーバーからの応答：LDAP の結果 {{result}}。',
    UNKNOWN: 'ディレクトリを使えませんでした。',
    USER_NOT_FOUND: 'フィルターに一致するユーザーはいません。',
    USER_AMBIGUOUS:
      'フィルターに複数のユーザーが一致しています。1人だけに一致するように変更してください。',
    USER_DISABLED: 'このユーザーはディレクトリで無効になっています。',
    USER_NO_IDENTIFIER:
      'このユーザーには、使える {{attribute}} 識別子がありません。',
    USER_REFUSED: 'このユーザーはサインインできません。',
    NOT_REACHED: '実行していません。',
    RESOLVED: 'アドレスを取得しました。',
    PARTLY_RESOLVED:
      '一部のアドレスを取得しました。取得できなかったホスト：{{hosts}}。',
    CONNECTED: '{{url}} に接続しました。',
    CONNECTED_STARTTLS: '{{url}} に接続し、TLS を開始しました。',
    SERVICE_BOUND: 'サービスアカウントでサインインしました。',
    ANONYMOUS_BOUND: '匿名で接続しました。',
    NO_SEARCH_BASE:
      'ユーザーの検索ベースは設定されていません。ユーザーは DN テンプレートで直接バインドします。',
    SEARCH_BASE_READABLE: 'ユーザーの検索ベースを読み取れます。',
    USER_FOUND: '見つかりました：{{dn}}。',
    GROUPS_NOT_READ: 'グループは読み取りません。',
    GROUPS_COUNTED: 'グループ：{{count}}件。',
    GROUPS_INCOMPLETE:
      'ユーザーのグループをすべて読み取れませんでした。ディレクトリが一部だけを返したか、別のサーバーを参照するように応答しました。',
    GROUPS_USERNAME_MISSING:
      'グループの検索フィルターにはユーザーの {{attribute}} 属性が必要ですが、ディレクトリから返されませんでした。',
    DN_TEMPLATE_NOT_TESTED:
      'ユーザーは DN テンプレートで直接バインドします。ユーザー名を入力すると、対応するエントリを読み取って確認します。',
    DN_TEMPLATE_UNREADABLE:
      '次のエントリが存在しないか、ユーザーのパスワードがないと読み取れないため、ユーザーの検索とグループは確認していません：{{dn}}。',
    GROUPS_MAPPING_AMBIGUOUS:
      'グループ名「{{group}}」によるマッピングが、このユーザーの複数のグループに一致するため、サインインは拒否されます。完全な DN でマッピングしてください。',
    STRONGER_AUTH_REQUIRED:
      'この接続では、ディレクトリが単純バインドを拒否します（strongerAuthRequired）。ldaps:// または startTls を使ってください。LDAP 署名が必須のドメインコントローラーは、暗号化されていない LDAP での単純バインドを拒否します。',
    CLIENT_CERT_UNREADABLE:
      'クライアント証明書またはその秘密鍵（tls.cert、tls.key）を読み取れません。',
    CLIENT_CERT_REQUIRED:
      'TLS 接続の確立中にサーバーが接続を切断しました。サーバーがクライアント証明書を求めている可能性がありますが、設定されていません（tls.cert、tls.key）。',
    CLIENT_CERT_REJECTED:
      '提示したクライアント証明書をサーバーが受け付けませんでした。信頼する CA が発行したものではないか、期限切れか、失効しています。',
    CLIENT_CERT_MAYBE_REJECTED:
      'クライアント証明書を提示したあと、すべてのサーバーが理由を示さずに接続を切断しました。証明書が受け付けられなかった（信頼する CA が発行したものではない、期限切れ、または失効）か、ネットワークの接続が切れた可能性があります。',
  },
};

export default jaJP;
