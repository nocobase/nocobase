import {
  createWorkerRpc,
  runWorker,
  type WorkerRpc,
} from '@nocobase/worker-thread';

interface ReportServices {
  projects: { listAmounts(projectId: string): Promise<number[]> };
  currency: { getCurrency(projectId: string): string };
}

function createReportHost(services: ReportServices) {
  return {
    reports: {
      rows: {
        load: (projectId: string) => services.projects.listAmounts(projectId),
      },
    },
    settings: {
      currency: (projectId: string) => services.currency.getCurrency(projectId),
    },
  };
}

export type ReportHost = ReturnType<typeof createReportHost>;
export interface ReportInput {
  projectId: string;
}
export interface ReportResult {
  total: number;
  currency: string;
}

const projects = new Map([['p1', { amounts: [4, 7, 11], currency: 'USD' }]]);
function getProject(projectId: string) {
  const project = projects.get(projectId);
  if (!project) throw new Error(`Unknown project "${projectId}".`);
  return project;
}

const rpc = createWorkerRpc(
  createReportHost({
    projects: {
      listAmounts: async (projectId) => getProject(projectId).amounts,
    },
    currency: { getCurrency: (projectId) => getProject(projectId).currency },
  }),
) satisfies WorkerRpc<ReportHost>;
const outcome = await runWorker<ReportInput, ReportResult, number>({
  entry: new URL('./report-worker.ts', import.meta.url),
  task: { projectId: 'p1' },
  rpc,
  onProgress: (percent) => console.log(`Progress ${percent}%`),
});
console.log(outcome);
