export default {
  listFeedback: {
    clear: 'Clear filters',
    loading: 'Loading',
    refreshFailed: 'Refresh failed; showing previous data',
    retry: 'Retry',
    retrying: 'Retrying…',
    signIn: 'Sign in',
    empty: 'No data yet',
    noResults: 'No results',
    forbidden: 'Access denied',
    unauthenticated: 'Session expired',
    failed: 'Unable to load list',
  },
  pendingFeedback: {
    longWait: 'This is taking longer than usual. You can keep waiting.',
    working: 'Working…',
  },
  status: {
    loading: 'Loading',
    refreshing: 'Refreshing',
  },
  storage: {
    title: 'File storage',
    navDescription:
      'Where uploaded files are stored, and which features store them',
    description: 'View storage settings and the features that use each disk.',
    checkAction: 'Check storage',
    refresh: 'Refresh',
    refreshing: 'Refreshing…',
    refreshErrors: {
      failed: 'Refresh failed. Showing the last loaded data.',
      forbidden:
        'You no longer have permission to view file storage. Showing the last loaded data.',
      unauthenticated:
        'Your session has expired. Sign in again to refresh. Showing the last loaded data.',
    },
    justNow: 'just now',
    back: 'Back to file storage',
    emptyDisks:
      'No disk is configured. Add one under `drive.disks` in `config.yml` and redeploy.',
    tabs: { disks: 'Storage', usages: 'Features' },
    hints: {
      title_one: '{{count}} notice',
      title_other: '{{count}} notices',
      incomplete:
        'Disk {{disk}} is not fully configured ({{problems}}): it does no harm while unused, and fails when chosen.',
    },
    columns: {
      name: 'Name',
      type: 'Type · location',
      visibility: 'Visibility',
      maxFileSize: 'Max file size',
      usages: 'Features',
      status: 'Status',
      feature: 'Feature',
      collection: 'File table',
      disk: 'Stored on',
      download: 'Download',
      files: 'Files',
      setting: 'Setting',
      value: 'Current value',
      source: 'Source',
      actions: 'Actions',
    },
    default: 'Default',
    usageCount_one: '{{count}} feature',
    usageCount_other: '{{count}} features',
    drivers: {
      fs: 'Local disk',
      s3: 'S3-compatible storage',
      oss: 'Alibaba Cloud OSS',
      custom: 'Custom driver',
    },
    location: {
      inApp: '{{path}} (in the application directory)',
      outsideApp: 'Outside the application directory',
      bucketMissing: 'bucket not set',
      endpoint: 'endpoint {{host}}',
      domain: 'domain {{host}}',
      unknown: 'Set in code',
    },
    visibility: {
      private: 'Private',
      public: 'Public',
      privateLong: 'Private: downloaded only through the application',
      publicLong: 'Public: anyone with the URL can download',
      unknown: 'Decided by the driver',
    },
    urls: {
      application: 'Served by the application (stream)',
      public: 'Public URL',
      signed: 'Signed URL that expires',
    },
    status: {
      ok: 'Read and write OK',
      failed: 'Check failed',
      incomplete: 'Not fully configured',
      unchecked: 'Not checked',
      checkedAgo: 'Checked {{time}}',
    },
    problems: {
      LOCATION_MISSING: 'location is empty',
      BUCKET_MISSING: 'bucket is empty',
      REGION_MISSING: 'region is empty',
      CREDENTIALS_MISSING: 'credentials are missing',
      REGION_INVALID: 'region must look like oss-<region>',
      CREDENTIALS_INVALID: 'credentials mix two sources or are invalid',
      SETTINGS_INVALID: 'timeout or domain is invalid',
      NOT_LOADED: 'not loaded by the application',
    },
    sources: {
      code: 'Code',
      config: 'Configuration',
      default: 'Default value',
    },
    settings: {
      driver: 'Type',
      location: 'Location',
      visibility: 'Visibility',
      maxFileSize: 'Max file size',
      urls: 'Download links',
    },
    backToList: 'File storage',
    defaultSubtitle: 'New uploads are stored here by default.',
    notDefaultSubtitle: 'Used only by the features that name it.',
    notFound: 'Disk {{disk}} is not configured.',
    howToChange: 'How to change',
    howToChangeNote:
      'Alibaba Cloud OSS (`oss`) and custom drivers are supported too. Redeploy after the change, and raise the reverse proxy’s request body limit to at least the max file size.',
    snippet: {
      copy: 'Copy',
      copied: 'Copied',
      copyFailed: 'Could not copy',
      default: 'new uploads go here; existing files are not moved',
      location: 'a directory, relative to the application directory',
      endpoint: 'only for an S3-compatible service',
      ossRegion: 'always oss-<region>',
      ossDomain: 'optional custom HTTPS domain',
      custom: "this disk's driver is defined in code",
      maxFileSize: 'largest file allowed, in MB',
      s3Credentials:
        "leave out to use the AWS SDK's default chain, such as an IAM role",
      ossCredentials:
        'or provider: aliyun-ecs-ram-role instead of the keys, never both',
    },
    check: {
      title: 'Check',
      run: 'Check',
      rerun: 'Check again',
      all: 'Check all disks',
      allRunning: 'Checking disks…',
      runDisk: 'Check {{disk}}',
      announce: '{{disk}}: {{result}}',
      announceAll:
        'All disks checked. OK: {{ok}}. Failed or not run: {{failed}}.',
      leftBehind:
        'The temporary file {{key}} is still on the disk. Remove it by hand.',
      stepStatus: {
        passed: 'Passed',
        failed: 'Failed',
        skipped: 'Skipped',
      },
      running: 'Checking…',
      failed: 'The check could not be run.',
      never:
        'This disk has not been checked on this instance since it started.',
      scope:
        'Only a temporary file in the disk’s `nocobase-check/` directory is written, read and deleted; business files are not touched. With several instances, only this instance is checked.',
      steps: {
        write: 'Write a temporary file',
        read: 'Read it back and compare',
        url: 'Create a download link',
        delete: 'Delete the temporary file',
      },
      details: {
        bytes: '{{bytes}} bytes match',
        APPLICATION: 'Served through the application',
        PUBLIC: 'Public URL created',
        SIGNED: 'Signed URL created',
        deleted: 'Deleted',
        skipped: 'Skipped',
      },
      reasons: {
        CONFIG_INCOMPLETE: 'Configuration incomplete: {{detail}}',
        DISK_UNAVAILABLE: 'The disk could not be opened',
        WRITE_FAILED: 'Writing failed',
        READ_FAILED: 'Reading failed',
        CONTENT_MISMATCH: 'The content read back differs',
        URL_FAILED: 'No link could be created',
        DELETE_FAILED: 'Deleting failed',
        unknown: 'Failed',
      },
    },
    usedBy: 'Features using this disk',
    noUsagesOnDisk: 'No feature stores files on this disk.',
    download: {
      authenticated: 'Sign-in and permission',
      public: 'Public link',
    },
    diskDefault: 'Default ({{disk}})',
    diskConfig: '{{path}} → {{disk}}',
    diskConfigDefault: '{{path}} → Default ({{disk}})',
    plugin: '{{plugin}} plugin',
    application: 'Application',
    filesValue_one: '{{files}} file · {{size}}',
    filesValue_other: '{{files}} files · {{size}}',
    filesUnavailable: 'Could not be counted',
    empty: {
      title: 'No feature stores files yet',
      description:
        'File tables are created by plugins or application code. Once a plugin with attachments is installed (such as projects, knowledge bases or agents), it appears here without further setup.',
      defaultDisk:
        'Storage settings still apply: file tables added later store files on {{disk}} by default.',
    },
    notes: {
      changeDefault: 'Changing the default disk only affects new uploads.',
      deleteRecords:
        'Deleting a record does not delete its file from the disk.',
      publicLinks:
        'A public link can be opened by anyone who knows it, without signing in. Sensitive files should be served through the plugin’s own authenticated routes.',
      noBrowser:
        'There is no global file browser: files belong to their features and are viewed under each feature’s permissions.',
      readOnly:
        'Features are declared by plugin or application code (file table, disk, download method). This list is read-only; file tables cannot be created here.',
    },
  },
  'files.ooxmlLoadFailed': 'Unable to render this Office Open XML file.',
  'files.ooxmlLoadTimedOut':
    'The preview did not finish loading within {{minutes}} minutes.',
  'files.previewRequestFailed': 'Preview request failed ({{status}}).',
  uploadFailed: 'File upload failed.',
  fileLimitReached: 'The maximum number of files has been reached.',
  fileTooLarge: 'File exceeds the maximum size.',
  fileTypeNotAllowed: 'File type is not allowed.',
  removalFailed: 'File removal failed.',
  urlNotAllowed: 'File URL is not allowed.',
  downloadFailed: 'File download failed.',
  invalidUrl: 'File URL is missing or not allowed.',
  pdfPreviewFailed: 'Unable to load the PDF preview.',
  pdfPreviewMarkup: 'The file URL returned HTML or XML instead of a PDF.',
  previewFailed: 'Unable to load the file preview.',
  'files.empty': 'No files.',
  'files.preview': 'Preview',
  'files.download': 'Download',
  'files.remove': 'Remove',
  'files.chooseMany': 'Choose files',
  'files.chooseOne': 'Choose file',
  'files.retry': 'Retry',
  'files.done': 'Done',
  'files.uploading': 'Uploading',
  'files.failed': 'Failed',
  'files.pending': 'Pending',
  'files.previous': 'Previous file',
  'files.next': 'Next file',
  'files.loadingPreview': 'Loading preview...',
  'files.downloadFile': 'Download file',
  'files.previewUnavailable': 'Preview is unavailable for this file type.',
  'files.imageFailed':
    'This image could not be displayed. It may be corrupted or in an unsupported format.',
  'files.officeFailed': 'Office Online could not load this file.',
  'files.officeUrl':
    'Office Online requires an internet-accessible absolute file URL.',
  'files.cancelFile': 'Cancel {{filename}}',
  'files.status.uploading': 'Uploading',
  'files.status.pending': 'Pending',
  'files.status.error': 'Failed',
  configForms: {
    section: {
      title: 'File storage',
      description:
        'Disks files are stored on, and the default disk for new uploads',
      disks: 'Storage disks',
    },
    links: {
      configure: 'Configure disks',
    },
    setDefault: 'Set as default',
    check: {
      run: 'Test connection',
      pending:
        'This disk is not running yet. Test it after the restart that applies it.',
      pendingNote:
        'Disks waiting for a restart can be tested once the restart applies them.',
    },
    variants: {
      fs: {
        title: 'Local disk',
        description: 'A directory on the application server',
        hint: 'A disk added here stores files under storage/uploads/: give its location as a relative path such as storage/uploads/archive. Other directories can only be set in config.yml.',
      },
      s3: {
        title: 'Amazon S3 or compatible',
        description:
          'Amazon S3, MinIO, Cloudflare R2 and other S3-compatible services',
        hint: 'Leave the access keys empty to use the AWS SDK default credential chain, such as the server’s IAM role. Set the endpoint only for an S3-compatible service.',
      },
      oss: {
        title: 'Alibaba Cloud OSS',
        description: 'Alibaba Cloud Object Storage Service',
        hint: 'Use an AccessKey pair, or set the credential provider to aliyun-ecs-ram-role to use the ECS instance’s RAM role, never both. The region always looks like oss-<region>, such as oss-cn-hangzhou.',
      },
    },
    fields: {
      default: {
        title: 'Default disk',
        description:
          'Where new uploads are stored; existing files are not moved.',
      },
      visibility: {
        title: 'Visibility',
        description:
          'private: downloads need sign-in and permission. public: files get public links.',
      },
      maxFileSizeMb: {
        title: 'Max file size (MB)',
        description: 'The largest file accepted on this disk.',
      },
      location: {
        title: 'Location',
        description:
          'A relative path under storage/uploads/, such as storage/uploads/archive.',
      },
      url: {
        title: 'Public URL',
        description:
          'Where public files are served from, when a web server serves this directory.',
      },
      bucket: {
        title: 'Bucket',
      },
      region: {
        title: 'Region',
        description: 'Such as us-east-1.',
      },
      ossRegion: {
        title: 'Region',
        description: 'Always oss-<region>, such as oss-cn-hangzhou.',
      },
      accessKeyId: {
        title: 'Access key ID',
      },
      secretAccessKey: {
        title: 'Secret access key',
        description:
          'Stored encrypted. Leave both keys empty to use an IAM role.',
      },
      accessKeySecret: {
        title: 'AccessKey secret',
        description:
          'Stored encrypted. Leave both keys empty when using an ECS RAM role.',
      },
      endpoint: {
        title: 'Endpoint',
        description:
          'Only for an S3-compatible service, such as https://minio.example.com.',
      },
      cdnUrl: {
        title: 'CDN URL',
        description: 'A CDN in front of the bucket, used for public links.',
      },
      forcePathStyle: {
        title: 'Path-style URLs',
        description: 'Needed by some S3-compatible services, such as MinIO.',
      },
      domain: {
        title: 'Custom domain',
        description: 'An optional custom HTTPS domain bound to the bucket.',
      },
      internal: {
        title: 'Internal network',
        description:
          'Reach OSS over the Alibaba Cloud internal network from ECS in the same region.',
      },
      credentialsProvider: {
        title: 'Credential provider',
        description:
          'aliyun-ecs-ram-role uses the ECS instance’s RAM role instead of an AccessKey.',
      },
      roleName: {
        title: 'RAM role name',
        description:
          'The ECS RAM role to use; empty uses the role attached to the instance.',
      },
    },
  },
};
