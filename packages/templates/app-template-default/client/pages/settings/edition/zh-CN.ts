import type enUS from './en-US.js';

export default {
  title: '版本与支持',
  description: '查看当前版本和商业版的高级能力，也可以联系我们获取更多支持。',
  current: {
    title: '社区版',
    description:
      '免费开源，可用于生产环境，代码和数据都保存在自己的服务器上，支持纯内网。',
  },
  upgrade: {
    title: '升级到商业版',
    description:
      '一次买断，永久授权，不限席位与应用数。直接在当前应用上升级，保留已有的代码和数据。',
    portal: '前往 Customer Portal 升级',
    pricing: '查看版本与价格',
  },
  professional: {
    title: '专业版',
    description: '适合需要可视化审批、企业账号集成与官方支持的团队。',
    includes: '包含社区版全部功能，另增',
    features: {
      approvals: '审批专业版：在线设计器、投票、加签转交与委托交接',
      lifecycle: '业务流转条件分支与父子流程协同',
      sso: 'LDAP / Active Directory，飞书、钉钉、企业微信集成',
      databases: '国产数据库：达梦、人大金仓、OceanBase',
      studio: 'Studio 多角色流程、部署审批与企业登录',
      support: '一次部署服务，私有工单支持（12 小时内首次响应）',
    },
  },
  enterprise: {
    title: '企业版',
    description: '适合多团队协作、关键业务系统与面向多客户的交付。',
    includes: '包含专业版全部功能，另增',
    features: {
      orgChart: '汇报关系与组织架构图，支持 Excel 导入与变更记录',
      audit: '数据库级审计日志、变更对比与保留周期管理',
      architecture: '多门户、多应用工作台与多租户架构',
      cluster: '集群高可用扩展（就绪检查、Redis 与 RabbitMQ）',
      studio: 'Studio 质量计划、发版自动回归与跨环境发布',
      priority: '3 天部署、培训与实施，优先支持（4 小时内首次响应）',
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
