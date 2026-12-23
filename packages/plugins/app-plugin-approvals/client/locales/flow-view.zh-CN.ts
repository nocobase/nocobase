import type admin from './admin.en-US.js';

const flowView: (typeof admin)['flowView'] = {
  diagram: {
    label: '流程图',
    zoom: '缩放',
    zoomIn: '放大',
    zoomOut: '缩小',
    zoomReset: '重置缩放',
    fit: '适应',
    applicant: '申请人',
    initiators: '可发起：',
    ccTo: '抄送给',
    approvers: '审批人',
    handlers: '办理人',
    end: '结束',
    emptyBranch: '此分支无处理节点',
    priority: '优先级 {{n}}',
    fallback: '默认分支',
    fallbackSummary: '未命中其他条件',
  },
  nodeTypes: {
    start: '发起',
    approve: '审批',
    handle: '办理',
    branch: '条件分支',
    cc: '抄送',
  },
  people: {
    allUsers: '所有用户',
    missing: '尚未指定人员',
    roleEmpty: '角色下没有成员',
    rolesCount_one: '{{count}} 个角色',
    rolesCount_other: '{{count}} 个角色',
    usersCount_one: '{{count}} 位用户',
    usersCount_other: '{{count}} 位用户',
    role: '角色「{{role}}」',
    specific: '指定：{{names}}',
    applicant: '申请人',
    subject: '发起人',
    andMore_one: '{{names}}及另外 {{count}} 人',
    andMore_other: '{{names}}及另外 {{count}} 人',
    separator: '、',
  },
  modes: {
    any: '或签',
    all: '会签',
    seq: '顺序会签',
  },
  tags: {
    draft: '可存草稿',
    return: '可退回',
  },
  details: {
    branches: '分支',
    condition: '条件',
    steps_one: '{{count}} 个节点',
    steps_other: '{{count}} 个节点',
    noSteps: '无节点',
  },
  fields: {
    empty: '此版本没有表单字段。',
  },
  notifications: {
    title: '通知',
    description: '在什么情况下通知谁，以及应用已配置时通过哪些渠道发送。',
    event: '事件',
    recipients: '接收人',
    channels: '渠道',
    customized:
      '此版本在 notifications.json 或节点上设置了自己的渠道，安装审批专业版后生效；在此之前使用下列渠道。',
    events: {
      todo: '有新待办',
      cc: '收到抄送',
      approved: '已通过',
      rejected: '已拒绝',
      returned: '已退回',
    },
    eventRecipients: {
      todo: '节点处理人',
      cc: '抄送人',
      approved: '申请人',
      rejected: '申请人',
      returned: '申请人',
    },
    channelNames: {
      'in-app': '站内信',
      email: '邮件',
      'web-push': '浏览器推送',
    },
  },
};

export default flowView;
