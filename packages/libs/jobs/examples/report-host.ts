// Main-thread services the report workers may call. Worker modules import
// only the types from this file.

export interface ReportInput {
  readonly projectId: string;
}

export interface ReportServices {
  readonly rows: { list(projectId: string): Promise<number[]> };
  readonly results: { save(projectId: string, total: number): Promise<void> };
}

/** Exposes only what the workers need, bound to the application's services. */
export function createReportHost(services: ReportServices) {
  return {
    loadRows: (projectId: string) => services.rows.list(projectId),
    saveResult: (projectId: string, total: number) =>
      services.results.save(projectId, total),
  };
}

export type ReportHost = ReturnType<typeof createReportHost>;

/** The CPU-heavy part, kept pure so it can be tested on its own. */
export function calculate(rows: readonly number[]): number {
  return rows.reduce((sum, value) => sum + value, 0);
}
