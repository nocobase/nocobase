import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const jaJP: LocaleResource<typeof enUS> = {
  drivers: {
    fs: {
      label: 'ローカルディスク',
      description:
        'サーバー上のディレクトリです。サーバーが複数ある場合は、すべてのサーバーで共有する必要があります。',
      hint: 'ファイルは storage/uploads/{{name}} に保存されます。',
    },
    s3: {
      label: 'S3 互換ストレージ',
      description: 'Amazon S3、MinIO、Cloudflare R2、その他の互換サービス。',
      iamRole: 'サーバーの IAM ロール（既定の認証情報）',
      credentialsHelp:
        'IAM ロールは、AWS EC2 や EKS など、IAM ロールが割り当てられたサーバーで選択します。',
    },
    oss: {
      label: 'Alibaba Cloud OSS',
      description: 'Alibaba Cloud のオブジェクトストレージです。',
      ramRole: 'ECS サーバーの RAM ロール',
    },
    units: { ms: 'ミリ秒' },
    fields: {
      accessKeys: 'アクセスキー',
      bucket: 'バケット',
      accessKeyId: 'アクセスキー ID',
      supportsACL: 'ファイルごとにアクセス権を設定（ACL）',
      supportsACLHelp: 'ACL を受け付けないバケットやサービスではオフにします。',
      url: '公開アドレス',
      urlHelp:
        'Web サーバーがこのディレクトリを配信するアドレスです。空欄の場合、ファイルはアプリケーション経由でダウンロードされます。',
      region: 'リージョン',
      regionHelp:
        'リージョンのない互換サービスでは、通常 us-east-1 または auto を指定します。',
      endpoint: 'エンドポイント',
      endpointHelp:
        '互換サービスでのみ指定します。Amazon S3 では空欄にします。',
      secretAccessKey: 'シークレットアクセスキー',
      cdnUrl: '公開ダウンロードアドレス',
      cdnUrlHelp:
        'バケットの前段にある CDN またはドメインです。公開ファイルのリンクに使用されます。',
      forcePathStyle: 'パス形式のアドレス',
      forcePathStyleHelp:
        'オフ：https://bucket.s3.example.com/file、オン：https://s3.example.com/bucket/file（MinIO などの互換サービスでは通常オンにします）。',
      encryption: 'サーバー側の暗号化',
      encryptionHelp: 'ストレージが新しいファイルを暗号化する方式です。',
      credentials: '認証情報',
      accessKeySecret: 'アクセスキーシークレット',
      roleName: 'ロール名',
      roleNameHelp:
        '空欄の場合、サーバーに割り当てられたロールを自動で取得します。',
      domain: 'カスタムドメイン',
      domainHelp: 'バケットに紐付けた HTTPS ドメインです。',
      internal: '内部ネットワークを使用',
      internalHelp:
        'Alibaba Cloud の同じリージョンにあるサーバーでのみ使用できます。',
      timeout: 'リクエストのタイムアウト',
    },
    errors: {
      ossRegion: 'oss-<region> の形式で入力してください。',
      httpsOrigin: 'パスを含まない https アドレスを入力してください。',
      publicAddress:
        'ユーザー名とパスワードを含まない http または https アドレス、または / で始まるパスを入力してください。',
      webAddress:
        'ユーザー名とパスワードを含まない http または https アドレスを入力してください。',
    },
  },
  disk: {
    visibility: '公開範囲',
    private: '非公開：権限のある人だけがダウンロードできます',
    public: '公開：リンクを知っている人は誰でもダウンロードできます',
    maxFileSize: 'ファイルサイズ上限',
    megabytes: 'MB',
  },
  errors: {
    required: '値を入力してください。',
    type: 'この値は無効です。',
    option: '選択肢から選んでください。',
    min: '{{min}} 以上の値を入力してください。',
    max: '{{max}} 以下の値を入力してください。',
    immutable: 'ディスクの作成後は変更できません。',
    addressChanged: 'アドレスが変更されました。キーを再入力してください。',
    deployment:
      'この値はデプロイ設定で指定されているため、そちらでのみ変更できます。',
    builtin:
      '組み込みのストレージのため、変更できるのはファイルサイズ上限だけです。',
  },
};

export default jaJP;
