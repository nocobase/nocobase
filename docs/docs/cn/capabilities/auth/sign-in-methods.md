---
title: '增加认证方式'
description: '接入企业身份平台及其他登录方式，明确账号关联规则。'
---

# 增加认证方式

[← 认证概览](./index.mdx) · [查看企业账号登录场景](./index.mdx#sso)

Northstar 已有公司统一身份平台，希望员工用企业账号进入运输系统。身份平台负责验证企业账号，应用在登录成功后建立自己的会话，再按业务权限开放页面、操作和订单数据。

> 本页以 OIDC 企业登录为例。企业身份平台需要单独准备，默认应用不会自动出现企业登录入口。先完成平台配置与账号关联规则，再验证整个登录过程。

[选择接入方式](#可以接入哪些方式) · [准备平台信息](#接入前准备) · [查看企业登录流程](#示例企业账号进入运输系统) · [使用其他登录协议](#其他接入需求) · [声明登录页显示的登录方式](#声明登录页显示的登录方式) · [在一个事务中写入用户](#自定义扩展在一个事务中写入用户)

## 可以接入哪些方式

NocoBase 的认证能力基于 Better Auth，可按应用需要接入平台配置或认证扩展。这些方式需要完成相应配置，不表示新应用默认全部开启。

| 登录需求                             | 接入方式                            | 需要准备                              |
| ------------------------------------ | ----------------------------------- | ------------------------------------- |
| GitHub、Google 等平台账号            | 对应平台的登录配置                  | 平台应用、凭据和回调地址              |
| 企业统一账号                         | OAuth 2.0 或 OpenID Connect（OIDC） | 身份平台地址、应用信息、账号关联规则  |
| 公司目录（LDAP 或 Active Directory） | [目录账号登录](./ldap.md)插件       | 目录服务器、CA 证书、服务账号、组映射 |
| 飞书、钉钉等平台账号                 | 对应平台授权与用户信息接口          | 开放平台应用、登录权限和回调地址      |
| 邮箱验证码或登录链接                 | 相应认证扩展                        | 邮件服务、页面和所需存储              |
| Passkey、双因素认证                  | 相应认证扩展                        | 所需页面、配置和数据结构              |
| 公司内部 ticket 或签名协议           | 自定义认证扩展                      | 协议文档、验证接口和稳定用户标识      |

## 接入前准备

| 需要确定 | 交给 Agent 的信息                                             |
| -------- | ------------------------------------------------------------- |
| 身份平台 | 平台类型、地址与接入文档                                      |
| 应用配置 | 应用标识、凭据的服务端配置位置；请 Agent 给出应登记的回调地址 |
| 首次登录 | 自动开户，还是仅允许已开通的员工登录                          |
| 账号关联 | 使用哪个稳定用户标识，已有账号如何关联                        |
| 退出行为 | 只退出当前应用，还是同时退出企业身份平台                      |

身份平台管理员为运输应用建立登录接入，提供平台地址、应用标识和所需凭据，并登记回调地址。开发 Agent 完成应用侧接入，明确哪些配置需要由负责人填写；凭据保留在服务端运行配置中。

还需要决定首次登录是否创建应用账号，以及能否关联已有账号。应以身份平台的稳定用户标识识别用户，不能仅凭同名或相同邮箱自动合并账号。企业账号接入与岗位权限分配是两件事。

## 示例：企业账号进入运输系统

已有统一身份平台的组织，可以让用户沿用企业账号登录应用，减少重复开户和记忆密码。身份接入后，再按应用内职责配置业务权限。

```text
Northstar 已有企业身份平台，请采用 OIDC 接入运输系统。
保留账号密码登录，在品牌登录页增加「企业账号登录」按钮。
员工点击后进入企业身份平台，使用公司账号登录。
身份平台显示授权确认，说明运输应用需要员工的基本身份信息和邮箱。
员工确认授权后返回运输工作台；取消授权则不进入应用。
首次登录允许创建应用账号，使用身份平台的稳定用户标识识别用户。
不要按同名或相同邮箱自动合并已有账号，新账号不能自动取得管理员权限。
请列出平台管理员需要提供的信息、应登记的回调地址，以及应用需要的配置。
```

### 1. 从运输应用进入公司登录

打开运输应用登录页，选择 **Continue with Company account**。密码登录入口仍保留，员工可以根据公司配置选择登录方式。

![运输应用中的公司账号登录入口](../assets/northstar-company-entry-en.png)

### 2. 在公司身份平台验证账号

页面跳转到独立的 **Northstar Identity** 身份平台。员工填写公司用户名和密码，点击 **Sign in**。运输应用不在自己的页面收集公司账号密码。

![在独立公司身份平台输入企业账号](../assets/northstar-company-login-en.png)

### 3. 确认授权运输应用

身份验证成功后，平台显示 **Authorize Northstar Logistics**，说明当前登录员工为 Dana Reed，以及运输应用申请使用的信息：员工标识、姓名和邮箱。

点击 **Allow access** 继续；不希望授权时，可以选择 **Cancel**。

![公司身份平台展示当前员工和授权范围](../assets/northstar-company-consent-en.png)

### 4. 返回运输工作台

授权后自动返回运输应用。打开右上角用户菜单，可以看到员工 **Dana Reed** 和公司邮箱，说明应用已识别该员工并建立自己的登录会话。

![授权后返回运输工作台并显示Dana Reed身份](../assets/northstar-company-signed-in-en.png)

首次登录创建账号，不等于自动获得订单或管理员权限。本例的新账号还没有分配业务数据权限，因此工作台暂不显示订单；管理员可以继续按岗位为其分配[权限集](../authorization/permission-sets.md)。

公司登录解决“员工是谁”，后续可以查看的页面、订单与操作仍由运输应用的业务权限决定。身份平台是否展示授权确认、是否记住授权，由公司的平台配置决定。

## 其他接入需求

GitHub、Google 等登录可以用相同方式描述：保留已有密码入口，说明首次开户与账号关联规则，让 Agent 给出平台侧应用和回调地址的准备清单。

对于内部 ticket 协议，可以提供协议文档，再提出：

```text
公司门户会带着一次性 ticket 跳转到 Northstar。
请按协议调用门户验证接口，使用返回的稳定用户标识找到应用中的已有账号。
首次登录不自动开户；未找到账号时给出申请开通的指引。
保留密码登录，成功后进入运输工作台。
```

还可以明确退出时是否同时退出企业身份平台、已有员工如何绑定企业账号，以及不同岗位登录后的首页。所需的绑定页面、认证扩展和数据结构由 Agent 随接入一起完成。

## 声明登录页显示的登录方式

登录页属于应用源码：在服务端开启某种登录方式，并不会让它出现在登录页上。Agent 为某种方式添加按钮或标签时，还要在应用注册认证插件的 `client/plugins.ts` 中声明它：

```ts
authentication({ signInButtons: ['github'], signInMethods: ['ldap'] }),
```

`signInButtons` 列出登录页为其显示按钮的单点登录和社交账号平台；`signInMethods` 列出其他插件提供、登录页会显示的登录方式，使用各插件注册该方式时的 id（[目录账号登录](./ldap.md)为 `ldap`）。**系统设置 › 身份认证**的**登录页上会显示**随之只列出已声明且已开启的方式，其他已开启的方式会标为已开启但登录页未显示，并给出需要声明的 id。`[]` 表示登录页不显示任何此类方式；默认模板以 `authentication({ signInButtons: [], signInMethods: [] })` 开始。不声明 `signInMethods` 的应用，会把所有已开启且带登录入口的方式都视为已显示。

## 自定义扩展：在一个事务中写入用户

自定义认证扩展（例如上面的内部 ticket 登录）经常需要在创建或关联用户的同时写入自己的数据，例如一条资料记录。认证服务的 `Auth.withTransaction()` 让这些写入在扩展自己持有的同一个事务中进行，一起提交或一起回滚：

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
      if (!created) throw refused(); // 钩子拒绝了关联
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
- `createUserWithAccount()` 要么同时创建用户和账号，要么都不创建。它与 `linkAccount()`、`updateUser()` 在钩子拒绝时返回 `null`，应视为拒绝并抛出错误。
- 读取会返回任何状态的用户，这些操作也不做权限判断：在 `lockUser()` 之后检查 `deletedAt`、`disabledAt` 和 `kind`，再让用户登录。

LDAP 插件就是这样写入用户、关联和权限集的。

## 完成后如何检查

- 允许授权后返回应用并识别正确用户；取消或认证失败时不建立登录会话。
- 同一企业账号重复登录不重复开户，也不因同名或相同邮箱错误合并已有账号。
- 新账号按约定创建，业务权限独立分配，不默认授予管理员权限。
- 验证保留的密码登录入口，以及约定的应用退出与企业平台退出行为。

需要调整需求时，返回[认证概览中的企业账号登录场景](./index.mdx#sso)，修改提示词后继续与 Agent 对话。
