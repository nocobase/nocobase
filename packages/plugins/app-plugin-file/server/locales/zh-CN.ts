import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const zhCN: LocaleResource<typeof enUS> = {
  drivers: {
    fs: {
      label: '本地磁盘',
      description:
        '服务器上的一个目录。有多台服务器时，必须在它们之间共享该目录。',
      hint: '文件保存在 storage/uploads/{{name}}。',
    },
    s3: {
      label: 'S3 兼容存储',
      description: 'Amazon S3、MinIO、Cloudflare R2 以及其他兼容服务。',
      iamRole: '服务器 IAM 角色（默认凭证）',
      credentialsHelp:
        'IAM 角色适用于已绑定 IAM 角色的服务器，例如 AWS EC2、EKS。',
    },
    oss: {
      label: '阿里云 OSS',
      description: '阿里云的对象存储。',
      ramRole: 'ECS 服务器的 RAM 角色',
    },
    units: { ms: '毫秒' },
    fields: {
      accessKeys: '访问密钥',
      bucket: 'Bucket',
      accessKeyId: 'Access Key ID',
      supportsACL: '按文件设置访问权限（ACL）',
      supportsACLHelp: '如果 Bucket 或服务不接受 ACL，请关闭。',
      url: '公开访问地址',
      urlHelp: 'Web 服务器提供该目录的地址。留空时，文件通过应用下载。',
      region: '区域',
      regionHelp: '没有区域概念的兼容服务通常填写 us-east-1 或 auto。',
      endpoint: '端点',
      endpointHelp: '仅用于兼容服务。使用 Amazon S3 时请留空。',
      secretAccessKey: 'Secret Access Key',
      cdnUrl: '公开下载地址',
      cdnUrlHelp: 'Bucket 前的 CDN 或域名，用于公开文件的链接。',
      forcePathStyle: '路径形式的地址',
      forcePathStyleHelp:
        '关闭：https://bucket.s3.example.com/file；开启：https://s3.example.com/bucket/file（MinIO 等兼容服务通常需要开启）。',
      encryption: '服务端加密',
      encryptionHelp: '存储加密新文件时使用的方式。',
      credentials: '凭据',
      accessKeySecret: 'Access Key Secret',
      roleName: '角色名称',
      roleNameHelp: '留空时，自动查找服务器绑定的角色。',
      domain: '自定义域名',
      domainHelp: '绑定到 Bucket 的 HTTPS 域名。',
      internal: '使用内网',
      internalHelp: '仅适用于位于阿里云同一区域的服务器。',
      timeout: '请求超时',
    },
    errors: {
      ossRegion: '请使用 oss-<region> 形式。',
      httpsOrigin: '请输入不带路径的 https 地址。',
      publicAddress:
        '请输入不含用户名和密码的 http 或 https 地址，或以 / 开头的路径。',
      webAddress: '请输入不含用户名和密码的 http 或 https 地址。',
    },
  },
  disk: {
    visibility: '可见性',
    private: '私有：有权限才能下载',
    public: '公开：知道链接的任何人都能下载',
    maxFileSize: '单文件上限',
    megabytes: 'MB',
  },
  errors: {
    required: '请输入内容。',
    type: '该值无效。',
    option: '请从选项中选择。',
    min: '请输入不小于 {{min}} 的值。',
    max: '请输入不大于 {{max}} 的值。',
    immutable: '磁盘创建后不能更改此项。',
    addressChanged: '地址已修改，请重新填写密钥。',
    deployment: '该值由部署配置设定，只能在那里更改。',
    builtin: '该存储为系统内置，只能修改单文件上限。',
  },
};

export default zhCN;
