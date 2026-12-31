import { ConnectionDelegate } from './connection-delegate.js';
import type { DatabaseTransactionOptions } from '../../connection.js';
import type { RepositoryOperationParent } from '../../../repository/internal/events/delivery.js';
import type { NormalizedRepositoryPolicy } from '../../../repository/policy/types.js';
import type {
  Repository,
  RepositoryRecord,
} from '../../../repository/types.js';
import type {
  DatabaseConnection,
  ScopedDatabaseConnection,
} from '../../connection.js';
import type { RestrictedDatabase } from '../../restricted-database.js';
import type { DatabasePolicyMap } from '../../policy-map.js';
import { createRestrictedDatabase } from '../restricted-database.js';
import type { KnexDatabaseConnection } from './connection.js';
import {
  bindPolicies,
  type PolicyBindableConnection,
} from './policy-bound-connection.js';

/**
 * The transaction connection an `inTransaction` listener receives. It is the
 * transaction connection of the call that emitted the event, except that the
 * Repositories it hands out, directly, through `restrict` / `withPolicies` or in a
 * savepoint, report that call as the parent of their own events. That is how
 * `parentOperationId` and the recursion limit follow a chain of listener
 * writes without ambient state.
 */
export class RepositoryListenerConnection
  extends ConnectionDelegate<KnexDatabaseConnection>
  implements PolicyBindableConnection
{
  constructor(
    inner: KnexDatabaseConnection,
    private readonly parent: RepositoryOperationParent,
  ) {
    super(inner);
  }

  repository<
    TRecord extends object = RepositoryRecord,
    TCreate extends object = Partial<TRecord>,
    TUpdate extends object = Partial<TRecord>,
  >(collection: string): Repository<TRecord, TCreate, TUpdate> {
    return this.createRepository<TRecord, TCreate, TUpdate>(
      collection,
      undefined,
    );
  }

  createRepository<
    TRecord extends object = RepositoryRecord,
    TCreate extends object = Partial<TRecord>,
    TUpdate extends object = Partial<TRecord>,
  >(
    collection: string,
    policy: NormalizedRepositoryPolicy | undefined,
  ): Repository<TRecord, TCreate, TUpdate> {
    return this.inner.createRepository<TRecord, TCreate, TUpdate>(
      collection,
      policy,
      { parent: this.parent },
    );
  }

  restrict<P, const TCollection extends string>(
    policies: DatabasePolicyMap<P, TCollection>,
    principal: P,
  ): RestrictedDatabase<TCollection> {
    return createRestrictedDatabase(this, policies, principal);
  }

  withPolicies<P>(
    policies: DatabasePolicyMap<P>,
    principal: P,
  ): ScopedDatabaseConnection {
    return bindPolicies(this, policies, principal);
  }

  async transaction<T>(
    fn: (connection: DatabaseConnection) => Promise<T>,
    options?: DatabaseTransactionOptions,
  ): Promise<T> {
    return this.inner.transaction(
      (connection) =>
        fn(
          new RepositoryListenerConnection(
            connection as KnexDatabaseConnection,
            this.parent,
          ),
        ),
      options,
    );
  }
}
