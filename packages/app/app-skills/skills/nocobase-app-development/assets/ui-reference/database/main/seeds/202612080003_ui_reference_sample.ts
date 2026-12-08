import { defineSeed } from '@nocobase/db';

// Sample data for the UI reference pages: 24 projects, so the list pages; long names and descriptions, empty owners,
// dates and amounts; every status; and files on a few projects. Fixed ids keep the sample idempotent: a project that
// already exists, edited or not, is left alone.
const STATUSES = ['planning', 'active', 'done'] as const;
const OWNERS = ['Alex Chen', 'Maria Lopez', null, 'Sam Patel', 'Yuki Tanaka'];
const NAMES = [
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
];
const LONG =
  'This project replaces the current process end to end. It covers discovery interviews with every team that uses it, a written proposal with costs and risks, a pilot with two teams, training material, and the rollout plan. Each phase ends with a review, and the steering group decides whether to continue.';

export default defineSeed({
  name: '202612080003_ui_reference_sample',
  sample: true,
  async run(task) {
    const projects = task.repository('uiReferenceProjects');
    const attachments = task.repository('uiReferenceAttachments');
    for (const [index, name] of NAMES.entries()) {
      const id = `00000000-0000-4000-8000-${String(index + 1).padStart(12, '0')}`;
      if (await projects.findOne({ filter: { id } })) continue;
      const month = String((index % 12) + 1).padStart(2, '0');
      await projects.createOne({
        values: {
          id,
          name,
          status: STATUSES[index % 3],
          owner: OWNERS[index % OWNERS.length],
          // Every fourth project has no date and every fifth no amount, so empty values show as "—".
          dueDate: index % 4 === 3 ? null : `2027-${month}-${String((index % 27) + 1).padStart(2, '0')}`,
          amount: index % 5 === 4 ? null : 1250 * (index + 1) + 0.5 * (index % 2),
          description: index % 3 === 0 ? LONG : index % 3 === 1 ? 'A short note.' : null,
        },
      });
      if (index % 4 === 0) {
        const content = `${name}\nBrief, version ${index + 1}\n`;
        await attachments.createOne({
          values: {
            id: `00000000-0000-4000-9000-${String(index + 1).padStart(12, '0')}`,
            projectId: id,
            name: `brief-${index + 1}.txt`,
            size: content.length,
            content,
            createdAt: '2026-12-01T00:00:00.000Z',
          },
        });
      }
    }
  },
});
