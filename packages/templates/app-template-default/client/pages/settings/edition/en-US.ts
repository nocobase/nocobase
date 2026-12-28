export default {
  title: 'Edition and support',
  description:
    'See the edition you are using and the advanced features of the commercial editions, or contact us for more support.',
  current: {
    title: 'Community Edition',
    description:
      'Free, open source, and ready for production. Code and data stay on your own servers, including air-gapped networks.',
  },
  upgrade: {
    title: 'Upgrade to a commercial edition',
    description:
      'One-time perpetual license with no per-seat or per-app fees. Upgrade this application in place and keep its existing code and data.',
    portal: 'Upgrade in Customer Portal',
    pricing: 'Compare editions and prices',
  },
  professional: {
    title: 'Professional',
    description:
      'For teams that need visual approvals, enterprise sign-in, and official support.',
    includes: 'Everything in Community, plus',
    features: {
      approvals:
        'Approvals Pro: visual designer, voting, transfers, and delegation',
      lifecycle: 'Lifecycle conditional branches and parent-child sub-flows',
      sso: 'LDAP / Active Directory, plus Feishu, DingTalk, and WeCom integration',
      databases: 'More databases: Dameng, KingbaseES, and OceanBase',
      studio:
        'Studio multi-role workflows, deployment approvals, and enterprise sign-in',
      support:
        'One deployment service and private ticket support (12-hour first response)',
    },
  },
  enterprise: {
    title: 'Enterprise',
    description:
      'For multi-team collaboration, mission-critical systems, and multi-customer delivery.',
    includes: 'Everything in Professional, plus',
    features: {
      orgChart:
        'Reporting lines and org charts, with Excel import and change logs',
      audit: 'Audit logs with before-and-after diffs, export, and retention',
      architecture: 'Multi-portal, multi-app workspace, and multi-tenancy',
      cluster:
        'High availability clustering (readiness checks, Redis, and RabbitMQ)',
      studio:
        'Studio quality plans, automated release regression, and cross-environment releases',
      priority:
        '3 days of deployment, training, and implementation; priority support (4-hour response)',
    },
  },
  contact: {
    title: 'Not sure which one you need?',
    description:
      'Tell us what you are building, how many people will use it, and when you plan to go live. For questions about using Community Edition, ask in the forum.',
    sales: 'Contact us',
    forum: 'Community forum',
  },
};
