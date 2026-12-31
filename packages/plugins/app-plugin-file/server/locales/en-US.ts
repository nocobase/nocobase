const enUS = {
  drivers: {
    fs: {
      label: 'Local disk',
      description:
        'A directory on the server. With several servers, it must be shared between them.',
      hint: 'Files are stored in storage/uploads/{{name}}.',
    },
    s3: {
      label: 'S3-compatible storage',
      description:
        'Amazon S3, MinIO, Cloudflare R2 and other compatible services.',
      iamRole: 'IAM role of the server (default credentials)',
      credentialsHelp:
        'Choose the IAM role for a server that has one attached, such as on AWS EC2 or EKS.',
    },
    oss: {
      label: 'Alibaba Cloud OSS',
      description: 'Object storage of Alibaba Cloud.',
      ramRole: 'RAM role of the ECS server',
    },
    units: { ms: 'ms' },
    fields: {
      accessKeys: 'Access keys',
      bucket: 'Bucket',
      accessKeyId: 'Access key ID',
      supportsACL: 'Set access per file (ACL)',
      supportsACLHelp: 'Turn off for a bucket or service that refuses ACLs.',
      url: 'Public address',
      urlHelp:
        'Where a web server serves this directory. Left empty, files are downloaded through the application.',
      region: 'Region',
      regionHelp:
        'A compatible service without regions usually takes us-east-1 or auto.',
      endpoint: 'Endpoint',
      endpointHelp: 'Only for a compatible service. Leave empty for Amazon S3.',
      secretAccessKey: 'Secret access key',
      cdnUrl: 'Public download address',
      cdnUrlHelp:
        'A CDN or domain in front of the bucket, used for links to public files.',
      forcePathStyle: 'Path-style addresses',
      forcePathStyleHelp:
        'Off: https://bucket.s3.example.com/file. On: https://s3.example.com/bucket/file (usually needed for MinIO).',
      encryption: 'Server-side encryption',
      encryptionHelp: 'The method the storage encrypts new files with.',
      credentials: 'Credentials',
      accessKeySecret: 'Access key secret',
      roleName: 'Role name',
      roleNameHelp: 'Left empty, the role attached to the server is looked up.',
      domain: 'Custom domain',
      domainHelp: 'An HTTPS domain bound to the bucket.',
      internal: 'Use the internal network',
      internalHelp: 'Only for a server in the same region of Alibaba Cloud.',
      timeout: 'Request timeout',
    },
    errors: {
      ossRegion: 'Use the form oss-<region>.',
      httpsOrigin: 'Enter an https address without a path.',
      publicAddress:
        'Enter an http or https address without a user name or password, or a path starting with /.',
      webAddress:
        'Enter an http or https address without a user name or password.',
    },
  },
  disk: {
    visibility: 'Visibility',
    private: 'Private: downloaded with permission',
    public: 'Public: anyone with the link can download',
    maxFileSize: 'Maximum size per file',
    megabytes: 'MB',
  },
  errors: {
    required: 'Enter a value.',
    type: 'This value is not valid.',
    option: 'Choose one of the options.',
    min: 'Enter {{min}} or more.',
    max: 'Enter {{max}} or less.',
    immutable: 'This cannot change once the disk exists.',
    addressChanged: 'The address changed. Re-enter this value.',
    deployment: 'The deployment sets this value, so it can only change there.',
    builtin:
      'This storage is built in, so only its maximum size per file can change.',
  },
};

export default enUS;
