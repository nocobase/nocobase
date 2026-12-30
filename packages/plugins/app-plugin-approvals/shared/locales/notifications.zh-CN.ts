import type notificationsEnUS from './notifications.en-US.js';

const notificationsZhCN: typeof notificationsEnUS = {
  noticeKinds: {
    contributor: '审批',
    category: '审批',
    todo: {
      name: '审批待办',
      trigger: '有审批等待你处理，或有任务需要指定处理人。',
    },
    cc: {
      name: '审批抄送',
      trigger: '有审批抄送给你。',
    },
    result: {
      name: '审批结果',
      trigger: '你提交的审批通过、拒绝、退回或被管理员终止。',
    },
    recipients: '处理人、抄送人或申请人；未匹配到处理人的任务发送给管理员。',
    businessRule: '每个任务或结果仅发送一次，由审批管理员选择发送渠道。',
    languagePolicy: '按每位接收人的首选语言发送。',
    variables: {
      title: '事件摘要',
      body: '通知正文',
    },
  },
  audit: {
    operations: {
      retryExternalSync: '重试审批的外部同步',
      executeAction: '执行扩展审批操作',
      terminate: '终止审批',
      handover: '交接审批待办',
      publish: '发布审批流程',
      createVersion: '新建审批版本',
      editVersion: '修改审批版本',
      deleteVersion: '删除审批版本',
      activate: '使用审批版本',
      rollback: '回滚审批流程',
      deleteFlow: '删除审批流程',
      settings: '修改审批流程的环境设置',
      copyVersion: '复制审批版本',
      versionEnv: '补充审批版本的人员',
      importPackages: '导入审批包',
    },
  },
};

export default notificationsZhCN;
