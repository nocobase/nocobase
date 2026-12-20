export interface AssignmentInput {
  departmentId: string;
  positionId: string | null;
  isPrimary: boolean;
  isLeader: boolean;
  /**
   * The day the assignment started, `YYYY-MM-DD` in the server's time zone. A draft carries it for every current
   * assignment; leave it out of a new one to start it now, or of an existing one to keep its stored start.
   */
  startedAt?: string;
}

export interface DepartmentSummary {
  id: string;
  name: string;
  ancestorIds: string[];
}

export interface Registration<T> {
  register(entry: T): () => void;
  list(): readonly T[];
}

export function registry<T extends { key: string }>(): Registration<T> {
  const entries = new Map<string, T>();
  return {
    register(entry) {
      const { key } = entry;
      if (!key.trim() || entries.has(key))
        throw new Error('Invalid or duplicate department extension: ' + key);
      entries.set(key, entry);
      let active = true;
      return () => {
        if (active) entries.delete(key);
        active = false;
      };
    },
    list: () => Array.from(entries.values()),
  };
}
