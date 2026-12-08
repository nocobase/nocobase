import { defineSeed } from '@nocobase/db';

// Sample data for the second set of UI reference pages, on the sample projects: 30 tasks (every status, long titles
// and notes, empty assignees and dates, three pages in the queue) and budget lines on every third project. The text
// follows the application's default language (`i18n.defaultLocale`) like the project sample, with the same records in
// both languages. Fixed ids keep it idempotent: a record that already exists is left alone.
const STATUSES = ['open', 'inProgress', 'blocked', 'done'] as const;

const SAMPLE = {
  en: {
    assignees: ['Alex Chen', null, 'Maria Lopez', 'Sam Patel'],
    tasks: [
      'Collect requirements',
      'Review the draft proposal with the steering group, including the cost estimate and the risk register',
      'Book the meeting room',
      'Prepare the pilot checklist',
      'Order hardware',
      'Write the training guide',
      'Schedule user interviews',
      'Update the project plan',
      'Check vendor references',
      'Plan the rollout communication for every regional office and the support team',
      'Set up the test environment',
      'Sign off the budget',
      'Translate the user guide',
      'Archive the old documents',
      'Run the acceptance test',
    ],
    notes:
      'Waiting for the supplier to confirm the delivery date. Once it is confirmed, update the plan, tell the pilot teams, and move the training sessions if the date slips by more than a week.',
    budget: [
      ['Discovery workshop', 'Licences', 'Contractor days', 'Training'],
      ['Design and prototyping', 'Hardware', 'Travel'],
    ],
  },
  zh: {
    assignees: ['陈晓', null, '李明', '王芳'],
    tasks: [
      '收集需求',
      '与指导小组评审方案初稿，包括成本估算、风险清单以及各阶段的验收标准',
      '预订会议室',
      '准备试点检查清单',
      '采购硬件',
      '编写培训指南',
      '安排用户访谈',
      '更新项目计划',
      '核实供应商案例',
      '规划面向各区域办公室和支持团队的上线沟通，包括通知时间表和常见问题解答',
      '搭建测试环境',
      '确认预算',
      '翻译用户手册',
      '归档旧文档',
      '执行验收测试',
    ],
    notes:
      '等待供应商确认交货日期。确认后更新计划、通知试点团队；如果交货推迟超过一周，相应调整培训时间。',
    budget: [
      ['需求调研工作坊', '软件许可', '外包人天', '培训'],
      ['设计与原型', '硬件', '差旅'],
    ],
  },
};

const projectId = (index: number) =>
  `00000000-0000-4000-8000-${String(index + 1).padStart(12, '0')}`;
const sampleId = (prefix: string, index: number) =>
  `00000000-0000-4000-${prefix}-${String(index + 1).padStart(12, '0')}`;

export default defineSeed({
  name: '202612080002_ui_reference_patterns_sample',
  sample: true,
  async run(task) {
    const locale = task.config.get<string>('i18n.defaultLocale');
    const text = SAMPLE[locale?.toLowerCase().startsWith('zh') ? 'zh' : 'en'];
    const projects = task.repository('uiReferenceProjects');
    const tasks = task.repository('uiReferenceTasks');
    const lines = task.repository('uiReferenceBudgetLines');
    for (let index = 0; index < 30; index += 1) {
      const id = sampleId('a000', index);
      if (await tasks.findOne({ filter: { id } })) continue;
      // Spread over the first twelve projects; a task needs its project, so a removed one is skipped.
      const owner = projectId(index % 12);
      if (!(await projects.findOne({ filter: { id: owner } }))) continue;
      const day = String((index % 28) + 1).padStart(2, '0');
      await tasks.createOne({
        values: {
          id,
          projectId: owner,
          title: text.tasks[index % text.tasks.length],
          status: STATUSES[index % STATUSES.length],
          assignee: text.assignees[index % text.assignees.length],
          // Every fifth task has no date; the others fall in November 2026 to January 2027.
          dueDate:
            index % 5 === 4
              ? null
              : `${index % 3 === 2 ? '2027-01' : index % 3 === 1 ? '2026-12' : '2026-11'}-${day}`,
          notes: index % 3 === 0 ? text.notes : null,
          // Distinct times, so the queue's newest-first order is stable.
          updatedAt: new Date(Date.UTC(2026, 11, 1, 8, 30 - index)).toISOString(),
        },
      });
    }
    for (let index = 0; index < 24; index += 3) {
      const owner = projectId(index);
      if (!(await projects.findOne({ filter: { id: owner } }))) continue;
      if (await lines.findOne({ filter: { projectId: owner } })) continue;
      const items = text.budget[(index / 3) % 2];
      let cents = 0;
      for (const [position, item] of items.entries()) {
        const quantity = position + 1;
        const unitPrice = 120 * (position + 1) + 0.5;
        cents += quantity * Math.round(unitPrice * 100);
        await lines.createOne({
          values: {
            id: sampleId('b000', index * 10 + position),
            projectId: owner,
            position,
            item,
            quantity,
            unitPrice,
          },
        });
      }
      // The budget page keeps the project's amount equal to its lines' total; the sample starts that way too.
      await projects.updateOne({
        filter: { id: owner },
        values: { amount: cents / 100 },
      });
    }
  },
});
