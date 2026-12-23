import type { LocaleResource } from '@nocobase/i18n';

import type notificationsEnUS from './notifications.en-US.js';

const notificationsZhTW: LocaleResource<typeof notificationsEnUS> = {
  noticeKinds: {
    contributor: '審批',
    category: '審批',
    todo: {
      name: '審批待辦',
      trigger: '有審批等待您處理，或有任務需要指定處理人。',
    },
    cc: {
      name: '審批副本',
      trigger: '有審批以副本傳送給您。',
    },
    result: {
      name: '審批結果',
      trigger: '您的審批申請已通過、拒絕、退回或終止。',
    },
    recipients: '處理人、副本收件者或申請人；找不到處理人的任務則通知管理員。',
    businessRule: '每項任務或結果只會透過審批管理員選擇的管道傳送一次。',
    languagePolicy: '依每位收件者的偏好語言傳送。',
    variables: {
      title: '事件摘要',
      body: '通知內文',
    },
  },
  audit: {
    operations: {
      executeAction: '執行自訂審批操作',
      terminate: '終止審批',
      handover: '交接審批任務',
      publish: '發布審批流程',
      createVersion: '建立審批版本',
      editVersion: '編輯審批版本',
      deleteVersion: '刪除審批版本',
      activate: '使用審批版本',
      rollback: '回復審批流程',
      deleteFlow: '刪除審批流程',
      settings: '變更審批流程的設定',
      versionEnv: '設定審批版本的人員',
      importPackages: '匯入審批套件',
      retryExternalSync: '重試審批的外部同步',
    },
  },
};

export default notificationsZhTW;
