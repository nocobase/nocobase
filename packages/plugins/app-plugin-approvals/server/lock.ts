/** Runs `work` under a lock every instance shares, when the application has one. */
export type LockRunner = <T>(
  name: string,
  work: () => Promise<T>,
) => Promise<T>;
