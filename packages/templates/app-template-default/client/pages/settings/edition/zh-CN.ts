import type enUS from './en-US.js';

export default {
  title: '版本与支持',
  description: '查看当前版本和商业版的高级能力，也可以联系我们获取更多支持。',
  current: {
    title: '社区版',
    description: '免费开源，可用于生产环境，代码和数据都保存在自己的服务器上。',
  },
  upgrade: {
    title: '升级到商业版',
    description:
      '一次买断，永久使用。直接在当前应用上升级，保留已有的代码和数据。',
    portal: '前往 Customer Portal 升级',
    pricing: '查看版本与价格',
  },
  professional: {
    title: '专业版',
    description: '适合一个团队开发和运行自己的业务系统。',
    features: {
      approvals: '高级审批',
      sso: '企业 SSO、信创数据库',
      support: '1 年升级与技术支持',
      setup: '一次部署服务，由 NocoBase 团队完成',
    },
  },
  enterprise: {
    title: '企业版',
    description: '适合多个团队和关键业务，包含专业版全部内容。',
    features: {
      cluster: '集群与高可用',
      architecture: '多租户、多应用、多门户架构',
      audit: '完整审计日志、纯内网离线交付',
      priority: '优先支持，另含 3 天部署、培训与实施服务',
    },
  },
  contact: {
    title: '不确定该选哪个版本？',
    description:
      '把要搭建的系统、使用人数和计划上线时间告诉我们。社区版的使用问题，可以到论坛提问。',
    sales: '联系我们',
    forum: '社区论坛',
  },
} satisfies typeof enUS;
