import type { LocaleResource } from '@nocobase/i18n';

import type notificationsEnUS from './notifications.en-US.js';

const notificationsZhTW: LocaleResource<typeof notificationsEnUS> = {
  noticeKinds: {
    contributor: '簽核',
    category: '簽核',
    todo: {
      name: '簽核待辦',
      trigger: '有簽核等待您處理，或有任務需要指定處理人。',
    },
    cc: {
      name: '簽核副本',
      trigger: '有簽核以副本傳送給您。',
    },
    result: {
      name: '簽核結果',
      trigger: '您的簽核單已核准、駁回、退回或終止。',
    },
    recipients: '處理人、副本收件者或申請人；找不到處理人的任務則通知管理員。',
    businessRule: '每項任務或結果只會透過簽核管理員選擇的管道傳送一次。',
    languagePolicy: '依每位收件者的偏好語言傳送。',
    variables: {
      title: '事件摘要',
      body: '通知內文',
    },
  },
  audit: {
    operations: {
      executeAction: '執行自訂簽核操作',
      terminate: '終止簽核',
      handover: '交接簽核任務',
      publish: '發布簽核流程',
      createVersion: '建立簽核版本',
      editVersion: '編輯簽核版本',
      deleteVersion: '刪除簽核版本',
      activate: '使用簽核版本',
      rollback: '回復簽核流程',
      deleteFlow: '刪除簽核流程',
      settings: '變更簽核流程的設定',
      copyVersion: '複製簽核版本',
      versionEnv: '設定簽核版本的人員',
      importPackages: '匯入簽核套件',
      retryExternalSync: '重試簽核的外部同步',
    },
  },
};

export default notificationsZhTW;
