import { ConnectionDelegate } from './connection-delegate.js';
import type { DatabaseTransactionOptions } from '../../connection.js';
import type { DatabasePolicyMap } from '../../policy-map.js';
import type { NormalizedRepositoryPolicy } from '../../../repository/policy/types.js';
import { normalizeRepositoryPolicy } from '../../../repository/policy/normalize.js';
import { expandPolicyRefs } from '../../../repository/policy/refs.js';
import type {
  Repository,
  RepositoryRecord,
} from '../../../repository/types.js';
import type {
  DatabaseConnection,
  ScopedDatabaseConnection,
} from '../../connection.js';

/** What a policy-bound connection needs from the connection underneath it. */
export interface PolicyBindableConnection extends DatabaseConnection {
  createRepository<
    TRecord extends object = RepositoryRecord,
    TCreate extends object = Partial<TRecord>,
    TUpdate extends object = Partial<TRecord>,
  >(
    collection: string,
    policy: NormalizedRepositoryPolicy | undefined,
  ): Repository<TRecord, TCreate, TUpdate>;
}

/**
 * A connection that hands out policy-bound repositories.
 *
 * It delegates to the connection it was derived from rather than building a
 * second one. That is not only tidier: a second connection would carry its own
 * empty collection registry, so every request that bound a policy would
 * re-introspect the schema, and it would open its own pool the first time it
 * was used because the original had not connected yet. Delegating keeps one
 * connection, one registry cache and one pool, and leaves transactions to the
 * connection that knows how to run them.
 */
export class PolicyBoundConnection
  extends ConnectionDelegate<PolicyBindableConnection>
  implements ScopedDatabaseConnection
{
  constructor(
    inner: PolicyBindableConnection,
    private readonly policies: Readonly<
      Record<string, NormalizedRepositoryPolicy>
    >,
  ) {
    super(inner);
  }

  /**
   * A collection the map does not cover returns an unbound Repository, which
   * is why this cannot promise a ScopedRepository. Use connection.restrict()
   * when unlisted collections must be denied.
   */
  repository<
    TRecord extends object = RepositoryRecord,
    TCreate extends object = Partial<TRecord>,
    TUpdate extends object = Partial<TRecord>,
  >(collection: string): Repository<TRecord, TCreate, TUpdate> {
    return this.inner.createRepository<TRecord, TCreate, TUpdate>(
      collection,
      this.policies[collection],
    );
  }

  /** The policies this connection binds, by collection name. */
  explainPolicies(): Readonly<Record<string, NormalizedRepositoryPolicy>> {
    return this.policies;
  }

  async transaction<T>(
    fn: (connection: ScopedDatabaseConnection) => Promise<T>,
    options?: DatabaseTransactionOptions,
  ): Promise<T> {
    return this.inner.transaction(
      (connection) =>
        fn(
          new PolicyBoundConnection(
            connection as PolicyBindableConnection,
            this.policies,
          ),
        ),
      options,
    );
  }
}

/** Bind normalized Policies, per Collection, to a connection for one principal. */
export function bindPolicies<P>(
  connection: PolicyBindableConnection,
  policies: DatabasePolicyMap<P>,
  principal: P,
): ScopedDatabaseConnection {
  const normalized = Object.fromEntries(
    Object.entries(policies).map(([collection, policy]) => [
      collection,
      normalizeRepositoryPolicy(
        typeof policy === 'function' ? policy(principal) : policy,
      ),
    ]),
  );
  return new PolicyBoundConnection(connection, expandPolicyRefs(normalized));
}
