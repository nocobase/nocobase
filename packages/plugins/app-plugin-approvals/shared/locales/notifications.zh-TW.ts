import type notificationsEnUS from './notifications.en-US.js';

const notificationsZhTW: typeof notificationsEnUS = {
  noticeKinds: {
    contributor: '審批',
    category: '審批',
    todo: {
      name: '審批待辦',
      trigger: '有審批等你處理、有人催辦，或有任務需要指定處理人。',
    },
    cc: {
      name: '審批副本',
      trigger: '有審批副本給你。',
    },
    result: {
      name: '審批結果',
      trigger: '你提交的審批通過、駁回、退回或由管理員終止。',
    },
    recipients: '處理人、副本收件人或申請人；找不到處理人的任務發給管理員。',
    businessRule: '每個任務或結果只傳送一次，由簽核管理員選擇傳送管道。',
    languagePolicy: '依每位接收者的偏好語言傳送。',
    variables: {
      title: '發生了什麼',
      body: '通知內文',
    },
  },
  audit: {
    operations: {
      retryExternalSync: '重試審批的外部同步',
      executeAction: '執行擴充審批操作',
      terminate: '終止審批',
      handover: '按人交接審批任務',
      publish: '發佈審批流程',
      createVersion: '新增審批版本',
      editVersion: '修改審批版本',
      deleteVersion: '刪除審批版本',
      activate: '使用審批版本',
      rollback: '回滾審批流程',
      deleteFlow: '刪除審批流程',
      settings: '修改審批流程的環境設定',
      versionEnv: '補充審批版本的人員',
      importPackages: '匯入審批包',
    },
  },
};

export default notificationsZhTW;
