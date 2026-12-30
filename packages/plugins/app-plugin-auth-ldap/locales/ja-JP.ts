import type { AuthLdapServerResource } from './en-US.js';

const jaJP: AuthLdapServerResource = {
  type: 'LDAP / Active Directory',
  fields: {
    label: 'サインインページでの名前',
    labelHint: '空のときは認証方法の名前が表示されます。',
    directoryType: 'ディレクトリの種類',
    url: 'サーバー',
    userSearch_base: 'ユーザー検索ベース',
    bindDn: 'サービスアカウントの DN',
    bindPassword: 'サービスアカウントのパスワード',
    tls_ca: 'CA 証明書',
    attributes_id: '外部 ID の属性',
    userSearch_filter: 'ユーザー検索フィルター',
    attributes_username: 'ユーザー名の属性',
    attributes_email: 'メールアドレスの属性',
    attributes_name: '氏名の属性',
    users_autoCreate: '初回サインイン時にユーザーを作成',
    users_linkExistingBy: '既存ユーザーの自動連携',
    users_syncName: 'サインイン時に氏名を更新',
    users_syncEmail: 'サインイン時にメールアドレスを更新',
    users_defaultPermissionSets: '新しいユーザーの権限セット',
    baseDn: 'ベース DN',
    baseDnHint: 'この場所の下にあるものだけを同期します。',
    userFilter: 'ユーザーフィルター',
    userFilterHint:
      '同期するユーザーを絞り込む LDAP フィルターです。Active Directory で独自のフィルターを使う場合は、コンピューターアカウントを除外してください。',
  },
  problems: {
    hiddenSet:
      '保存済みの権限セットの一部をここに表示できません。それを外してから、権限セットを選び直してください。',
    url: '{{label}}は、ホストと任意のポートだけを含む ldap:// または ldaps:// のアドレスで、10 件以内にしてください。',
    ca: '{{label}}には PEM 証明書の内容を入力してください。',
    filter:
      '{{label}}は、括弧で囲まれ、ユーザー名のプレースホルダーを含む 1 つのフィルターにしてください。',
    attribute: '{{label}}にはディレクトリの属性名を入力してください。',
    baseDn:
      '{{label}}には DC=example,DC=com のような識別名を入力してください。',
    userFilter:
      '{{label}}には、括弧で囲んだ有効な LDAP フィルターを 1 つ、ユーザー名のプレースホルダーなしで入力してください。',
  },
  syncErrors: {
    authenticatorInvalid:
      '認証器の設定を使用できません。「認証」ページで確認してください。',
    connectionInvalid:
      '接続設定を使用できません。ソースの設定で確認してください。',
    baseDnMissing: 'ソースの設定でベース DN を入力してください。',
    userFilterMissing: 'ソースの設定でユーザーフィルターを入力してください。',
    baseDnNotFound:
      'ベース DN が存在しないか、別のサーバーにあるか、サービスアカウントから参照できません。',
    userFilterRefused: 'ディレクトリがこのユーザーフィルターを受け付けません。',
    accessDenied:
      'サービスアカウントにはベース DN を読み取る権限がありません。アカウントと権限を確認してください。',
    tooManyUsers:
      '該当するユーザーが 10,000 人を超えています。ベース DN またはユーザーフィルターを分けて、複数のソースに分割してください。',
    tooManyUnits:
      'ベース DN の下に組織単位が 2,500 を超えてあります。ベース DN を分けて、複数のソースに分割してください。',
    serverLimit:
      'サーバーが返す件数を制限しているため、すべてを読み取れませんでした。サービスアカウントに対するサーバーの上限を引き上げてください。',
    interrupted:
      'ディレクトリの読み取りが途中で中断されました。しばらくしてからもう一度お試しください。',
    unitWithoutId:
      '使用できる外部 ID がない組織単位があります。外部 ID 属性とサービスアカウントの権限を確認してください。',
  },
  testFailures: {
    SERVICE_BIND_REFUSED:
      'ディレクトリがサービスアカウントを拒否しました。DN とパスワードを確認してください。',
    BIND_FAILED: 'ディレクトリがサービスアカウントを確認できませんでした。',
    SEARCH_FAILED: 'ディレクトリがユーザー検索ベースを検索できませんでした。',
    LDAP_RESULT: 'ディレクトリがエラーを返しました。',
    PERMISSION_SET_MISSING:
      '新しいユーザーの権限セットに削除済みのものがあり、アカウントのない人はサインインできません。選び直してください。',
    RATE_LIMITED:
      '接続テストの回数が多すぎます。1 分後にもう一度お試しください。',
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
