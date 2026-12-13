---
title: '开发参考'
description: '在一个事务中写入用户、账号和扩展自己的数据。'
---

# 开发参考

[← 认证概览](./index.mdx)

本页面向自定义认证扩展的开发者。业务接入方式见[增加认证方式](./sign-in-methods.md)。

## 在一个事务中写入用户

自定义认证扩展（例如内部 ticket 登录）经常需要在创建或关联用户的同时写入自己的数据，例如一条资料记录。认证服务的 `Auth.withTransaction()` 让这些写入在扩展自己持有的同一个事务中进行，一起提交或一起回滚：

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
        // 在锁内重新读取关联和用户，拒绝已删除、已停用或服务账号用户。
        return checkedUser(
          await tx.findAccount(key),
          await tx.findUserById(account.userId),
        );
      }
      const created = await tx.createUserWithAccount(
        { name: identity.name, email: identity.email, emailVerified: false },
        key,
      );
      if (!created) throw refused(); // 账号钩子拒绝了关联
      await tx.connection.query
        .insertInto('ticketProfile')
        .values({ userId: created.user.id, tenant: identity.tenant })
        .execute();
      return created.user;
    }),
  );
```

- `tx` 可以查找用户和账号、创建带关联账号的用户、关联账号、更新资料、锁定用户行（`lockUser()`），并把绑定到该事务的 Better Auth 上下文交给可信代码（`betterAuth()`）。它只在回调运行期间有效；传入的连接不是事务时，`withTransaction()` 会拒绝。
- 写入经过 Better Auth，已配置的数据库钩子和用户初始化逻辑都在事务内运行。提交后才运行的钩子会等到最外层事务提交，回滚时被丢弃。
- `createUserWithAccount()` 要么同时创建用户和账号，要么都不创建。账号钩子拒绝关联时返回 `null`；用户钩子拒绝创建用户，或 `before` 钩子、用户初始化逻辑抛出错误时，调用会直接失败。`after` 钩子要等调用方的事务提交后才运行，它失败不会让调用失败。`linkAccount()` 在账号钩子拒绝时返回 `null`，`updateUser()` 在用户钩子拒绝或用户不存在时返回 `null`。返回 `null` 应视为拒绝并抛出错误。
- 读取会返回任何状态的用户，这些操作也不做权限判断：在 `lockUser()` 之后检查 `deletedAt`、`disabledAt` 和 `kind`，再让用户登录。

LDAP 插件就是这样写入用户、关联和权限集的。
