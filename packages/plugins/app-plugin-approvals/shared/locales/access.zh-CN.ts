import type accessEnUS from './access.en-US.js';

const accessZhCN: typeof accessEnUS = {
  access: {
    retainedAction:
      '仅在安装审批专业版后生效。保留它是为了让安装审批专业版期间授予过它的角色仍能正常加载；如果不再重新安装审批专业版，可以将其关闭。',
    businesses: {
      flows: {
        title: '审批流程',
        description: '审批流程的定义及其草稿、版本和设置。',
        actions: {
          view: { title: '查看审批流程' },
          manage: {
            title: '管理审批流程',
            description:
              '新建和设计审批流程、编写代码、运行测试、导入版本，以及决定使用哪个版本。持有人或代其操作的 Agent 可以编写钩子，钩子在审批事务内以系统级数据库权限运行，可读写审批自有表以外的任意表。此权限相当于系统管理员，只应授予系统管理员。',
          },
          configure: {
            title: '配置审批人员',
          },
          delete: {
            title: '删除审批流程',
          },
        },
      },
      documents: {
        title: '审批',
        description: '所有流程提交的全部审批，以及管理员对审批的操作。',
        actions: {
          view: { title: '查看全部审批' },
          manage: {
            title: '管理审批',
          },
          // Approvals Pro's action, kept registered without it (`RETAINED_PRO_ACTIONS`).
          handover: { title: '交接审批待办' },
        },
      },
    },
  },
};

export default accessZhCN;
