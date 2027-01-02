import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const zhTW: LocaleResource<typeof enUS> = {
  drivers: {
    fs: {
      label: '本機磁碟',
      description:
        '伺服器上的一個目錄。有多台伺服器時，必須在它們之間共用該目錄。',
      hint: '檔案儲存在 storage/uploads/{{name}}。',
    },
    s3: {
      label: 'S3 相容儲存',
      description: 'Amazon S3、MinIO、Cloudflare R2 以及其他相容服務。',
      iamRole: '伺服器 IAM 角色（預設憑證）',
      credentialsHelp:
        'IAM 角色適用於已繫結 IAM 角色的伺服器，例如 AWS EC2、EKS。',
    },
    oss: {
      label: '阿里雲 OSS',
      description: '阿里雲的物件儲存。',
      ramRole: 'ECS 伺服器的 RAM 角色',
    },
    units: { ms: '毫秒' },
    fields: {
      accessKeys: '存取金鑰',
      bucket: 'Bucket',
      accessKeyId: 'Access Key ID',
      supportsACL: '依檔案設定存取權限（ACL）',
      supportsACLHelp: '如果 Bucket 或服務不接受 ACL，請關閉。',
      url: '公開存取位址',
      urlHelp: 'Web 伺服器提供該目錄的位址。留空時，檔案透過應用程式下載。',
      region: '區域',
      regionHelp: '沒有區域概念的相容服務通常填寫 us-east-1 或 auto。',
      endpoint: '端點',
      endpointHelp: '僅用於相容服務。使用 Amazon S3 時請留空。',
      secretAccessKey: 'Secret Access Key',
      cdnUrl: '公開下載位址',
      cdnUrlHelp: 'Bucket 前的 CDN 或網域，用於公開檔案的連結。',
      forcePathStyle: '路徑形式的位址',
      forcePathStyleHelp:
        '關閉：https://bucket.s3.example.com/file；開啟：https://s3.example.com/bucket/file（MinIO 等相容服務通常需要開啟）。',
      encryption: '伺服器端加密',
      encryptionHelp: '儲存空間加密新檔案時使用的方式。',
      credentials: '憑證',
      accessKeySecret: 'Access Key Secret',
      roleName: '角色名稱',
      roleNameHelp: '留空時，自動查找伺服器繫結的角色。',
      domain: '自訂網域',
      domainHelp: '繫結到 Bucket 的 HTTPS 網域。',
      internal: '使用內部網路',
      internalHelp: '僅適用於位於阿里雲同一區域的伺服器。',
      timeout: '請求逾時',
    },
    errors: {
      ossRegion: '請使用 oss-<region> 形式。',
      httpsOrigin: '請輸入不含路徑的 https 位址。',
      publicAddress:
        '請輸入不含使用者名稱和密碼的 http 或 https 位址，或以 / 開頭的路徑。',
      webAddress: '請輸入不含使用者名稱和密碼的 http 或 https 位址。',
    },
  },
  disk: {
    visibility: '可見性',
    private: '私有：有權限才能下載',
    public: '公開：知道連結的任何人都能下載',
    maxFileSize: '單檔上限',
    megabytes: 'MB',
  },
  errors: {
    required: '請輸入內容。',
    type: '此值無效。',
    option: '請從選項中選擇。',
    min: '請輸入不小於 {{min}} 的值。',
    max: '請輸入不大於 {{max}} 的值。',
    immutable: '磁碟建立後不能變更此項。',
    addressChanged: '地址已修改，請重新填寫金鑰。',
    deployment: '此值由部署設定決定，只能在該處變更。',
    builtin: '此儲存空間為系統內建，只能變更單檔上限。',
  },
};

export default zhTW;
