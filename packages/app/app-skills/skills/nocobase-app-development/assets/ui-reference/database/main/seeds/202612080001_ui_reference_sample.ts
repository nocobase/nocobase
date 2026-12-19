import { defineSeed } from '@nocobase/db';

// Sample data for the UI reference pages: 24 projects, so the list pages; long names and descriptions, empty owners,
// dates and amounts; every status; and files on a few projects. The text follows the application's default language
// (`i18n.defaultLocale`): Chinese for a `zh` locale, English otherwise, with the same records in both. Fixed ids keep
// the sample idempotent: a project that already exists, edited or not, is left alone.
const STATUSES = ['planning', 'active', 'done'] as const;


const SAMPLE = {
  en: {
    owners: ['Alex Chen', 'Maria Lopez', null, 'Sam Patel', 'Yuki Tanaka'],
    names: [
      'Website redesign',
      'Quarterly maintenance inspection for the north campus chiller plant and cooling towers',
      'Customer onboarding portal',
      'Mobile app release 2.4',
      'Data warehouse migration',
      'Office move to the riverside building',
      'Annual security audit',
      'Partner API integration',
      'Brand guidelines refresh',
      'Support ticket triage automation',
      'Warehouse barcode scanners',
      'Employee handbook update',
      'Payment provider switch',
      'Regional sales dashboard',
      'Product photo shoot',
      'Accessibility review of the checkout flow, including screen reader and keyboard testing',
      'Supplier contract renewals',
      'Trade show booth',
      'Help center translation',
      'Server hardware refresh',
      'Newsletter template',
      'Inventory forecast model',
      'Field service scheduling',
      'Internal wiki cleanup',
    ],
    long: 'This project replaces the current process end to end. It covers discovery interviews with every team that uses it, a written proposal with costs and risks, a pilot with two teams, training material, and the rollout plan. Each phase ends with a review, and the steering group decides whether to continue.',
    short: 'A short note.',
    brief: (version: number) => `Brief, version ${version}`,
  },
  zh: {
    owners: ['陈晓', '李明', null, '王芳', '张伟'],
    names: [
      '官网改版',
      '北园区冷水机组与冷却塔季度维护巡检，包括水质检测、管路保温检查和备用机组切换演练',
      '客户入驻门户',
      '移动应用 2.4 版发布',
      '数据仓库迁移',
      '办公室搬迁至滨江大楼',
      '年度安全审计',
      '合作伙伴 API 对接',
      '品牌规范更新',
      '工单分派自动化',
      '仓库条码扫描枪',
      '员工手册更新',
      '支付服务商切换',
      '区域销售看板',
      '产品拍摄',
      '结算流程无障碍评审，包括读屏软件和纯键盘操作测试，以及高对比度模式下的显示检查',
      '供应商合同续签',
      '展会展位',
      '帮助中心翻译',
      '服务器硬件更新',
      '邮件简报模板',
      '库存预测模型',
      '现场服务排班',
      '内部知识库整理',
    ],
    long: '本项目端到端替换现有流程，包括与每个使用团队的需求访谈、含成本和风险的书面方案、两个团队的试点、培训材料以及上线计划。每个阶段结束时都有评审，由指导小组决定是否继续。',
    short: '简短备注。',
    brief: (version: number) => `项目简介，第 ${version} 版`,
  },
};

/** Chinese sample text for a Chinese default language, English for every other. */
function sampleLanguage(locale: string | undefined): 'en' | 'zh' {
  return locale?.toLowerCase().startsWith('zh') ? 'zh' : 'en';
}

/** Fixed ids; the second sample seed adds tasks and budget lines to the same ids. */
const sampleProjectId = (index: number) =>
  `00000000-0000-4000-8000-${String(index + 1).padStart(12, '0')}`;

export default defineSeed({
  name: '202612080001_ui_reference_sample',
  sample: true,
  async run(task) {
    const text =
      SAMPLE[sampleLanguage(task.config.get<string>('i18n.defaultLocale'))];
    const projects = task.repository('uiReferenceProjects');
    const attachments = task.repository('uiReferenceAttachments');
    for (const [index, name] of text.names.entries()) {
      const id = sampleProjectId(index);
      if (await projects.findOne({ filter: { id } })) continue;
      // Due dates run from September 2026 to August 2027, so some open projects are already overdue.
      const month = (index % 12) + 8;
      const dueDate = `${2026 + Math.floor(month / 12)}-${String((month % 12) + 1).padStart(2, '0')}-${String((index % 27) + 1).padStart(2, '0')}`;
      await projects.createOne({
        values: {
          id,
          name,
          // Every eighth project was cancelled; the others cycle through the statuses.
          status: index % 8 === 7 ? 'cancelled' : STATUSES[index % 3],
          owner: text.owners[index % text.owners.length],
          // Every fourth project has no date and every fifth no amount, so empty values show as "—".
          dueDate: index % 4 === 3 ? null : dueDate,
          amount: index % 5 === 4 ? null : 1250 * (index + 1) + 0.5 * (index % 2),
          description:
            index % 3 === 0 ? text.long : index % 3 === 1 ? text.short : null,
        },
      });
      if (index % 4 === 0) {
        const content = `${name}\n${text.brief(index + 1)}\n`;
        await attachments.createOne({
          values: {
            id: `00000000-0000-4000-9000-${String(index + 1).padStart(12, '0')}`,
            projectId: id,
            name: `brief-${index + 1}.txt`,
            size: Buffer.byteLength(content),
            content,
            createdAt: '2026-12-01T00:00:00.000Z',
          },
        });
      }
    }
  },
});
