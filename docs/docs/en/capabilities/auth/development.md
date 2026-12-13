---
title: 'Developer reference'
description: 'Write users, accounts and an extension’s own data in one transaction.'
---

# Developer reference

[← Authentication overview](./index.md)

This page is for authors of custom authentication extensions. Business setup is described in [Adding sign-in methods](./sign-in-methods.md).

## Write users in one transaction

A custom authentication extension, such as an internal ticket sign-in, often creates or links a user together with writes of its own, such as a profile row. `Auth.withTransaction()` on the authentication service runs them in one transaction the extension owns, so they commit or roll back together:

```ts
import { authenticationToken } from '@nocobase/app-plugin-authentication/server';
import { databaseManagerToken } from '@nocobase/db';

const auth = container.resolve(authenticationToken);
const user = await container
  .resolve(databaseManagerToken)
  .connection()
  .transaction((transaction) =>
    auth.withTransaction(transaction, async (tx) => {
      const key = { providerId: 'ticket', accountId: identity.subject };
      const account = await tx.findAccount(key);
      if (account) {
        await tx.lockUser(account.userId);
        // Re-read the link and the user under the lock, and refuse a deleted, disabled or service user.
        return checkedUser(
          await tx.findAccount(key),
          await tx.findUserById(account.userId),
        );
      }
      const created = await tx.createUserWithAccount(
        { name: identity.name, email: identity.email, emailVerified: false },
        key,
      );
      if (!created) throw refused(); // an account hook declined the link
      await tx.connection.query
        .insertInto('ticketProfile')
        .values({ userId: created.user.id, tenant: identity.tenant })
        .execute();
      return created.user;
    }),
  );
```

- `tx` finds users and accounts, creates a user with a linked account, links an account, updates a profile, locks a user’s row (`lockUser()`) and hands trusted code the Better Auth context bound to the transaction (`betterAuth()`). It is valid only while the callback runs, and `withTransaction()` rejects a connection that is not a transaction.
- The writes go through Better Auth, so the configured database hooks and user initializers run inside the transaction. Hooks that run after a commit wait for the outermost commit and are dropped on rollback.
- `createUserWithAccount()` creates both or neither. It returns `null` when an account hook declines the link; a user hook that declines the user, or a `before` hook or user initializer that throws, rejects the call instead. An `after` hook runs only once the caller’s transaction commits, so its failure rejects nothing. `linkAccount()` returns `null` when an account hook declines, and `updateUser()` when a user hook declines or the user is unknown. Treat `null` as a refusal and throw.
- Reads return users in any state and the operations authorize nothing: check `deletedAt`, `disabledAt` and `kind` after `lockUser()` before signing anyone in.

The LDAP plugin writes its users, links and permission sets this way.
