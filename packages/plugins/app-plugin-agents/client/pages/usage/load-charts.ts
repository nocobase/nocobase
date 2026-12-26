/** Downloads the chart code. In a module of its own so that a test can hold the download back or fail it. */
export const loadCharts = (): Promise<typeof import('./charts.js')> =>
  import('./charts.js');
