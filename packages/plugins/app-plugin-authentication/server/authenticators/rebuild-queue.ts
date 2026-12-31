export interface RebuildQueue {
  /**
   * Asks for a build and resolves once it is done. Requests made before it starts share one build, which is forced
   * when any of them is; a request made while one runs waits for the next.
   */
  request(force: boolean): Promise<void>;
}

/** Runs `build` one at a time, whoever asks for it. */
export function createRebuildQueue(
  build: (force: boolean) => void | Promise<void>,
): RebuildQueue {
  let last: Promise<void> = Promise.resolve();
  let waiting: Promise<void> | undefined;
  let forced = false;
  return {
    request(force) {
      forced ||= force;
      if (waiting) return waiting;
      const next = last.then(async () => {
        const all = forced;
        waiting = undefined;
        forced = false;
        await build(all);
      });
      waiting = next;
      last = next.catch(() => undefined);
      return next;
    },
  };
}
