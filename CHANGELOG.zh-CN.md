# 更新日志

本文件记录 NocoBase 3 的所有重要变更，每次发布一节：`nocobase-v3-beta/<日期>.<序号>` 是预览版，`nocobase-v3/<日期>.<序号>` 是正式版。每次发布的包版本见对应的 GitHub Release，各个包自己的变更见包内的 CHANGELOG.md。

## [nocobase-v3-beta/2026-12-30.1](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-12-30.1)

### 🎉 新特性

- **[认证]** 支持用通行密钥登录：注册预装的通行密钥插件，在「系统设置 › 身份认证」中添加通行密钥后，每个人都可以在「账号与安全」中管理自己的通行密钥。 ([#12627](https://github.com/nocobase/nocobase/pull/12627))
- **[审批]**
  - 审批扩展可以将多个审核步骤组成一组，并按所选待办显示对应表单。 ([#12641](https://github.com/nocobase/nocobase/pull/12641))
  - 由插件添加的审批节点可以提供进入节点和离开节点时执行的事件。 ([#12680](https://github.com/nocobase/nocobase/pull/12680))
  - 社区版可只读查看审批版本的事件及其代码，并支持构建由部门负责人和上级处理的审批。 ([#12681](https://github.com/nocobase/nocobase/pull/12681))

### 🚀 优化

- **[审批]**
  - 审批移除了已弃用的扩展接口。请同时升级审批和审批专业版两个包，仍在使用这些接口的自研审批扩展需要相应修改。 ([#12569](https://github.com/nocobase/nocobase/pull/12569))
  - 审批在流程图、进度、动态和预计路径中将扩展插件同时进行的多个步骤显示为一组，并正确标明该组的结果；同一人在多个步骤有待办时，可在列表中区分并来回切换，已填写的内容不会丢失。 ([#12647](https://github.com/nocobase/nocobase/pull/12647))
  - 管理员可以分别授予设计审批流程、编辑代码和发布版本的权限。 ([#12671](https://github.com/nocobase/nocobase/pull/12671))
- **[应用模板]** 简化默认应用首页的采购订单示例提示词，聚焦供应商、采购订单、采购明细与统计概览卡片，去除审批和通知流程。 ([#12657](https://github.com/nocobase/nocobase/pull/12657))

### 🐛 修复

- **[部门]**
  - 一台服务器卡顿后恢复时，不再覆盖其他服务器已保存的部门修改，迟到的保存会提示稍后重试。 ([#12650](https://github.com/nocobase/nocobase/pull/12650))
  - 尚未建立部门时，也可在“部门与成员”页使用其他插件提供的操作，例如导入。 ([#12690](https://github.com/nocobase/nocobase/pull/12690))
- **[应用模板]** 修复从右到左语言下侧边栏遮挡页面的问题，并正确镜像顶栏、手机端导航抽屉和 Agent 面板。 ([#12653](https://github.com/nocobase/nocobase/pull/12653))
- **[审批]**
  - 审批节点不支持配置的 hook 时，启用检查会阻止启用并提示可用的替代写法。 ([#12654](https://github.com/nocobase/nocobase/pull/12654))
  - 审批 hook 现在能正确识别系统操作，并获得插件节点保存的字段变更。 ([#12655](https://github.com/nocobase/nocobase/pull/12655))
  - 受限 API 密钥须有单据查看权限才能读取审批单据、时间线和附件，且不能以参与者身份操作。 ([#12695](https://github.com/nocobase/nocobase/pull/12695))
  - 上传、下载和复用审批附件时，系统会按审批节点的字段权限检查访问权限。 ([#12696](https://github.com/nocobase/nocobase/pull/12696))
- **[Agent 运行器]**
  - 单条过程记录上传反复超时时，会话仍能继续显示后续进度和回复。 ([#12677](https://github.com/nocobase/nocobase/pull/12677))
  - Runner 会上报 Claude Code 拒绝以 root 运行，额度用完时不再自动重试，并区分 Codex 的连接失败与登录失效。 ([#12678](https://github.com/nocobase/nocobase/pull/12678))
  - Agent 执行步骤后输出的标题、表格和列表，在保存的回复中能正常显示格式。 ([#12679](https://github.com/nocobase/nocobase/pull/12679))

## [nocobase-v3-beta/2026-12-28.2](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-12-28.2)

### 🎉 新特性

- **[应用基础]** 在 `@nocobase/app-plugin-foundation` 中为社区版新增「版本与支持」系统设置页，提供升级与联系入口，并支持伙伴通过 `NOCOBASE_PARTNER_CODE` 配置推荐码。 ([#12623](https://github.com/nocobase/nocobase/pull/12623))

### 🚀 优化

- **[服务端]** 数据量较大时，登录方式设置、收件箱、智能体用量筛选和审批列表加载更快。 ([#12629](https://github.com/nocobase/nocobase/pull/12629))
- **[界面]** API 密钥列表和其他设置列表的表头现在与用户列表一致，状态标记更清晰，手机上的 API 密钥以卡片显示。 ([#12630](https://github.com/nocobase/nocobase/pull/12630))
- **[部门]** 「部门与成员」的搜索在选中结果、刷新或后退后保留，并在搜索结果中标出选中的部门或人员。 ([#12631](https://github.com/nocobase/nocobase/pull/12631))
- **[配置]** 插件设置的环境变量按默认值的类型读取，开关和数字不再变成文本；演示数据重置时，未填口令会在输入框下方提示。 ([#12639](https://github.com/nocobase/nocobase/pull/12639))

### 🐛 修复

- **[应用模板]** 修复默认模板在隔离 PostgreSQL 库上无法启动质量和性能测试数据的问题，并补齐性能测试页面参数。 ([#12635](https://github.com/nocobase/nocobase/pull/12635))
- **[配置]** 配置示例的设置接口仅返回提供者地址的协议、主机和端口，避免泄露凭据。 ([#12636](https://github.com/nocobase/nocobase/pull/12636))
- **[部门]** 在手机上定位「部门与成员」中的成员时，高亮的卡片会完整显示，不再被提示条或搜索结果挡住。 ([#12637](https://github.com/nocobase/nocobase/pull/12637))
- **[通知]** 修复了 SQL Server 上通知和收件箱插件无法安装或升级的问题。 ([#12638](https://github.com/nocobase/nocobase/pull/12638))
- **[Agent 运行器]** Runner 现在会重试清理自身拥有的只读目录，遇到无法删除的目录时仍会继续清理其他过期工作目录。 ([#12642](https://github.com/nocobase/nocobase/pull/12642))

## [nocobase-v3-beta/2026-12-28.1](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-12-28.1)

### 🎉 新特性

- **[审批]** 审批中心改为列表与详情并排展示，侧边栏按审批流程分组，并支持键盘切换和打印。 ([#12568](https://github.com/nocobase/nocobase/pull/12568))
- **[认证]**
  - 在双栏的身份认证设置页集中管理所有登录方式，无需重启即可关闭密码登录，并防止误关最后一种登录方式。 ([#12579](https://github.com/nocobase/nocobase/pull/12579))
  - 在「身份认证」设置中一键开启两步验证，用户可在「账号与安全」中用身份验证器应用和备用码自行设置。 ([#12587](https://github.com/nocobase/nocobase/pull/12587))
- **[界面]** 在手机上可以将侧边抽屉和底部面板向其边缘拖动来关闭，从站内信详情后退会回到站内信列表。 ([#12589](https://github.com/nocobase/nocobase/pull/12589))
- **[配置]** 支持零模板前后端插件配置声明、字段聚合的服务端配置规则、类型安全的客户端配置读取与高层设置接口封装。 ([#12612](https://github.com/nocobase/nocobase/pull/12612))
- **[部门]** 支持在自定义工作区复用部门页面、统一保存相关目录变更，并改进桌面和移动端的成员与职位操作。 ([#12618](https://github.com/nocobase/nocobase/pull/12618))

### 🚀 优化

- **[审批]**
  - 审批插件可更新单据、根据节点结果选择分支，并将草稿放入申请人的“待我处理”。 ([#12533](https://github.com/nocobase/nocobase/pull/12533))
  - “待我处理”现在分开显示待发起和待修改的审批，审批动态会显示插件节点的进展。 ([#12538](https://github.com/nocobase/nocobase/pull/12538))
  - 插件可通过注册钩子定制审批定义的编辑、试跑检查、启用和删除，无需再继承管理服务。 ([#12567](https://github.com/nocobase/nocobase/pull/12567))
  - 插件提供的审批节点可以按环境指定人员，用每位用户自己的语言说明结束原因，并在审批动态中保留每一次经过的记录。 ([#12570](https://github.com/nocobase/nocobase/pull/12570))
  - 需要本人填写并提交的待发起审批改为显示在“我发起的”的“草稿”中，带“待发起”标签并以红字计数，不再混在“已退回”里。 ([#12617](https://github.com/nocobase/nocobase/pull/12617))
- **[界面]**
  - 所有表单统一在标签文字右侧显示相同样式的必填星号，并为编码工具的「添加价格」补上必填标记。 ([#12549](https://github.com/nocobase/nocobase/pull/12549))
  - 缩小手机上系统设置和个人设置的页面标题，并统一各页的标题大小。 ([#12553](https://github.com/nocobase/nocobase/pull/12553))
  - API 密钥、AI 用量、插件和审批管理的列表不再有单独的白色底块，与其他列表一样和页面背景同色。 ([#12576](https://github.com/nocobase/nocobase/pull/12576))
  - 用户和运行环境列表现在会明确区分暂无数据、没有匹配结果和加载失败，并在提示下方直接提供「清除筛选」或「重试」。 ([#12577](https://github.com/nocobase/nocobase/pull/12577))
  - 修改密码、修改显示名称和邀请用户弹窗有未保存内容时，关闭前先询问；保存失败的提示显示在表单上方；审批时间跟随界面语言。 ([#12592](https://github.com/nocobase/nocobase/pull/12592))
- **[应用模板]** 手机顶栏的收件箱和“更多”图标靠得更近，未读数始终完整显示。 ([#12551](https://github.com/nocobase/nocobase/pull/12551))
- **[演示模式]**
  - 演示模式下，自动登录的访客不再在账户菜单中看到“退出登录”。 ([#12552](https://github.com/nocobase/nocobase/pull/12552))
  - 演示站可以启用口令重置演示数据，访客打开登录、注册等页面时会自动进入应用。 ([#12573](https://github.com/nocobase/nocobase/pull/12573))
- **[部门]** 部门成员和职位列表支持对全部结果排序，行操作统一收进菜单，已使用的职位会说明不能删除的原因。 ([#12578](https://github.com/nocobase/nocobase/pull/12578))
- **[客户端]** 减少首屏下载的 JavaScript：邮件、站内信和审批的代码在首次使用时才加载；Agent 用量页先显示数据，再加载图表。 ([#12593](https://github.com/nocobase/nocobase/pull/12593))
- **[通知]** 在发送记录、投递详情和发送测试的结果中，显示通知投递失败的具体原因和修复方法。 ([#12595](https://github.com/nocobase/nocobase/pull/12595))
- **[权限]** 简化角色与 API 密钥权限配置界面，采用中性风险提示、真全选复选框和更简洁的操作名称。 ([#12624](https://github.com/nocobase/nocobase/pull/12624))

### 🐛 修复

- **[部门]** 在部门、成员和职位表单中有未保存内容时，按浏览器后退会先询问是否放弃；手机上选择“放弃”后表单会正常关闭。 ([#12482](https://github.com/nocobase/nocobase/pull/12482))
- **[审批]**
  - 管理员可在终止审批时跳过出错的钩子，重复决策返回首次结果，删除未使用的审批会清理草稿和附件，校验提示也会指出未知选项。 ([#12531](https://github.com/nocobase/nocobase/pull/12531))
  - 手机端从审批单据返回时回到列表原来的位置，再返回一次即可离开列表，「更多」菜单的选项不再换行。 ([#12585](https://github.com/nocobase/nocobase/pull/12585))
- **[界面]**
  - 系统设置搜索框和邮箱文件夹与侧栏菜单对齐，手机端设置目录页的返回箭头和标题与列表对齐；邮箱中可搜索的下拉框未展开时显示手形，展开后显示输入光标。 ([#12554](https://github.com/nocobase/nocobase/pull/12554))
  - 邮箱设置加载失败时不再显示为 0 个账号、模板或标签；各设置页的列表现在会区分暂无数据、无匹配结果和加载失败，并提供「清除筛选」或「重试」。 ([#12582](https://github.com/nocobase/nocobase/pull/12582))
- **[应用托管]** Linux 容器中可回收的文件缓存足以满足内存需求时，应用可以正常启动。 ([#12561](https://github.com/nocobase/nocobase/pull/12561))
- **[Agent]** 可以在运行环境中清除旧额度记录，让因达到额度阈值而暂停的工具立即恢复接活，阈值保持不变。 ([#12586](https://github.com/nocobase/nocobase/pull/12586))
- **[应用模板]** 登录页未填写密码时，错误提示显示在输入框下方，不再挤在输入框内。 ([#12590](https://github.com/nocobase/nocobase/pull/12590))
- **[演示模式]** 应用重启后，演示数据仍会在每天设定的时间自动重置。 ([#12591](https://github.com/nocobase/nocobase/pull/12591))
- **[通知]** 修复通知投递失败时可能不显示设置页链接的问题，并将等待重试的渠道测试显示为警告，而不是错误。 ([#12597](https://github.com/nocobase/nocobase/pull/12597))
- **[部署]** 新建应用的 Docker 镜像默认使用 Node.js 24.24.0，新发布的解决方案镜像使用该版本或更高版本。 ([#12606](https://github.com/nocobase/nocobase/pull/12606))
- **[知识库]** 保存知识库索引设置、重建或重试索引时，如果 `expectedRevision` 格式有误，接口会返回 HTTP 400 并指出该字段。 ([#12622](https://github.com/nocobase/nocobase/pull/12622))
- **[服务端]** 修复了影响 HTTP 请求、LDAP 登录、邮件处理和 Agent 会话的安全漏洞。 ([#12625](https://github.com/nocobase/nocobase/pull/12625))
- **[API 密钥]** API 密钥页搜索失败后保留搜索框、筛选和新建按钮；离开身份认证设置时，如有未保存的修改会先询问。 ([#12626](https://github.com/nocobase/nocobase/pull/12626))

## [nocobase-v3-beta/2026-12-24.2](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-12-24.2)

### 🎉 新特性

- **[创建应用]** 使用 `--template tenant` 创建企业版租户应用，或使用 `--template tenant+multi-portal` 同时启用多门户。 ([#12555](https://github.com/nocobase/nocobase/pull/12555))

### 🐛 修复

- **[界面]**
  - 优化独立侧栏顶部返回标题的字号与边距，避免 Personal settings 等标题截断，并支持跨审批、系统设置与个人设置等独立侧栏逐层返回，页面刷新后仍保留返回来源。 ([#12557](https://github.com/nocobase/nocobase/pull/12557))
  - 修复编辑模型价格、添加运行时等部分弹框底部操作按钮比其他弹框偏矮的问题。 ([#12558](https://github.com/nocobase/nocobase/pull/12558))

## [nocobase-v3-beta/2026-12-24.1](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-12-24.1)

### 🎉 新特性

- **[Agent]** 在「系统设置 › AI › CLI」中新增 CLI 访问配置页，支持管理员按需启用外部 CLI 访问（默认关闭）、开启只读模式、在线自定义命令名与显示名称，以及按模块管理开放范围。 ([#12537](https://github.com/nocobase/nocobase/pull/12537))

### 🚀 优化

- **[界面]**
  - 统一各设置列表的表头样式；通知模板改用带提示的警示图标标出未配置的渠道；插件列表不再在表格内重复显示启用数量。 ([#12543](https://github.com/nocobase/nocobase/pull/12543))
  - 部门、模型价格、密码、显示名称、邮件模板和邮件标签表单的必填字段，统一在标签文字右侧显示星号。 ([#12544](https://github.com/nocobase/nocobase/pull/12544))
  - 统一添加 Agent、编辑成员和查看定时任务执行详情等右侧抽屉的宽度与标题字号，并让执行时间线与抽屉内容对齐。 ([#12550](https://github.com/nocobase/nocobase/pull/12550))
- **[邮箱]** 邮件较多的邮箱打开和翻页更快，收件箱、草稿和未读数量也更快显示。 ([#12545](https://github.com/nocobase/nocobase/pull/12545))
- **[文件]** 文件存储设置改用标准表格，检查操作统一放到页头和行菜单，磁盘详情页更清晰。 ([#12548](https://github.com/nocobase/nocobase/pull/12548))

### 🐛 修复

- **[通知]** 修改通知渠道的 SMTP 主机、端口或 TLS 设置时，需重新填写已保存的密码。 ([#12514](https://github.com/nocobase/nocobase/pull/12514))
- **[审批]** 发布人员仍可在审批管理中启用版本和开关审批提交，Agent、受限密钥和远程 CLI 不再支持这两项操作。 ([#12536](https://github.com/nocobase/nocobase/pull/12536))
- **[邮箱]** 邮箱筛选和用户角色的下拉面板与选择框等宽。 ([#12546](https://github.com/nocobase/nocobase/pull/12546))

## [nocobase-v3-beta/2026-12-23.2](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-12-23.2)

### 🎉 新特性

- **[认证]** 可在“身份认证”设置页开启、关闭和修改用户名登录、命令行登录和 API 密钥；已配置的登录方式会自动显示在登录页，无需改代码；通知新增企业微信群机器人。 ([#12440](https://github.com/nocobase/nocobase/pull/12440))
- **[审批]**
  - 审批人可以选择发起人所在部门或其上若干级部门的负责人、成员，预览会说明每个人是怎么找到的。 ([#12461](https://github.com/nocobase/nocobase/pull/12461))
  - 插件可以添加等待处理结果的审批节点，并在审批中心显示处理进度。 ([#12466](https://github.com/nocobase/nocobase/pull/12466))
- **[应用模板]** 使用默认模板创建的应用支持日语界面，导航、系统设置、登录页、首页和数据库页面均已翻译。 ([#12468](https://github.com/nocobase/nocobase/pull/12468))
- **[邮箱]** 添加邮件服务商时可直接选择 Gmail、iCloud、QQ 邮箱等常用邮箱预设，服务商名称随界面语言显示，连接邮箱时提示应填写哪种密码。 ([#12471](https://github.com/nocobase/nocobase/pull/12471))
- **[Agent]** 应用可以自带技能并在升级时自动更新；你改过的技能保持不变，有新版本时可对比后再更新。 ([#12473](https://github.com/nocobase/nocobase/pull/12473))

### 🚀 优化

- **[多语言]** 全部内置插件的页面和设置、插件列表以及账号邮件补齐 12 种语言的译文，日语、韩语、俄语表达更自然；API 密钥提醒按接收人的语言发送。 ([#12418](https://github.com/nocobase/nocobase/pull/12418))
- **[认证]** 社交账号登录和单点登录的开启指引改为按当前的认证器配置生成提示词，并为飞书、钉钉和企业微信提供可用的代码。 ([#12472](https://github.com/nocobase/nocobase/pull/12472))
- **[审批]**
  - 审批检查不再导入候选版本，可通过远程命令 approvals versions enable 启用已审核的版本。 ([#12478](https://github.com/nocobase/nocobase/pull/12478))
  - 撤回审批后可在原单据上修改并重新提交，也可以彻底撤销；已撤回和被退回的审批会显示在“待我处理”的“待修改”中。 ([#12490](https://github.com/nocobase/nocobase/pull/12490))
  - 审批扩展现在可以按任务检查和筛选人员，并为各环境单独保存多份名单。 ([#12495](https://github.com/nocobase/nocobase/pull/12495))
  - 将待申请人修改的审批状态缩短为“已撤回”和“已退回”。 ([#12508](https://github.com/nocobase/nocobase/pull/12508))
- **[应用模板]**
  - 手机顶栏更宽松：收件箱和“更多”按钮去掉边框，头像缩小，演示模式按钮改用短文字。 ([#12481](https://github.com/nocobase/nocobase/pull/12481))
  - 将设置与独立业务侧栏的返回入口移至顶部标题左侧（移动端目录页移至页面标题左侧），主操作按钮与无边框浅底设置搜索框全宽居中展示，顶部分隔线仅在列表滚动时显示。 ([#12500](https://github.com/nocobase/nocobase/pull/12500))
- **[客户端]** 页面打开更快：插件的编辑器和对话组件在用到时才下载，语言包只下载当前语言。 ([#12485](https://github.com/nocobase/nocobase/pull/12485))
- **[知识库]** 使用智能体或知识库的应用在保留 PPTX 文字提取功能的同时减小了部署包体积。 ([#12487](https://github.com/nocobase/nocobase/pull/12487))

### 🐛 修复

- **[审批]**
  - 审批中心列表可一键清除审批筛选和搜索，卡片金额与详情页格式一致，链接中的审批显示名称而非内部标识，从详情返回时保留列表位置；审批标题可正确显示申请人姓名。 ([#12380](https://github.com/nocobase/nocobase/pull/12380))
  - 统一繁体中文的顺序审批和审批单用词，并在法语状态中明确标注申请已退回修改。 ([#12458](https://github.com/nocobase/nocobase/pull/12458))
  - 审批的「单据」页签默认列出所有版本的单据，手机端显示每条单据的版本号，未设置分类时标题与图标居中对齐。 ([#12465](https://github.com/nocobase/nocobase/pull/12465))
  - 角色编辑中的审批权限现在只在「系统设置」中展示，保存前的检查不再重复统计修改数和高危权限数。 ([#12477](https://github.com/nocobase/nocobase/pull/12477))
  - 简体中文审批通知和站内信的操作与结果用词已和审批页面统一。 ([#12496](https://github.com/nocobase/nocobase/pull/12496))
  - 审批大列表加载更高效，待办搜索按字面匹配 % 和 _，钩子卡住时详情页会停止自动刷新。 ([#12502](https://github.com/nocobase/nocobase/pull/12502))
  - 配置大量审批流程时，审批中心的筛选器和可发起列表加载更快。 ([#12532](https://github.com/nocobase/nocobase/pull/12532))
- **[多语言]** 语言菜单显示“简体中文”“繁體中文”“Bahasa Indonesia”等完整名称，不再带地区名或显示成国家名。 ([#12483](https://github.com/nocobase/nocobase/pull/12483))
- **[界面]** 修复多个设置页面中弹窗含义不清、新建按钮重复和报错不明确的问题，放弃已填写内容前会先询问，并清楚说明数据规则适用于哪些人。 ([#12484](https://github.com/nocobase/nocobase/pull/12484))
- **[定时任务]** 修复了定时任务插件从 1.x 升级后旧规则反复报找不到处理程序的问题。 ([#12486](https://github.com/nocobase/nocobase/pull/12486))
- **[权限]** 修改角色或 API 密钥的查看范围不再放大其他操作的范围，保存角色前的确认框会列出每一处范围变化。 ([#12491](https://github.com/nocobase/nocobase/pull/12491))
- **[认证]** 「账号与安全」页面将第三方账号移到登录过的设备上方，并显示各登录方式的本地化名称和专属图标。 ([#12492](https://github.com/nocobase/nocobase/pull/12492))
- **[演示模式]** 修复了快速登录的访客可以导入、清空、重置演示数据和修改演示配置的问题。 ([#12493](https://github.com/nocobase/nocobase/pull/12493))
- **[Agent]** Agent 回复期间未能发出的消息及其附件在刷新页面后仍会保留，可重新发送或丢弃。 ([#12494](https://github.com/nocobase/nocobase/pull/12494))

## [nocobase-v3-beta/2026-12-23.1](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-12-23.1)

### 🎉 新特性

- **[Agent 运行器]** Agent 执行机在任务首次需要而本机缺少代码托管平台官方 CLI（gh、glab、gt 或 gitee）时自动安装，向应用上报各 CLI 的状态，并新增 `nocobase-runner host-tools install` 命令用于提前安装。 ([#12391](https://github.com/nocobase/nocobase/pull/12391))
- **[模板打印]** 服务端插件可以检查 Word 模板并生成带有日期、金额格式和循环明细行的 DOCX 文件。 ([#12402](https://github.com/nocobase/nocobase/pull/12402))
- **[通知]** 通知投递日志可以显示通知对应的业务记录名称（如订单号），点击打开该记录，并支持按名称查找投递。 ([#12405](https://github.com/nocobase/nocobase/pull/12405))
- **[应用模板]** 首页会向管理员显示已预装但未启用的插件能力，例如知识库、邮箱和审批，标为「未启用」，点击可查看启用命令；卡片的顺序和名称与系统设置保持一致，AI 和外观卡片改为引导管理员进入系统设置。 ([#12409](https://github.com/nocobase/nocobase/pull/12409))
- **[审批]** 审批函数可声明调用方式，并限制每次调用的等待时间。 ([#12414](https://github.com/nocobase/nocobase/pull/12414))
- **[认证]** 支持在应用配置中开启或关闭登录方式、添加社交登录和 OIDC 提供方，无需重启应用。 ([#12434](https://github.com/nocobase/nocobase/pull/12434))
- **[命令行]** 执行 `plugin register` 启用插件时一并注册插件的配置，启用邮箱后应用不再无法启动。 ([#12435](https://github.com/nocobase/nocobase/pull/12435))
- **[应用基础]** 插件页会标出项目自定义插件和第三方插件，并支持按来源筛选。 ([#12449](https://github.com/nocobase/nocobase/pull/12449))

### 🚀 优化

- **[审批]**
  - 社区版部署包更小，重启后可直接复用审批版本保存的脚本。 ([#12379](https://github.com/nocobase/nocobase/pull/12379))
  - 优化审批插件中英文界面文案并统一审批术语表述。 ([#12392](https://github.com/nocobase/nocobase/pull/12392))
  - 插件可以在审批单据标题旁添加按钮。 ([#12412](https://github.com/nocobase/nocobase/pull/12412))
  - 审批中选择版本统一称为“使用此版本”，发起过审批单的版本由“已冻结”改为显示“已使用”。选人器的“添加条件”改为“添加人员”。 ([#12457](https://github.com/nocobase/nocobase/pull/12457))
- **[邮箱]**
  - 新建应用改为默认预装但不启用邮箱插件，需要双向邮箱同步或团队邮箱时可按需注册启用。 ([#12388](https://github.com/nocobase/nocobase/pull/12388))
  - 邮箱列表中的每封邮件压缩为三行，同屏可显示约两倍的邮件；已发送的邮件显示收件人，“全部账号”视图中用颜色标出每封邮件所属的账号。 ([#12394](https://github.com/nocobase/nocobase/pull/12394))
  - 邮箱页面改到 `/mailboxes`、`/mailboxes/team` 和 `/mailboxes/accounts`；旧的 `/mail`、`/mail/team`、`/mail/accounts` 链接（包括 OAuth 回跳地址）会带着查询参数和锚点自动跳转到新页面，邮件 API、OAuth 回调和服务商 Webhook 地址保持不变。 ([#12398](https://github.com/nocobase/nocobase/pull/12398))
  - 邮箱侧栏的「返回」和「写邮件」合并为一行，仅在发送时提示缺少收件人，未改动的新邮件不再显示有未保存的更改，仅连接多个邮箱时才在列表中显示所属邮箱。 ([#12463](https://github.com/nocobase/nocobase/pull/12463))
- **[部门]** 部门页面改用与其他系统设置页一致的标签栏，手机上的按钮、输入框等控件也恢复标准尺寸，默认主题和紧凑主题下都是如此。 ([#12396](https://github.com/nocobase/nocobase/pull/12396))
- **[应用模板]**
  - 首页、登录页品牌面板和收起的侧栏页脚改用 NocoBase 宣传语“用 AI 开发业务系统，从 NocoBase 开始。”，品牌面板卡片改为介绍 NocoBase 提供的能力。 ([#12400](https://github.com/nocobase/nocobase/pull/12400))
  - 默认模板现在可在隔离的本地实例中生成可重复使用的测试账号和大批量数据。 ([#12429](https://github.com/nocobase/nocobase/pull/12429))
  - 系统设置菜单上方的「返回」和「搜索设置」合并为一行，桌面和手机上都能显示更多菜单项。 ([#12441](https://github.com/nocobase/nocobase/pull/12441))
- **[Agent]**
  - Agent 对话中所有“新对话”按钮统一显示为加号，侧边面板对话列表中的该按钮在悬停时显示“新对话”。 ([#12407](https://github.com/nocobase/nocobase/pull/12407))
  - 对话列表的搜索和筛选收进标题旁的图标，并在标签上显示需要你处理和进行中的对话数量。 ([#12408](https://github.com/nocobase/nocobase/pull/12408))
  - 在电脑上进入「我的对话」时，自动打开最近一条需要你处理的对话，没有则打开最近的一条。 ([#12444](https://github.com/nocobase/nocobase/pull/12444))
- **[界面]**
  - 统一核心插件系统设置页面的顶部布局、刷新按钮与移动端筛选抽屉交互。 ([#12416](https://github.com/nocobase/nocobase/pull/12416))
  - 统一移动端筛选面板为支持下拉关闭的底部抽屉，居中显示标题并常驻「清除筛选」与「完成」操作栏。 ([#12417](https://github.com/nocobase/nocobase/pull/12417))
- **[表格设置]** 表格设置自动保存后以提示消息反馈结果，保存失败时可重试，并去掉了容易让人误以为需要手动保存的「完成」按钮。 ([#12447](https://github.com/nocobase/nocobase/pull/12447))
- **[通知]** 从顶栏或链接打开站内信时自动标为已读，站内信列表更紧凑，滚动时自动加载更多消息。 ([#12448](https://github.com/nocobase/nocobase/pull/12448))
- **[知识库]** 会话清理不再阻塞请求，知识提议、文档版本、技能历史和长对话加载更快。 ([#12450](https://github.com/nocobase/nocobase/pull/12450))
- **[权限]**
  - API 密钥和 Agent 可以授予原先仅限真人的操作，例如管理角色、账号和审批流程。有风险的操作标注为“敏感”或“高危”，不会被自动选中，使用模板时也不会；勾选高危操作时需要确认。 ([#12455](https://github.com/nocobase/nocobase/pull/12455))
  - 界面语言为日语时，「角色与权限」和「API 密钥」页面显示日语。 ([#12464](https://github.com/nocobase/nocobase/pull/12464))

### 🐛 修复

- **[客户端]** 打开审批中心时直接显示「待我处理」，不再出现空白页，浏览器后退也不会回到空白页。 ([#12374](https://github.com/nocobase/nocobase/pull/12374))
- **[审批]**
  - 审批版本在各语言中统一用「使用此版本」切换；多个标签页同时上传时不再误报审批正在被修改；过期未保存的附件不再占用 50 个上传名额。 ([#12384](https://github.com/nocobase/nocobase/pull/12384))
  - 审批流程图显示部门负责人等审批人类型的名称，预览用户时提示需要查看用户的权限。 ([#12415](https://github.com/nocobase/nocobase/pull/12415))
- **[界面]** 系统设置：登录页预览标题改为「登录页展示内容」，系统密钥和 MCP 模块搜索可一键清空，「恢复默认」无需悬停即可识别，部门的每页条数菜单与用户列表一致。 ([#12385](https://github.com/nocobase/nocobase/pull/12385))
- **[部门]**
  - 还没有部门或职位时，「部门与成员」和「职位管理」不再先闪现列表和操作按钮再显示空状态。 ([#12390](https://github.com/nocobase/nocobase/pull/12390))
  - 职位管理在宽屏下也提供搜索、启停状态筛选和覆盖部门数；搜索或筛选无结果时，在任意窗口宽度下都可清除条件。 ([#12393](https://github.com/nocobase/nocobase/pull/12393))
  - 部门与成员页面在列表工具栏显示当前部门，搜索无结果时保持当前范围并提供单一的“清空搜索”提示，且只有在编辑中移除全部部门时才提示将变为未分配。 ([#12397](https://github.com/nocobase/nocobase/pull/12397))
  - 部门成员列表的列宽随内容分配，负责人和停用标签与姓名保持同一行。 ([#12454](https://github.com/nocobase/nocobase/pull/12454))
- **[数据库]**
  - 修复了使用 TypeScript 7.1.2 编译数据库关联查询时出现的类型错误。 ([#12403](https://github.com/nocobase/nocobase/pull/12403))
  - Oracle 筛选和 SQL Server 外键现在会遵循配置，升级前也会检查实际使用的数据库和 Linux 兼容性。 ([#12427](https://github.com/nocobase/nocobase/pull/12427))
- **[命令行]**
  - 修复了 dev-local 应用在 `packages/*` 下添加本地插件后生产构建失败的问题。 ([#12404](https://github.com/nocobase/nocobase/pull/12404))
  - 本次安全更新后，未启用 TLS 的 MySQL 8 首次连接或重启后可能无法连接或备份，请启用 TLS 验证，或仅在可信网络中设置 `driverOptions.allowPublicKeyRetrieval: true`。 ([#12419](https://github.com/nocobase/nocobase/pull/12419))
- **[应用基础]**
  - “系统设置 › 插件”和 `plugin inspect` 不再把定时任务误报为只启用了一部分，重新登记插件时也不会再写回它已废弃的命令入口。 ([#12406](https://github.com/nocobase/nocobase/pull/12406))
  - 模型服务无法连接时给出网络排查提示，不再误标 API 密钥；单点登录、社交账号指南和密码找回设置更清晰；知识库搜索不再等待索引写入。 ([#12438](https://github.com/nocobase/nocobase/pull/12438))
- **[Agent]**
  - 修复无法将 Chat Agent 设为自己的默认 Agent 的问题；只有查看权限的成员可以从用户列表打开用户详情；个人设置中可以修改显示名称。 ([#12422](https://github.com/nocobase/nocobase/pull/12422))
  - Agent 会话和知识库索引重建可从临时故障中恢复，后台任务也能更可靠地报告错误。 ([#12424](https://github.com/nocobase/nocobase/pull/12424))
- **[API 密钥]** 通过自定义请求头发送的 API 密钥不再被当作登录会话，也不能读取权限目录；编辑密钥后闲置自动停用规则继续生效；会话不再意外丢失或延长；格式错误的 LDAP 名称不再被误判为匹配。 ([#12423](https://github.com/nocobase/nocobase/pull/12423))
- **[Agent 运行器]** Codex 会话和任务现在可以同时使用执行机上的个人技能和应用提供的线上技能。 ([#12425](https://github.com/nocobase/nocobase/pull/12425))
- **[服务端]** 修复了权限预览不准确、接口错误格式不一致、后台任务停滞和安装失败的问题。 ([#12436](https://github.com/nocobase/nocobase/pull/12436))
- **[应用模板]**
  - 隔离测试数据现在可以导入到插件会在启动时写入自有数据的应用。 ([#12439](https://github.com/nocobase/nocobase/pull/12439))
  - 侧边栏各级菜单的计数和展开箭头统一靠右对齐，并为子菜单中的名称留出更多空间。 ([#12445](https://github.com/nocobase/nocobase/pull/12445))
- **[表格设置]**
  - 切换列表时，「表格设置」按钮保持显示，不再先消失再出现。 ([#12442](https://github.com/nocobase/nocobase/pull/12442))
  - 修复连续修改多项表格设置时偶尔丢失其中一项改动的问题。 ([#12460](https://github.com/nocobase/nocobase/pull/12460))
- **[通知]** 修复通知设置页的渠道、通知模板和发送记录表格中文字、图标和标签没有垂直居中对齐的问题。 ([#12443](https://github.com/nocobase/nocobase/pull/12443))
- **[配置]** 外观页的水印缩略图、实时预览和色彩模式小图改为显示当前主题的主色。 ([#12446](https://github.com/nocobase/nocobase/pull/12446))
- **[权限]** 修复全选业务操作或勾选「Agent 和技能」权限后，创建或保存系统密钥报错的问题。 ([#12452](https://github.com/nocobase/nocobase/pull/12452))
- **[定时任务]** 在定时任务页面切换界面语言后，任务名称和说明立即显示为新语言，无需刷新页面。 ([#12456](https://github.com/nocobase/nocobase/pull/12456))

## [nocobase-v3-beta/2026-12-20.1](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-12-20.1)

### 🎉 新特性

- **[定时任务]** 定时任务页面现在列出插件向管理员展示的所有定时任务，不允许重叠的任务在多实例间同一时间只运行一次，记录每次运行的触发方式与耗时，按可配置的上限保留历史，并允许管理员立即运行或重试代码允许的任务。 ([#12326](https://github.com/nocobase/nocobase/pull/12326))
- **[客户端]**
  - 在 `@nocobase/app-client` 中提供统一的侧边栏菜单编排原语，支持自由编排主应用侧边栏、按需引入内置工作台页面，并将系统设置页面提升至主侧边栏。 ([#12329](https://github.com/nocobase/nocobase/pull/12329))
  - 应用可以用纯 JSON 配置重新排列、分组、分隔和隐藏顶栏按钮与头像菜单中的条目，并添加自己的头像菜单条目。 ([#12332](https://github.com/nocobase/nocobase/pull/12332))
  - 业务模块可以在路由上声明独立的左侧边栏，带返回上一页、主操作和底部快捷入口，无需在页面内再嵌一层侧边栏。 ([#12334](https://github.com/nocobase/nocobase/pull/12334))
  - 拥有独立侧边栏的模块现在可以用自身数据生成的导航（如文件夹、标签或对话历史）填充侧边栏，同时保留返回、主操作和底部快捷入口。 ([#12337](https://github.com/nocobase/nocobase/pull/12337))
- **[审批]** 注册预装的审批插件后，可创建带版本的申请表单，并在审批中心处理申请。 ([#12331](https://github.com/nocobase/nocobase/pull/12331))
- **[邮箱]** 邮箱改为独立侧边栏工作区：侧栏提供写邮件、账户、文件夹和标签，底部可进入团队邮箱、邮箱设置和邮箱管理；「我的邮箱」从个人设置迁入邮箱设置，顶栏新增带未读数的邮箱按钮。 ([#12344](https://github.com/nocobase/nocobase/pull/12344))
- **[部门]** 新建的默认应用将部门管理紧排在用户管理下方，内置成员和职位管理，并将部门树菜单中的操作显示为「编辑」。 ([#12346](https://github.com/nocobase/nocobase/pull/12346))

### 🚀 优化

- **[界面]**
  - 优化邀请用户、账号与安全、通知和我的邮箱的中文说明，「前往偏好设置」和「查看运行记录」链接悬停时显示手形光标。 ([#12300](https://github.com/nocobase/nocobase/pull/12300))
  - 审批（原「审批中心」）和邮箱默认在主菜单中显示，右上角快捷图标按钮改为可选配置。 ([#12360](https://github.com/nocobase/nocobase/pull/12360))
  - 统一主菜单中内置协作工作区的默认排序（审批、邮箱、知识库），位于业务菜单和平台入口之后。 ([#12361](https://github.com/nocobase/nocobase/pull/12361))
- **[权限]**
  - 用户、角色成员、数据规则适用对象和 API 密钥选择器每次显示 20 条，可点击「加载更多」继续浏览；新建系统密钥时负责人显示姓名而不再显示用户 ID。 ([#12302](https://github.com/nocobase/nocobase/pull/12302))
  - 角色权限编辑器按系统设置菜单的顺序列出各页面，并显示所属上级菜单。操作项改为自动换行，不再被截断。 ([#12354](https://github.com/nocobase/nocobase/pull/12354))
- **[API 密钥]** API 密钥规则可在 config.yml 或环境变量中设置并通过 `nocobase config` 管理；密钥规则页面显示每条规则的来源，并可恢复默认值。 ([#12308](https://github.com/nocobase/nocobase/pull/12308))
- **[审计]** 支持设置和锁定审计日志默认保留天数，未单独设置保留期的文件目标会在启动时继承该值。 ([#12310](https://github.com/nocobase/nocobase/pull/12310))
- **[后台任务]** 开发者可以单次触发定时任务而不改变原排程，任务默认跳过重叠执行。 ([#12324](https://github.com/nocobase/nocobase/pull/12324))
- **[定时任务]** 管理员可以在默认应用中查看内置维护任务并调整运行历史保留上限。 ([#12330](https://github.com/nocobase/nocobase/pull/12330))
- **[审批]**
  - 审批中心使用独立侧边栏并显示数量，各列表在一行内按审批类型筛选和按标题搜索，「我发起的」新增草稿标签，打开的审批会保持所在列表的选中状态。 ([#12338](https://github.com/nocobase/nocobase/pull/12338))
  - 启用审批的应用部署后可节省约 12 MB 磁盘空间。 ([#12373](https://github.com/nocobase/nocobase/pull/12373))
  - 审批详情页的「终止」改为仅在展开「更多」菜单后显示，桌面端和移动端均如此，避免审批管理员误点。 ([#12378](https://github.com/nocobase/nocobase/pull/12378))
- **[组织]** 将 `@nocobase/app-plugin-organization` 标记为废弃，不再推荐新应用启用，并引导新应用使用 `@nocobase/app-plugin-department`。 ([#12359](https://github.com/nocobase/nocobase/pull/12359))
- **[部门]** 部门接口、页面和扩展入口中的职位统一使用 Job Title 命名，例如 `/api/departments/job-titles` 和 `jobTitleId`；页面地址改为 `…/department/job-titles`。 ([#12368](https://github.com/nocobase/nocobase/pull/12368))

### 🐛 修复

- **[API 密钥]** 新建个人或系统 API 密钥时，校验错误改为显示在对应字段下方，并自动聚焦第一个出错字段，不再堆在页面底部。 ([#12298](https://github.com/nocobase/nocobase/pull/12298))
- **[命令行]**
  - 首次注册已弃用插件时需显式指定 --allow-deprecated，已注册的插件可继续使用。 ([#12327](https://github.com/nocobase/nocobase/pull/12327))
  - 修复了依赖覆写指向本地工作区包或目录时，部署包安装依赖失败的问题。 ([#12348](https://github.com/nocobase/nocobase/pull/12348))
- **[配置]** 将系统设置中外观页面的英文及其他语言名称统一由「Interface and appearance」缩短为「Appearance」。 ([#12345](https://github.com/nocobase/nocobase/pull/12345))

## [nocobase-v3-beta/2026-12-19.1](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-12-19.1)

### 🎉 新特性

- **[Agent]** 新增 MCP 访问（MCP Server）：Claude Code、Cursor 等外部 AI 客户端可凭 API 密钥按调用者的权限使用应用的业务接口，并可在设置中启用、限制为只读和选择开放的模块。 ([#12186](https://github.com/nocobase/nocobase/pull/12186))
- **[认证]** 在系统设置 › 身份认证中直接修改注册、密码、找回密码、会话和登录频率限制设置，无需重启即可生效；找回密码、邮箱验证和用户邀请立即使用在系统设置 › 通知中添加的发件服务，邮箱验证不再需要写代码。 ([#12234](https://github.com/nocobase/nocobase/pull/12234))
- **[通知]** 在系统设置 › 通知中直接添加、修改和删除通知渠道并修改运行配置，页面样式和交互与邮箱一致；渠道改动、投递重试、频率限制和浏览器推送密钥保存后无需重启即可生效；新建邮件渠道会同时创建应用发件服务，密码重置和用户邀请也能使用。 ([#12235](https://github.com/nocobase/nocobase/pull/12235))
- **[配置]** 外观设置中的品牌水印现在可以上传图片或填写路径、链接替换，留空则不显示水印，并与 Logo 和浏览器标签图标统一排布。 ([#12255](https://github.com/nocobase/nocobase/pull/12255))
- **[用户]** 选人器按当前场景提供可用条件，并提示哪些已保存的条件缺少所需数据。 ([#12285](https://github.com/nocobase/nocobase/pull/12285))

### 🚀 优化

- **[客户端]** 手机端可用系统返回逐层关闭弹窗，也可拖动关闭导航和筛选抽屉。 ([#12209](https://github.com/nocobase/nocobase/pull/12209))
- **[备份]** 在装有原生 tar 和并行 gzip（`pigz`）的系统上，创建和解压大型备份更快；还原时需要额外一份备份大小的临时空间。 ([#12215](https://github.com/nocobase/nocobase/pull/12215))
- **[权限]**
  - 权限检查的底层调试视图将不受限角色或整表授权覆盖的操作显示为全部记录和字段，不再标为“conditional”；系统密钥的专属权限集不再显示为密钥持有者的角色。 ([#12219](https://github.com/nocobase/nocobase/pull/12219))
  - 权限编辑器在滚动时始终显示操作未生效的原因，分组标题与模块层级更清晰，半选框显示横杠、不可操作的勾选框显示为灰色，并优化了系统管理员和 API 密钥的说明文案。 ([#12237](https://github.com/nocobase/nocobase/pull/12237))
  - 共享规则和限制规则的「共享给」「适用于」显示必填星号，并与「业务对象」统一为红色星号。 ([#12270](https://github.com/nocobase/nocobase/pull/12270))
- **[API 密钥]**
  - 系统设置「API 密钥」新增「系统密钥 / 成员密钥审查 / 密钥规则」顶部标签页与「个人密钥」入口，个人设置更名为「个人 API 密钥」，「与我相同」关闭时给出开启指引，名称单元格整格可点击，变更记录支持权限差异优先折叠并展示创建、编辑、轮换与闲置停用明细。 ([#12223](https://github.com/nocobase/nocobase/pull/12223))
  - API 密钥的有效期和密钥规则中的时长改为与外观设置一致的浅灰分段选择，受规则限制的选项显示删除线，并支持方向键切换。 ([#12266](https://github.com/nocobase/nocobase/pull/12266))
- **[邮箱]** 邮箱页面的按钮、弹窗、标签页和表格与系统其他页面保持一致，并支持在页面上直接编辑邮箱运行配置。 ([#12225](https://github.com/nocobase/nocobase/pull/12225))
- **[配置]**
  - 界面与外观的默认色彩模式和主题改用与偏好设置相同的图示卡片，保存后右下角提示并自动刷新页面生效；自定义侧栏页脚改为专业版和企业版功能。 ([#12227](https://github.com/nocobase/nocobase/pull/12227))
  - 系统设置中的“界面与外观”页面更名为“外观”；在该页面可直接上传 Logo 和浏览器标签页图标，查看每张图片能否正常加载，并在浅色或深色、侧边栏展开或收起状态下预览页面。 ([#12241](https://github.com/nocobase/nocobase/pull/12241))
- **[HTTP API]** `nocobase openapi check` 会报告 CLI 命令与同 tag 其他命令分开归组的路由，并给出应添加的 `cliRoute({ command })`；知识库索引设置的命令归入 `kb`。 ([#12230](https://github.com/nocobase/nocobase/pull/12230))
- **[部署]**
  - 读取大型发布包的元数据更快，应用主进程占用的内存更少。 ([#12238](https://github.com/nocobase/nocobase/pull/12238))
  - 读取发布包时不再启动第二个 Node.js 进程：已安装 pigz 时使用 pigz 解压，内存占用减少约 100 MiB，并在不保留完整文件列表的情况下校验每个条目。 ([#12239](https://github.com/nocobase/nocobase/pull/12239))
  - 未安装 pigz 时，扫描大型发布包的速度更快。 ([#12252](https://github.com/nocobase/nocobase/pull/12252))
- **[Agent]** 可在业务操作中为角色和受限 API 密钥单独授予“使用 MCP”权限，与查看和管理 MCP 配置的权限分开。 ([#12240](https://github.com/nocobase/nocobase/pull/12240))
- **[应用模板]** 系统设置默认打开用户管理，菜单按账号、AI 与消息、数据与文件、应用与系统顺序排列，并将 MCP 收入 AI 子菜单。 ([#12254](https://github.com/nocobase/nocobase/pull/12254))
- **[界面]**
  - 邮箱、插件、数据库、文件存储设置页和「我的邮箱」中的刷新统一为操作区末尾带提示的图标按钮，刷新时图标旋转并忽略重复点击。 ([#12256](https://github.com/nocobase/nocobase/pull/12256))
  - 系统设置与个人设置中的说明和提示更简洁清晰，并提供前往偏好设置、系统设置地址、角色与权限及运行记录的独立入口。 ([#12267](https://github.com/nocobase/nocobase/pull/12267))
  - 系统设置中的筛选栏（API 密钥成员审查、定时任务、插件）统一为搜索框在前、灰色分段筛选和「重置」按钮；邮箱账号页在没有可选状态时隐藏状态栏。 ([#12268](https://github.com/nocobase/nocobase/pull/12268))
- **[通知]**
  - 通知和邮箱设置页的失败提示可以点关闭或查看失败记录来收起，直到再次出现新的失败才会重新显示。 ([#12259](https://github.com/nocobase/nocobase/pull/12259))
  - 通知设置页的刷新改为页头操作最右侧的图标按钮，悬停显示"刷新"提示，刷新时图标旋转并忽略重复点击。 ([#12263](https://github.com/nocobase/nocobase/pull/12263))
- **[Agent 运行器]**
  - 已连接的应用可通过 Runner 心跳获取主机 CPU 使用率、内存、交换空间、平均负载和运行时长。 ([#12265](https://github.com/nocobase/nocobase/pull/12265))
  - Agent Runner 现在会按心跳下发的磁盘剩余空间阈值清理工作目录和领取任务。 ([#12299](https://github.com/nocobase/nocobase/pull/12299))
- **[Skills]** 应用开发指引和界面示例在手机上默认保留表格并在表格内横向滚动，手机卡片改为按需选用。 ([#12274](https://github.com/nocobase/nocobase/pull/12274))
- **[用户]** 将系统设置中的「用户管理」统一精简为「用户」（繁体中文为「使用者」、日文为「ユーザー」、韩文为「사용자」），与其他系统设置菜单保持一致。 ([#12297](https://github.com/nocobase/nocobase/pull/12297))

### 🐛 修复

- **[用户]**
  - 接受邀请页为“姓名”“密码”标注必填，切换语言后错误提示随之切换；禁用操作被拒（如最后一位超级管理员）后无法在同一弹窗内重复提交；“撤销会话”确认框说明该账号会在所有浏览器和设备上退出登录。 ([#12214](https://github.com/nocobase/nocobase/pull/12214))
  - 保护超级管理员和服务账号，并将角色分配与邀请限制在操作者的授权范围内。 ([#12262](https://github.com/nocobase/nocobase/pull/12262))
  - 修复邀请时遗漏邮箱冲突、大角色成员筛选不完整及多标签页保存偏好时发生冲突的问题。 ([#12271](https://github.com/nocobase/nocobase/pull/12271))
  - 修复接受邀请后登录卡住、语言闪烁、偏好请求死循环、用户操作与表单重试卡死、单选角色为空、邀请数量限制、用户范围选择器问题以及多处翻译错误。 ([#12275](https://github.com/nocobase/nocobase/pull/12275))
  - 用户表单、邀请用户弹窗、知识库变更建议和实时示例新建任务表单的必填字段改为红色星号，并向读屏软件标明必填。 ([#12277](https://github.com/nocobase/nocobase/pull/12277))
- **[权限]**
  - 权限编辑器在模块或分组可开启的操作全部开启后显示为全选，再次点击可整组取消，用户管理的每个高危操作分别说明各自的风险。 ([#12216](https://github.com/nocobase/nocobase/pull/12216))
  - 为内置「成员」角色添加成员时只提供用户并说明原因；成员类型被拒绝时会提示具体原因，不再显示通用错误。 ([#12242](https://github.com/nocobase/nocobase/pull/12242))
  - 数据规则不再提供依赖缺失字段的范围，每次保存共享规则时都必须指定至少一个接收人。 ([#12243](https://github.com/nocobase/nocobase/pull/12243))
- **[认证]**
  - 身份认证设置中，单点登录或社交登录的提供方缺少客户端密钥等必填配置时不再显示为已开启，而是显示“待补全”并列出缺少的配置项。 ([#12220](https://github.com/nocobase/nocobase/pull/12220))
  - 加固登录安全：禁用和已删除的账号在所有入口都会被拒绝，限流按真实客户端地址计算，登录和账号安全变更都会记入审计，生产环境不再创建默认的 admin123 管理员。 ([#12269](https://github.com/nocobase/nocobase/pull/12269))
  - 修复了用户管理中的账号筛选和会话变更问题，并在账号绑定时隐藏配置不完整的登录提供商。 ([#12295](https://github.com/nocobase/nocobase/pull/12295))
  - 修改密码并退出其他设备后，当前设备保持登录并正确标记为“当前设备”；服务器短暂出错不再把你登出；设备列表需要重新登录时会直接提示，而不再显示反复失败的重试按钮。 ([#12296](https://github.com/nocobase/nocobase/pull/12296))
- **[Agent]** 支持移动端 Agent 对话面板右滑关闭、历史会话分层返回以及全屏打开后的正常逐级回退。 ([#12249](https://github.com/nocobase/nocobase/pull/12249))
- **[应用模板]**
  - 在手机上唤起软键盘时，顶部应用栏和页面标题栏始终留在屏幕上，Agent 面板也会贴合键盘上方的可见区域。 ([#12250](https://github.com/nocobase/nocobase/pull/12250))
  - 手机端打开系统设置时显示可搜索的设置目录，任意设置页的返回箭头都会回到该目录，系统设置和个人设置目录都可一步返回离开前的页面。 ([#12251](https://github.com/nocobase/nocobase/pull/12251))
- **[配置]** 「界面与外观」页中「系统设置入口」和「个人设置打开方式」的选项文字改为垂直居中。 ([#12257](https://github.com/nocobase/nocobase/pull/12257))
- **[邮箱]**
  - 防护恶意邮件 HTML、跨站绑定邮箱、明文保存凭据、未加密或指向内网的 IMAP/SMTP 连接，以及越权访问他人草稿与私有邮件数据。 ([#12261](https://github.com/nocobase/nocobase/pull/12261))
  - 修复并发操作时邮件发送中断、附件缺失和邮箱同步失败的问题。 ([#12272](https://github.com/nocobase/nocobase/pull/12272))
  - 修复团队邮箱内联图片裂图、选择初始同步日期时崩溃，以及转发或重新加载未下载正文的邮件的问题；邮箱设置可查看服务商配置键，多个 Gmail 推送地址逐条标注服务商，配置冲突后保留表单并补齐字段校验。 ([#12276](https://github.com/nocobase/nocobase/pull/12276))
- **[通知]** 修复通知设置页刷新或更新加载状态时，表格行与已打开的行操作菜单被卸载重置的问题。 ([#12280](https://github.com/nocobase/nocobase/pull/12280))
- **[Agent 运行器]** 单应用执行机偶发提前唤醒后会立即重新领取任务，Mac 执行机上报的可用内存也更准确。 ([#12293](https://github.com/nocobase/nocobase/pull/12293))

## [nocobase-v3-beta/2026-12-17.2](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-12-17.2)

### 🎉 新特性

- **[应用基础]** 插件可向其他插件的 CLI 主题追加命令、向其布局路由挂载子页面，缺少目标插件时仍可查看 CLI 帮助。 ([#12212](https://github.com/nocobase/nocobase/pull/12212))

### 🚀 优化

- **[应用托管]** App Host 可以只恢复完整备份中的文件，不改动其中的数据库。 ([#12193](https://github.com/nocobase/nocobase/pull/12193))
- **[命令行]** 应用发布包可使用系统 tar 和可选的 pigz 加速打包和安装，并在解压前拦截不安全的条目。 ([#12210](https://github.com/nocobase/nocobase/pull/12210))
- **[组织]**
  - 将系统设置中的组织相关页面收拢为默认折叠的「组织」子菜单。 ([#12224](https://github.com/nocobase/nocobase/pull/12224))
  - 新建应用不再默认预装并启用组织插件，需要时按需安装并注册 `@nocobase/app-plugin-organization`。 ([#12226](https://github.com/nocobase/nocobase/pull/12226))

### 🐛 修复

- **[Agent 运行器]** ACP 任务现在会提示额度耗尽，Antigravity 按模型组显示额度用量，并在运行中断时保留已消耗的词元数。 ([#12196](https://github.com/nocobase/nocobase/pull/12196))
- **[备份]** 备份和还原 KingbaseES 租户时只处理该租户的 Schema，同库其他租户的数据保持不变。 ([#12218](https://github.com/nocobase/nocobase/pull/12218))
- **[Skills]** 避免 `pnpm install` 在 `.agents/skills/` 内生成 `node_modules` 符号链接，解决部分编程 Agent 启动扫描技能目录超时的问题。 ([#12221](https://github.com/nocobase/nocobase/pull/12221))
- **[Agent]** 在「我的对话」用其他 Agent 新建对话后，侧边面板的新对话会默认选中该 Agent，刷新后也会保留。 ([#12222](https://github.com/nocobase/nocobase/pull/12222))

## [nocobase-v3-beta/2026-12-17.1](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-12-17.1)

### 🎉 新特性

- **[组织]** 支持管理部门和成员、为部门分配角色，并根据用户所属部门控制其可访问的数据范围。 ([#12195](https://github.com/nocobase/nocobase/pull/12195))
- **[配置]** 服务端插件可为配置组添加独立校验和密钥规则的服务商类型，管理员可通过命令行查看可用类型和写入位置。 ([#12201](https://github.com/nocobase/nocobase/pull/12201))
- **[Agent]** 应用可将有权查看的页面记录自动关联到新对话，自定义关联记录的打开方式，并使用面板默认 Agent 或指定的 Chat Agent ID 发起对话。 ([#12205](https://github.com/nocobase/nocobase/pull/12205))

### 🚀 优化

- **[应用模板]** 设置侧边栏默认平铺展示常规设置项并将 AI 收纳为默认折叠的子菜单，移除「设置菜单样式」三选一开关并改为可自由组合的菜单原语（`item`、`submenu`、`group`、`divider`），同时统一设置菜单与主导航的行高间距。 ([#12187](https://github.com/nocobase/nocobase/pull/12187))
- **[通知]** 通知标题和正文各有一个“插入变量”菜单，可按分组和名称选择变量并插入对应字段。 ([#12191](https://github.com/nocobase/nocobase/pull/12191))
- **[Skills]** 在 `nocobase plugin register` 和 `plugin inspect` 中为已废弃插件输出警告，并不再引导 Agent 为新需求安装已废弃的审批和任务中心插件。 ([#12192](https://github.com/nocobase/nocobase/pull/12192))
- **[配置]** 统一的应用配置页和只读接口已移除，请在系统设置中管理外观和邮箱，通过本地命令行查看配置与节点状态。 ([#12197](https://github.com/nocobase/nocobase/pull/12197))
- **[命令行]** 开发者可为 CLI 命令同时指定多项必需权限，只有权限齐全的调用者才能看到命令，Agent 直接调用时也须满足相同要求。 ([#12204](https://github.com/nocobase/nocobase/pull/12204))
- **[Agent]** 刷新后对话面板会恢复到原来的位置，面板的对话列表可全屏打开，未读对话只在标题后显示一个圆点，应用还可以设置对话图标和随语言切换的工具名称。 ([#12206](https://github.com/nocobase/nocobase/pull/12206))

### 🐛 修复

- **[应用托管]** App Host 的默认 404 响应不再列出管理路由，命令行在缺少商业数据库驱动时会显示 Pro 私有仓库地址。 ([#12198](https://github.com/nocobase/nocobase/pull/12198))
- **[审计]** 审计日志现在会显示权限集标识，并默认遮盖访问密钥和签名密钥。 ([#12199](https://github.com/nocobase/nocobase/pull/12199))
- **[数据库]** 修复了 PostgreSQL 中关联或显式索引与主键或唯一约束共用同一列时迁移失败的问题。 ([#12200](https://github.com/nocobase/nocobase/pull/12200))
- **[配置]**
  - 宽屏下，「界面与外观」页面的保存栏与表单对齐，不再延伸到实时预览下方。 ([#12202](https://github.com/nocobase/nocobase/pull/12202))
  - 通过别名保存提供商设置时会遵守字段锁定规则，切换提供商类型时命令行也会提示新类型下的敏感值。 ([#12208](https://github.com/nocobase/nocobase/pull/12208))
- **[组织]** 成员页空组织提示的按钮改为「前往部门」，与所打开页面的名称一致。 ([#12203](https://github.com/nocobase/nocobase/pull/12203))

## [nocobase-v3-beta/2026-12-16.3](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-12-16.3)

### 🎉 新特性

- **[邮箱]** 在「系统设置 › 邮箱」中即可添加、编辑和停用邮件服务商，并修改同步和推送设置，无需修改 config.yml 或重启；原「邮件」相关页面统一更名为「邮箱」。 ([#12177](https://github.com/nocobase/nocobase/pull/12177))
- **[通知]** 支持按渠道和语言分别编辑适用的通知模板，邮件仅包含模板中写入的链接。 ([#12189](https://github.com/nocobase/nocobase/pull/12189))

### 🚀 优化

- **[权限]** 统一权限编辑器中「业务操作」与「系统设置」的四列网格对齐方式，提升跨模块浏览一致性。 ([#12176](https://github.com/nocobase/nocobase/pull/12176))
- **[应用模板]** 移除左侧边栏底部页脚中重复的上下内边距，缩小底部留白并保持图标对齐。 ([#12180](https://github.com/nocobase/nocobase/pull/12180))

### 🐛 修复

- **[备份]** 应用版本无法确认支持按 Schema 备份和还原时，App Host 会拒绝 PostgreSQL 部署、备份或还原操作，已运行的应用保持在线。 ([#12155](https://github.com/nocobase/nocobase/pull/12155))
- **[应用模板]** 浏览器标签页图标与 NocoBase 官网保持一致，并修正图标比例。 ([#12172](https://github.com/nocobase/nocobase/pull/12172))
- **[邮箱]** 保存邮箱设置时，即使内容没有变化也会提示设置已过期或无法保存；被环境变量覆盖的旧保存值会被正确替换；新增的邮箱服务商不能与已有服务商的显示名称重复。 ([#12188](https://github.com/nocobase/nocobase/pull/12188))

## [nocobase-v3-beta/2026-12-16.2](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-12-16.2)

### 🚀 优化

- **[Agent]** 为 Chat Agent 补齐操作权限校验，新增「跟随当前用户（仅业务操作）」权限范围，在 API 密钥与 Agent 权限表中将仅限人工操作改为原位小人图标与提示展示，并将 Agent 编辑升级为复用了角色权限组件的双 Tab 子页面。 ([#12163](https://github.com/nocobase/nocobase/pull/12163))

### 🐛 修复

- **[验证码]** 修复在全新 PostgreSQL 数据库上安装验证码插件时应用启动失败的问题。 ([#12168](https://github.com/nocobase/nocobase/pull/12168))

## [nocobase-v3-beta/2026-12-16.1](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-12-16.1)

### 🎉 新特性

- **[备份]** 现在可以单独备份和还原应用的本地文件，外部数据库和远程存储保持不变。 ([#12130](https://github.com/nocobase/nocobase/pull/12130))
- **[Agent]**
  - 在对话输入框中选择推理强度和 Coding Agent 的执行机，已有对话可在发送下一条消息时切换到其他执行机；窄屏下这些选项收进一个「会话选项」按钮。 ([#12145](https://github.com/nocobase/nocobase/pull/12145))
  - 启用 Agents 插件的应用现在会在用户菜单提供「在 agent 中使用」入口，支持独立品牌的应用 CLI 分发、默认 Skill 与基于权限的接入引导。 ([#12153](https://github.com/nocobase/nocobase/pull/12153))
- **[配置]** 可在系统设置中修改应用名称、Logo、主题、布局和默认语言，并可将该权限授予角色。 ([#12166](https://github.com/nocobase/nocobase/pull/12166))

### 🚀 优化

- **[应用托管]** 部署大型应用发布包时，解压更快，峰值内存占用更低。 ([#12143](https://github.com/nocobase/nocobase/pull/12143))
- **[应用模板]** 统一首页与系统设置页的侧边栏底部样式，展示 CE/Pro/EE 版本标识与版本号，并对齐底部系统设置入口。 ([#12157](https://github.com/nocobase/nocobase/pull/12157))
- **[配置]** 角色和权限中不再列出「应用配置」；登录用户知道地址即可打开这个只读页面。 ([#12165](https://github.com/nocobase/nocobase/pull/12165))

### 🐛 修复

- **[Agent]** Agent 面板中的上下文标签会先占满可用宽度再截断，已发送消息下方的长上下文也不再被切掉开头。 ([#12115](https://github.com/nocobase/nocobase/pull/12115))
- **[权限]** 在同一事务中批量创建用户时，分配默认权限所需的内存更少。 ([#12137](https://github.com/nocobase/nocobase/pull/12137))
- **[命令行]** 本地 Default 应用的部署包现在会包含工作区最新的服务端改动和本地链接的插件。 ([#12146](https://github.com/nocobase/nocobase/pull/12146))
- **[Agent 运行器]** Codex 任务在发送提示词前遇到启动卡死时会自动重试一次，启动失败时会指出卡住的步骤。 ([#12152](https://github.com/nocobase/nocobase/pull/12152))
- **[认证]** 修复身份认证设置页点击「如何开启」后，单点登录、社交账号、两步验证和通行密钥的引导页打不开的问题。 ([#12164](https://github.com/nocobase/nocobase/pull/12164))

## [nocobase-v3-beta/2026-12-15.2](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-12-15.2)

### 🎉 新特性

- **[备份]** 使用 PostgreSQL 的托管租户可以单独备份和还原自己的 Schema，同库其他租户可继续使用。 ([#12140](https://github.com/nocobase/nocobase/pull/12140))

### 🚀 优化

- **[客户端]** 即使 WebSocket 连接缓慢或被阻断，已登录用户也能直接进入应用；原先的全屏"连接失败"页改为带重试操作、不阻断页面的网络状态提示。 ([#12132](https://github.com/nocobase/nocobase/pull/12132))
- **[配置]** 运行时配置默认保存到数据库；「应用配置」页面改为只读，不再出现在菜单中。 ([#12134](https://github.com/nocobase/nocobase/pull/12134))
- **[Agent]** 对话侧边面板的 Agent 选择器移到输入框工具栏，与全屏会话页一致；新对话和已有对话都使用同一个无搜索、无分组的平铺 Agent 列表。去掉了 Chat Agent / Coding Agent 模式切换：会话列表展示全部会话，新对话可直接选择任意 Agent。 ([#12136](https://github.com/nocobase/nocobase/pull/12136))

### 🐛 修复

- **[Agent]** Chat Agent 单轮达到步数上限时显示为“已暂停”并提供“继续”按钮；Agent 虚拟 Shell 中写入 /dev/null 的命令不再失败。 ([#12116](https://github.com/nocobase/nocobase/pull/12116))
- **[命令行]**
  - 命令行按可选权限过滤可用命令，并显示未通过校验的字段。 ([#12117](https://github.com/nocobase/nocobase/pull/12117))
  - 修复了生产构建中插件使用 TypeScript 6 检查脚本时误报内置类型缺失的问题。 ([#12118](https://github.com/nocobase/nocobase/pull/12118))
- **[用户]** 新建、编辑用户或接受邀请时，用户名不符合规则会在用户名输入框下方说明原因，不再返回服务器错误；保存结果未知时提供"重试"。 ([#12131](https://github.com/nocobase/nocobase/pull/12131))
- **[权限]** 编辑角色时，勾选高危权限会在确认弹窗中显示权限说明，确认后仍可在该权限旁查看。 ([#12135](https://github.com/nocobase/nocobase/pull/12135))

## [nocobase-v3-beta/2026-12-15.1](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-12-15.1)

### 🚀 优化

- **[配置]** 应用配置页改为可折叠的配置段侧栏，可收起为图标栏；选择配置段时保留搜索与筛选，保存前可查看改动清单，未保存离开时会先确认。 ([#12122](https://github.com/nocobase/nocobase/pull/12122))

### 🐛 修复

- **[通知]** 变量名带点的通知类型（如 `{{document.title}}`）又可以保存默认文案了。 ([#12099](https://github.com/nocobase/nocobase/pull/12099))
- **[命令行]** 后端首次启动失败或端口冲突时，`nocobase dev` 会停止运行并避免把请求转发给其他应用，热更新时的代码错误修复后可继续使用原地址。 ([#12121](https://github.com/nocobase/nocobase/pull/12121))

## [nocobase-v3-beta/2026-12-14.1](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-12-14.1)

### 🎉 新特性

- **[认证]**
  - 支持使用 LDAP 或 Microsoft Active Directory 域账号登录，首次登录自动创建用户，并可将目录组映射为权限集。 ([#11914](https://github.com/nocobase/nocobase/pull/11914))
  - 新增登录方式的插件可以通过受支持的认证接口，在自己的数据库事务中创建、关联和锁定用户与账号，并照常执行认证钩子。 ([#12052](https://github.com/nocobase/nocobase/pull/12052))
  - 身份认证设置页的「登录页显示什么」会以配置的名称列出 LDAP 等登录方式，并标出已启用但应用登录页未显示的方式。 ([#12054](https://github.com/nocobase/nocobase/pull/12054))
  - LDAP 登录可以向要求客户端证书的目录（如 Google Workspace 安全 LDAP）出示客户端证书。 ([#12057](https://github.com/nocobase/nocobase/pull/12057))
- **[用户]**
  - 用户管理现在可以邀请用户并管理未接受的邀请、重置密码和删除用户，列表显示用户名和创建时间并支持排序、刷新和手机卡片视图，操作被拒绝时会说明具体原因。 ([#12009](https://github.com/nocobase/nocobase/pull/12009))
  - 服务端插件可以订阅账号停用、启用和删除事件，事件在事务提交后发出。 ([#12015](https://github.com/nocobase/nocobase/pull/12015))
- **[Agent]**
  - 用量页现将 Chat Agent 对话与 Coding Agent 运行一并统计。删除模型服务或对话后，历史用量仍然保留。所有模型均可设置缓存单价、币种和备注，多人同时改价也不会互相覆盖。 ([#12012](https://github.com/nocobase/nocobase/pull/12012))
  - 业务页面可以在自己的业务范围内打开 Agent 面板，并显示专属的说明和示例；再次打开时会复用空白或正在进行的会话，不再在历史中堆积未命名对话。 ([#12090](https://github.com/nocobase/nocobase/pull/12090))
- **[应用模板]**
  - 可在 `config.yml` 中配置系统设置入口的位置（侧栏、右上角或隐藏），用自己的 Logo、图标和侧栏页脚完成品牌定制，并可在设置菜单中通过搜索框和可折叠分组更快找到设置项。 ([#12013](https://github.com/nocobase/nocobase/pull/12013))
  - 可配置设置菜单的分组方式（可折叠、分组或子菜单）和侧边栏样式（贴边、浮动或内嵌），设置搜索框固定在菜单上方。 ([#12043](https://github.com/nocobase/nocobase/pull/12043))
- **[配置]**
  - 插件现在可以通过注册表扩展自定义运行时配置存储后端并由 `config.store.type` 选择，同时移除内置的 `file` 配置存储。 ([#12019](https://github.com/nocobase/nocobase/pull/12019))
  - 新增「系统设置 › 应用配置」页面：查看所有运行时配置及其来源，预检后在线修改并恢复默认值，重启实例，并查看各实例的同步状态。 ([#12071](https://github.com/nocobase/nocobase/pull/12071))
  - 管理员可通过配置 API 或命令行新增、替换和重置命名邮件发送器、通知通道及邮件提供商，凭据在运行时配置存储中加密保存。 ([#12082](https://github.com/nocobase/nocobase/pull/12082))
  - 管理员可通过配置接口查看命名条目组，并管理本地文件系统、S3 和阿里云 OSS 磁盘。 ([#12091](https://github.com/nocobase/nocobase/pull/12091))
  - 应用配置按配置段组织并支持跨段搜索，管理员可在页面上添加、编辑、替换和删除邮箱服务商、系统发信方、通知渠道和存储磁盘。 ([#12092](https://github.com/nocobase/nocobase/pull/12092))
  - 应用配置为界面与外观（含实时预览）、邮箱（含 OAuth 回调地址）、文件存储（可设为默认磁盘并测试连通性）和通知渠道提供专属面板，邮件、文件存储和通知设置页可直接跳转到对应配置。 ([#12101](https://github.com/nocobase/nocobase/pull/12101))
- **[命令行]** 配置命令会自动选择写入目标、报告被覆盖的写入，并支持经过校验的 JSON 批量修改。 ([#12031](https://github.com/nocobase/nocobase/pull/12031))
- **[通知]** 新应用默认启用浏览器推送，并支持部署在 /main 等子路径下；过长的消息会自动截短而不再发送失败，每人最多 20 台设备，退出登录时会清理当前浏览器。 ([#12051](https://github.com/nocobase/nocobase/pull/12051))
- **[应用托管]** Host 管理端可以结合非活跃版本和持续的内存压力判断回收时机，并在恢复应用时保留正常运行的实例。 ([#12072](https://github.com/nocobase/nocobase/pull/12072))
- **[权限]**
  - 页面可凭多项权限中的任意一项打开，API 密钥和应用内智能体无法再使用页面权限。 ([#12077](https://github.com/nocobase/nocobase/pull/12077))
  - 角色编辑器将权限草稿与成员分开，按插件声明列出页面访问、业务操作和系统设置，并可撤销它自动做出的联动修改。 ([#12085](https://github.com/nocobase/nocobase/pull/12085))
  - 运行 `nocobase authorization check`，可在启动应用前发现页面权限与操作权限配置中的问题。 ([#12110](https://github.com/nocobase/nocobase/pull/12110))

### 🚀 优化

- **[Agent]**
  - Agent 侧边面板与"我的对话"不再同时显示同一会话，"在侧栏中打开"会保持面板展开，面板可拖拽调整宽度；"我的对话"全宽显示并支持搜索、筛选和行内操作；个人设置 › Agent 新增运行环境偏好，用量与运行环境展示更清晰。 ([#12008](https://github.com/nocobase/nocobase/pull/12008))
  - Agent 设置现可分别授权业务、多门户和系统操作，个人页面只显示本人数据。 ([#12086](https://github.com/nocobase/nocobase/pull/12086))
- **[应用模板]**
  - 个人设置中的偏好设置提供可搜索的语言列表以及颜色模式和主题预览，颜色模式和主题现在随账号同步到其他浏览器和标签页。 ([#12010](https://github.com/nocobase/nocobase/pull/12010))
  - 首页的内置能力卡片改为直接打开对应功能页面，并且只显示当前用户能使用的能力。 ([#12017](https://github.com/nocobase/nocobase/pull/12017))
- **[通知]**
  - 站内信改为铺满内容区的双栏工作台，列表顶部为待处理、未读、全部页签和一个类型下拉；顶栏气泡加载失败时可重试，“全部标为已读”失败时会提示。 ([#12014](https://github.com/nocobase/nocobase/pull/12014))
  - 个人通知设置会显示你的接收方式，每个开关单独保存，不再显示未使用的渠道列，适配手机屏幕，并在此浏览器无法接收推送时给出明确说明。 ([#12026](https://github.com/nocobase/nocobase/pull/12026))
  - 系统设置 › 通知以只读方式展示渠道及其配置问题并提供 config.yml 配置指引，通知类型按消息族分列并支持文案实时预览，发送记录改为按页码分页。 ([#12028](https://github.com/nocobase/nocobase/pull/12028))
- **[认证]** 身份认证设置页可以继续添加登录提供方，隐藏插件内部使用的提供方，向导页的面包屑经过「身份认证」；账号与安全页在解绑和退出其他设备前确认，加载和失败时如实提示；插件文案已翻译为全部语言。 ([#12016](https://github.com/nocobase/nocobase/pull/12016))
- **[邮件]**
  - 邮件里的下拉列表改用与应用其他位置一致的选择器，邮件页的筛选条件收进一行。 ([#12018](https://github.com/nocobase/nocobase/pull/12018))
  - 邮箱接入页面改为只读展示服务商和运行配置，标出需关注的问题并说明如何修改；账号可按全部状态筛选并分页，日志时间窗口翻页不变，重试或取消成员任务前会先确认。 ([#12089](https://github.com/nocobase/nocobase/pull/12089))
  - 个人设置 › 邮箱账号仅对有邮件权限的成员显示，未保存的签名、模板和标签在离开前会二次确认，连接账号、搜索与编辑签名、模板和链接在桌面和手机上都更顺手。 ([#12097](https://github.com/nocobase/nocobase/pull/12097))
  - 邮件工作台新增批量操作、悬停快捷操作、筛选浮层、侧栏计数和分页浏览；团队邮件新增已读、文件夹和星标筛选、操作确认、窄屏卡片列表，以及可下载附件、可切换上一封/下一封的详情抽屉。签名和模板中的图片改为以内联附件发送，Gmail 等邮件客户端可以正常显示。 ([#12098](https://github.com/nocobase/nocobase/pull/12098))
- **[配置]**
  - 用一条命令确认配置写入目标和版本号，按配置段查找设置，并在修改失败时获得修复指引。 ([#12030](https://github.com/nocobase/nocobase/pull/12030))
  - 管理员现在可以在应用配置页面在线实时编辑客户端布局、Logo 变体和侧边栏页脚配置，并提供多语言说明及由服务端枚举驱动的默认配色与主题下拉选择。 ([#12084](https://github.com/nocobase/nocobase/pull/12084))
- **[验证码]** 新建应用不再预装身份验证插件；需要验证码或二次验证时请按需安装。 ([#12033](https://github.com/nocobase/nocobase/pull/12033))
- **[数据库浏览器]** 系统设置中的「数据库」页面现可查看表注释、字段描述、默认值与属性、索引、约束和视图 SQL，新增按需加载的物理结构视图与刷新按钮，侧栏或 Agent 面板展开时字段表不再错位，并能准确说明数据库错误，不再一律提示数据库不可达。 ([#12034](https://github.com/nocobase/nocobase/pull/12034))
- **[服务端]**
  - 独立服务代理可以连接插件校验过的地址，同时仍按原主机名校验 HTTPS 证书。 ([#12038](https://github.com/nocobase/nocobase/pull/12038))
  - 管理员可以直接设置尚未赋值的运行时配置项，并通过命令行查出插件缺少的配置段。 ([#12075](https://github.com/nocobase/nocobase/pull/12075))
- **[客户端]**
  - 弹层可以在当前地址写入浏览器历史条目，用返回即可关闭，不会弹出页面的未保存修改确认。 ([#12039](https://github.com/nocobase/nocobase/pull/12039))
  - 插件开发者可以统一注册应用配置表单，并在客户端关闭时自动注销。 ([#12114](https://github.com/nocobase/nocobase/pull/12114))
- **[Skills]** 应用、本地插件和门户的 lint 现在会提示手写的业务列表、状态标签和表单。 ([#12042](https://github.com/nocobase/nocobase/pull/12042))
- **[API 密钥]**
  - 现在可以显式授予个人和系统 API 密钥只读访问用户目录的权限，账号变更仍仅限人工登录后操作。 ([#12053](https://github.com/nocobase/nocobase/pull/12053))
  - API 密钥权限编辑器与角色编辑器保持一致：页面访问和仅限登录人的操作不再列出，改在折叠清单中说明；系统密钥也提供「只读」和「清空」快捷设置。 ([#12088](https://github.com/nocobase/nocobase/pull/12088))
- **[文件]** 设置页面可在保存前按存储驱动的同一套规则校验文件存储磁盘配置。 ([#12058](https://github.com/nocobase/nocobase/pull/12058))
- **[用户]** 管理员可以分别设置用户管理页面的访问权限和各角色可查看或管理的账号范围，并可显式授予 API 密钥用户目录只读权限。 ([#12078](https://github.com/nocobase/nocobase/pull/12078))
- **[权限]**
  - 管理员可在数据规则中选择指定记录，在默认访问覆盖较窄的角色范围时看到提醒，且仅能通过登录会话管理规则。 ([#12081](https://github.com/nocobase/nocobase/pull/12081))
  - 管理员可以分别授予设置页面访问权限和接口操作权限，智能体只能提议修改知识库内容。 ([#12083](https://github.com/nocobase/nocobase/pull/12083))
  - 角色与 API 密钥权限编辑器更简洁：去掉各类计数，统一可折叠分组，「查看」与其他操作并列，系统设置改用「进入页面」开关和对齐的操作网格，并适配窄屏。 ([#12096](https://github.com/nocobase/nocobase/pull/12096))
  - 新建角色改为与其他角色操作一致的弹窗，角色成员改为与权限并列的标签页，以简洁表格展示并显示成员邮箱，手机上显示为卡片。 ([#12103](https://github.com/nocobase/nocobase/pull/12103))
  - 权限检查改为按角色编辑器相同的标签页展示成员或 API 密钥的实际权限，说明数据范围的记录来源，标出打开为空的页面和没有可用页面的操作，并新增配置健康检查，列出已失效的授权和页面。 ([#12105](https://github.com/nocobase/nocobase/pull/12105))

### 🐛 修复

- **[应用基础]** 插件设置页为每条命令提供独立的复制按钮，复制更新或修复命令不会再连带停用插件，并会说明插件暂时无法停用的原因。 ([#12007](https://github.com/nocobase/nocobase/pull/12007))
- **[认证]**
  - 身份认证设置页的「登录页显示什么」现在会列出其他插件加到登录页的登录方式，例如平台单点登录。 ([#12023](https://github.com/nocobase/nocobase/pull/12023))
  - LDAP 登录会精确比较用户组 DN，拒绝无法生效的配置重载和与其他登录方式重复的 provider id，连接测试还会报告有歧义的用户组映射和拒绝简单绑定的目录。 ([#12055](https://github.com/nocobase/nocobase/pull/12055))
- **[应用模板]**
  - 系统设置菜单默认展开所有分组，切换设置页面时保持你折叠或展开的分组状态。 ([#12025](https://github.com/nocobase/nocobase/pull/12025))
  - 设置菜单使用 submenu 样式时，过长的分类名改为单行省略显示，不再折行挤到下一项。 ([#12045](https://github.com/nocobase/nocobase/pull/12045))
  - 新建应用的系统设置中不再出现空的流程管理页面，设置模块会在标题下显示说明，列表的自定义空状态不再多出一段空白。 ([#12063](https://github.com/nocobase/nocobase/pull/12063))
- **[Agent]**
  - 在线 Agent 会保留当前页面选定的技能，并在达到单轮步数上限时说明原因。 ([#12029](https://github.com/nocobase/nocobase/pull/12029))
  - 修复 AI 系统设置各页：操作按实际权限显示，可重新设置团队默认 Agent，模型服务与运行环境设置不再丢失输入，技能草稿不再被静默清空，模型服务、运行环境和技能列表支持搜索、筛选与分页。 ([#12035](https://github.com/nocobase/nocobase/pull/12035))
- **[通知]**
  - 切换标签页或窗口时，站内信角标不再重新请求未读数；新消息到达时角标即时更新。 ([#12046](https://github.com/nocobase/nocobase/pull/12046))
  - 自定义名称的通知渠道不再泄露 Webhook 令牌及短信、邮件凭据；同时发送超过四封邮件时不再丢信，并复用 SMTP 连接；飞书、钉钉与短信发送能正确处理 Markdown、限流和服务商错误。 ([#12049](https://github.com/nocobase/nocobase/pull/12049))
  - 发送记录对收件人邮箱和手机号脱敏、不再保存或显示服务商的原始错误文本，敏感通知操作按用户限流；投递在执行实例丢失租约或所有渠道停用时不再重复发送或一直挂起。 ([#12050](https://github.com/nocobase/nocobase/pull/12050))
- **[文件]**
  - 文件存储不再返回上传位置之外的文件，所有存储文件都以下载方式打开而不会在浏览器中渲染，上传遵循各存储盘的文件大小上限；新建应用不再出现空 S3 存储盘告警，默认存储盘配置有误时应用也能正常启动。 ([#12048](https://github.com/nocobase/nocobase/pull/12048))
  - 文件存储设置页的表格适配屏幕宽度；刷新失败时保留已加载的数据；可在列表中检查单个或全部磁盘；显示 OSS 自定义域名、可复制的完整配置示例以及检查失败后残留的文件，并修正了各界面语言的文案。 ([#12061](https://github.com/nocobase/nocobase/pull/12061))
- **[审计]** 审计日志现在会对配置变更脱敏、在门户路由上记录角色、保留状态码和国家代码等业务字段并隐藏更多凭据，同时记录写入失败和被丢弃的事件。 ([#12056](https://github.com/nocobase/nocobase/pull/12056))
- **[命令行]** 开发者可以在源码工作区的应用目录外执行插件移除命令，文件存储页面的类型检查也不会再引入服务端类型。 ([#12070](https://github.com/nocobase/nocobase/pull/12070))
- **[Agent 运行器]** 即使服务商返回 HTTP 429，执行机也能将用量已达上限的提示识别为额度用完。 ([#12076](https://github.com/nocobase/nocobase/pull/12076))
- **[配置]**
  - 管理员现在可以通过开关和数字框编辑自动登录和模型令牌上限，并查看哪些改动需要重启才能生效。 ([#12079](https://github.com/nocobase/nocobase/pull/12079))
  - 即使环境变量设置了 config.yml 发信方的某个字段，也可以在线切换其类型；配置页会把发信方错误标在具体字段上，默认发信方显示为下拉选择，引用的分组为空时给出添加指引。 ([#12100](https://github.com/nocobase/nocobase/pull/12100))
- **[邮件]** 无需邮件页面权限即可在个人设置中绑定自己的邮箱，管理员还可单独授予发信和团队邮件处理权限。 ([#12080](https://github.com/nocobase/nocobase/pull/12080))

## [nocobase-v3-beta/2026-12-11.1](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-12-11.1)

### 🎉 新特性

- **[Agent]**
  - 使用 Ollama Cloud 模型服务的聊天 Agent 现在可以用已配置的服务密钥搜索网页。 ([#11960](https://github.com/nocobase/nocobase/pull/11960))
  - 在执行机上启用 Command Code 后，可在编码 Agent 和 ACP 个人会话中使用它。 ([#11989](https://github.com/nocobase/nocobase/pull/11989))
  - 现在可以在执行机上启用 TRAE CLI，也可以在个人 ACP 会话中使用它。 ([#11990](https://github.com/nocobase/nocobase/pull/11990))
- **[配置]**
  - 构建时导出不含配置值的应用配置规则清单，并提示不属于所选驱动的字段。 ([#11969](https://github.com/nocobase/nocobase/pull/11969))
  - 新增运行时配置存储，默认关闭；部署方开启后，可在应用运行期间保存支持修改的配置。 ([#11975](https://github.com/nocobase/nocobase/pull/11975))
  - 可以通过 `/api/config` 或 `config set --target store` 查看和修改运行中应用的配置，了解每个值的来源和修改何时生效，并用 `config status` 查看各实例的配置状态；运行时配置存储默认关闭，可通过 `config.store.type: database` 开启。 ([#11981](https://github.com/nocobase/nocobase/pull/11981))
- **[命令行]** 无需启动服务，即可通过命令行检查和导出应用的 OpenAPI 文档。 ([#11971](https://github.com/nocobase/nocobase/pull/11971))
- **[应用托管]**
  - App Host 在应用配置改动前先由运行中的应用检查，保留上一份配置以便回退，报告哪些配置等待重启，并允许单机托管的应用自行重启。 ([#11980](https://github.com/nocobase/nocobase/pull/11980))
  - App Host 运维人员可以在容量不足时保留闲置应用，并检查是否还能启动一个应用。 ([#11996](https://github.com/nocobase/nocobase/pull/11996))

### 🚀 优化

- **[Skills]**
  - 应用开发 Skill 的前端工作现在从简短的 UI 底线清单和按页面模式组织的界面参考示例开始，并以一份前端判定文件评判页面；默认模板的 lint 会检查写死的颜色、其他图标库、用 Badge 显示状态和浏览器原生校验。 ([#11943](https://github.com/nocobase/nocobase/pull/11943))
  - 生成应用时可检查业务只读接口的开放声明，内置 Agent 会说明接口何时未向它开放。 ([#11967](https://github.com/nocobase/nocobase/pull/11967))
- **[命令行]** OpenAPI 命令提供更清晰的业务动作修复提示并精简日志，导出帮助说明如何与运行中应用的会话 Cookie 名称保持一致。 ([#11977](https://github.com/nocobase/nocobase/pull/11977))
- **[配置]** 已保存的敏感配置无法用当前密钥解密时，应用仍可正常启动：该项回到默认值，日志和 `config check` 会指出该项；插件改名或删除配置字段时也可以迁移已保存的值。 ([#11984](https://github.com/nocobase/nocobase/pull/11984))
- **[应用模板]** 将默认 NocoBase 3 应用模板版本调整为从 `3.0.0-beta.1` 开始，避免与 NocoBase 2 混淆。 ([#11992](https://github.com/nocobase/nocobase/pull/11992))

### 🐛 修复

- **[知识库]** 修复演示模式下知识库空间和文档页面无法显示索引状态的问题。 ([#11959](https://github.com/nocobase/nocobase/pull/11959))
- **[Agent]**
  - 已有对话的所选模型不可用时，会使用允许清单中的首个可用模型继续对话，若没有可用模型则返回明确的错误。 ([#11961](https://github.com/nocobase/nocobase/pull/11961))
  - 通过配置 API 刷新已有对话的允许模型清单并选用新启用的模型，同时保留已保存的提示词和工具。 ([#11962](https://github.com/nocobase/nocobase/pull/11962))
- **[命令行]** 配置命令行会遮盖更多连接凭据，允许在空 YAML 节下写入子项，并在成功读取时返回 JSON 状态 `success`。 ([#11968](https://github.com/nocobase/nocobase/pull/11968))
- **[Agent 运行器]** 保留 ACP Agent 为对话工具步骤报告的操作分类和文件位置。 ([#11988](https://github.com/nocobase/nocobase/pull/11988))
- **[服务端]** 修复未提供配置节点 ID 时子应用部署失败的问题。 ([#11999](https://github.com/nocobase/nocobase/pull/11999))

## [nocobase-v3-beta/2026-12-09.1](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-12-09.1)

### 🎉 新特性

- **[后台任务]**
  - 在 Worker 线程中执行 CPU 密集型队列消费函数，并在编译时校验所需的应用服务方法。 ([#11881](https://github.com/nocobase/nocobase/pull/11881))
  - 后台任务和周期任务可以在工作线程中运行 CPU 密集的计算，并从中调用应用服务，请求不再因此被阻塞。 ([#11882](https://github.com/nocobase/nocobase/pull/11882))
- **[插件开发]**
  - 应用可以接管不属于自己的页面或接口：`nocobase plugin eject` 把插件的源码复制到 `client/overrides` 或 `server/overrides`，应用里的这份替代插件的那份，接口的覆盖也可以手写。用户管理是第一个支持拷出的插件。 ([#11940](https://github.com/nocobase/nocobase/pull/11940))
  - 应用现在可以使用 `nocobase plugin eject` 接管并自定义另外 11 个内置插件所支持的页面和 API。 ([#11949](https://github.com/nocobase/nocobase/pull/11949))
  - 应用可以接管并自定义认证与权限设置页面和 API 接口。 ([#11951](https://github.com/nocobase/nocobase/pull/11951))
- **[Agent]** 应用可以接管并自定义 Agents 页面和 API 接口。 ([#11950](https://github.com/nocobase/nocobase/pull/11950))
- **[命令行]** 应用可以分别挂载 CLI 分发清单、平台归档解析和归档下载接口。 ([#11963](https://github.com/nocobase/nocobase/pull/11963))
- **[配置]** 可查看配置的实际值及来源，并可预览或应用 YAML 配置改动，同时保留注释并检查是否有其他修改。 ([#11965](https://github.com/nocobase/nocobase/pull/11965))
- **[用户]** 应用可以用 `nocobase plugin eject users invite` 弹出用户插件的邀请页面，并在自己的副本中修改。 ([#11966](https://github.com/nocobase/nocobase/pull/11966))

### 🚀 优化

- **[插件开发]** 应用可以接管并自定义知识库和邮件插件的页面与 API。 ([#11948](https://github.com/nocobase/nocobase/pull/11948))
- **[Skills]** 用默认模板新建的应用运行 UI 组件检查不再报错，检查结果只指向自己写的代码。 ([#11954](https://github.com/nocobase/nocobase/pull/11954))
- **[Agent]** 页面可以只带上下文打开 Agent 新会话，不显示空会话的介绍文字。 ([#11956](https://github.com/nocobase/nocobase/pull/11956))
- **[应用模板]** 状态标签改为紧凑样式并去掉描边，更接近 shadcn 官方徽标。 ([#11958](https://github.com/nocobase/nocobase/pull/11958))

### 🐛 修复

- **[后台任务]** 支持在编译时检查组合后的 Worker RPC host 方法是否符合所需接口。 ([#11942](https://github.com/nocobase/nocobase/pull/11942))

## [nocobase-v3-beta/2026-12-08.1](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-12-08.1)

### 🎉 新特性

- **[Agent]**
  - Agent 面板把回复中的推理和工具调用合成可折叠的一行概要，命令输出可读、文件改动显示 diff，等待确认单独成卡，运行失败时用卡片说明原因。 ([#11856](https://github.com/nocobase/nocobase/pull/11856))
  - 新增 Chat Agent：模型服务的对话模型可作为 Agent，在对话面板中按名称选择；在同一个抽屉里勾选模型即可添加 Chat Agent 和 Coding Agent，也可按模型 ID 添加对话模型；保存模型服务时可为新勾选的对话模型自动添加 Chat Agent；Agent 列表中「当前不可用」的提示会说明具体原因和处理位置。 ([#11879](https://github.com/nocobase/nocobase/pull/11879))
- **[服务端]** 服务端插件可以注册自己的 WebSocket 端点，与内置实时端点同时使用。 ([#11861](https://github.com/nocobase/nocobase/pull/11861))
- **[命令行]** 支持在自定义路径提供 CLI 下载，并通过 `nocobase cli build --package` 打包已安装的 Node.js 命令。 ([#11862](https://github.com/nocobase/nocobase/pull/11862))
- **[通知]**
  - 发送方可以为每次通知选择发送渠道，管理员可以查看哪些渠道由发送方选择。 ([#11931](https://github.com/nocobase/nocobase/pull/11931))
  - 管理员可以按语言编辑、预览支持自定义的通知标题和正文，也可以恢复默认文案。 ([#11932](https://github.com/nocobase/nocobase/pull/11932))
- **[后台任务]** 支持在独立的 Node.js 工作线程中执行任务，并提供取消和请求应答能力。 ([#11934](https://github.com/nocobase/nocobase/pull/11934))

### 🚀 优化

- **[Agent]**
  - Agent 会话现在显示模型失败原因与处理建议，保留选填的拒绝理由，并支持查看全部已保存的工具输出。 ([#11877](https://github.com/nocobase/nocobase/pull/11877))
  - Agent 回复失败、已取消或结果未确认时，只在该轮回复的位置显示一张状态卡片，最后一轮可直接重新发送或刷新历史。 ([#11925](https://github.com/nocobase/nocobase/pull/11925))
  - Chat Agent 会话和默认 Agent 设置显示 Chat Agent 的真实名称，不再显示「在线 Agent」，改名、停用或删除后也是如此。 ([#11930](https://github.com/nocobase/nocobase/pull/11930))
- **[用户]** 选人条件支持拖动排序，启用固定多选的页面可以直接选择多个角色。 ([#11880](https://github.com/nocobase/nocobase/pull/11880))
- **[应用模板]** Examples 应用模板已停用：`create-app` 不再提供 `--template examples`，Default 是唯一的开源模板。 ([#11935](https://github.com/nocobase/nocobase/pull/11935))
- **[后台任务]** 在线程中执行任务时，可调用带类型的主线程方法、上报进度并取消任务。 ([#11939](https://github.com/nocobase/nocobase/pull/11939))

### 🐛 修复

- **[Agent]** 侧边面板和会话工作台中的 Agent 会话滚动条现在贴住右边缘，消息与滚动条之间留有间距。 ([#11917](https://github.com/nocobase/nocobase/pull/11917))
- **[命令行]** 修复 Windows 上运行 `pnpm dev` 时可能因等待 Vite 超时而无法打开应用的问题。 ([#11926](https://github.com/nocobase/nocobase/pull/11926))
- **[Agent 运行器]**
  - 工具标题过长时，运行事件会继续上报；如果服务端拒收事件，Runner 会停止 Agent 并显示原因。 ([#11929](https://github.com/nocobase/nocobase/pull/11929))
  - 编码智能体遇到模型服务暂时故障时可以重试，执行机上的模型仍可继续接单。 ([#11938](https://github.com/nocobase/nocobase/pull/11938))

## [nocobase-v3-beta/2026-12-04.1](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-12-04.1)

### 🎉 新特性

- **[表格设置]** 新增表格设置插件：每个人可以自行设置列表的列、列宽、排序、默认筛选和每页条数并导出当前数据，管理员可以设置所有人的默认表格设置。 ([#11852](https://github.com/nocobase/nocobase/pull/11852))

### 🚀 优化

- **[开发工具]** 测试中只伪造部分时钟的写法（如 `vi.spyOn(Date, 'now')`）会被 lint 报出，并提示改用 `vi.useFakeTimers({ toFake: ['Date'] })`。 ([#11849](https://github.com/nocobase/nocobase/pull/11849))
- **[Agent]** 首次打开 Agent 面板不再卡顿：登录后会在后台预先加载面板，仍在加载时也会立即显示占位框。 ([#11859](https://github.com/nocobase/nocobase/pull/11859))

### 🐛 修复

- **[界面]** 更新 Agent 组件依赖至已发布且兼容的 agents 插件版本，恢复 UI Library 发布。 ([#11857](https://github.com/nocobase/nocobase/pull/11857))

## [nocobase-v3-beta/2026-12-03.1](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-12-03.1)

### 🎉 新特性

- **[服务端]** 插件可以在服务端按应用的构建编译以数据形式保存的前端代码（如审批的环节界面），与应用共享 React、主题和界面组件。 ([#11772](https://github.com/nocobase/nocobase/pull/11772))
- **[用户]** 新增通用选人组件：可组合指定用户、一个或多个角色以及其他插件提供的方式（如部门或某人的上级领导），预览选中的人，并按配置顺序解析为已启用的用户。 ([#11817](https://github.com/nocobase/nocobase/pull/11817))
- **[应用托管]** App Host 可以恢复集合中的合格部署，并逐个报告未通过前置检查的部署。 ([#11820](https://github.com/nocobase/nocobase/pull/11820))
- **[Agent]** Agent 可以使用插件声明的默认业务操作，范围不超过唤起它的人的权限；「角色与权限」会列出插件的业务，管理员可以直接授权。 ([#11835](https://github.com/nocobase/nocobase/pull/11835))

### 🚀 优化

- **[Agent 运行器]** Runner 压缩运行与构建任务上报，减少上传流量，并降低大批量上报触及代理请求体大小上限的概率。 ([#11834](https://github.com/nocobase/nocobase/pull/11834))
- **[应用模板]** 宽屏下，应用布局中的页面（包括插件页面和子页面）居中显示并限制最大宽度（默认 1440px，可在主题中配置）；看板、流程图等页面可在路由上声明全宽。 ([#11836](https://github.com/nocobase/nocobase/pull/11836))
- **[界面]** 项目管理、发布和 Agent 会话由 Studio 维护，Core UI Library 移除了项目和任务组件。 ([#11843](https://github.com/nocobase/nocobase/pull/11843))
- **[测试工具]** 应用或插件每次运行测试后列出最慢的测试文件，并把耗时 30 秒及以上的文件写入 GitHub Actions 的任务摘要。 ([#11845](https://github.com/nocobase/nocobase/pull/11845))

### 🐛 修复

- **[通知]** 渠道故障导致所有必发投递都无法进行时，渠道恢复后可用同一幂等键重试 `notify()`，通知只会投递一次。 ([#11807](https://github.com/nocobase/nocobase/pull/11807))
- **[用户]** 在手机上，用户设置页将每个用户显示为一张带状态和操作的卡片，搜索、筛选和排序保持在同一行。 ([#11814](https://github.com/nocobase/nocobase/pull/11814))
- **[应用模板]**
  - 生命周期示例的报销页在手机上不用滚动，第一屏即可看到报销列表的开头。 ([#11815](https://github.com/nocobase/nocobase/pull/11815))
  - 生命周期示例的工单页在手机上第一屏即可看到工单列表的开头。 ([#11816](https://github.com/nocobase/nocobase/pull/11816))
- **[项目]**
  - 手机上项目列表改为每个项目一张卡片并可通过排序菜单排序，「新建项目」与标题同一行，分页文字不再断行，搜索框写明按项目名称搜索。 ([#11819](https://github.com/nocobase/nocobase/pull/11819))
  - 手机上的项目列表保持表格显示，不再改为卡片。 ([#11821](https://github.com/nocobase/nocobase/pull/11821))
  - 新建任务表单的标题显示必填标记，未填标题提交时焦点回到标题，刷新页面后保留已填写的内容和粘贴的图片。 ([#11824](https://github.com/nocobase/nocobase/pull/11824))
- **[界面]** 手机上列表页的新建操作显示为标题旁的“+”图标，读屏软件会读出每个标签移除按钮的名称。 ([#11825](https://github.com/nocobase/nocobase/pull/11825))
- **[Agent 运行器]**
  - 降低共享机器清理开发服务器时误停 Runner 的风险。 ([#11830](https://github.com/nocobase/nocobase/pull/11830))
  - 网关拒绝上报时，Runner 日志会显示 HTTP 状态、响应服务器和简短的脱敏摘要。 ([#11831](https://github.com/nocobase/nocobase/pull/11831))
- **[文件]** 集群就绪检查现在能更快报告各类数据库中的本地文件使用情况。 ([#11839](https://github.com/nocobase/nocobase/pull/11839))

## [nocobase-v3-beta/2026-12-01.2](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-12-01.2)

### 🐛 修复

- **[邮件]** 邮箱连接设置在手机上以卡片显示邮件服务商，无需横向滚动即可看到全部信息。 ([#11812](https://github.com/nocobase/nocobase/pull/11812))
- **[应用模板]** 生命周期示例的「About this example」说明在手机上默认收起，第一屏即可看到页面列表。 ([#11813](https://github.com/nocobase/nocobase/pull/11813))

## [nocobase-v3-beta/2026-12-01.1](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-12-01.1)

### 🚀 优化

- **[通知]** Web Push 通知可在安卓状态栏显示应用自己的小图标，而不是浏览器图标。 ([#11785](https://github.com/nocobase/nocobase/pull/11785))
- **[Agent]**
  - 减少运行器上报运行事件时的数据库开销。 ([#11802](https://github.com/nocobase/nocobase/pull/11802))
  - 大规模部署下，对话用量加载更快。 ([#11804](https://github.com/nocobase/nocobase/pull/11804))

### 🐛 修复

- **[命令行]** 开发服务器使用已修复的 Vite，默认只监听本机，局域网访问需显式启用。 ([#11788](https://github.com/nocobase/nocobase/pull/11788))
- **[应用托管]** 托管应用可以部署到多段基础路径下。 ([#11791](https://github.com/nocobase/nocobase/pull/11791))
- **[Agent]**
  - Claude 续接会话不再重复计入历史费用，会话用量按配置价格估算并返回缓存写入 token。 ([#11795](https://github.com/nocobase/nocobase/pull/11795))
  - 执行机续接会话时保留系统提示词缓存，并收到当前工作区说明。 ([#11798](https://github.com/nocobase/nocobase/pull/11798))
  - 减少大量 Runner 请求并发时的数据库竞争和响应延迟。 ([#11801](https://github.com/nocobase/nocobase/pull/11801))
  - 减少加载 Agent 对话和标记已读时的数据库查询，并在标签页处于后台时暂停对话轮询。 ([#11803](https://github.com/nocobase/nocobase/pull/11803))
- **[数据库]** 加快使用索引的枚举查询、Agent 会话查询及调度任务对账。 ([#11799](https://github.com/nocobase/nocobase/pull/11799))

## [nocobase-v3-beta/2026-11-29.1](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-11-29.1)

### 🎉 新特性

- **[命令行]** 使用 `nocobase screenshot` 在隔离开发实例中按不同宽度、语言和主题截取应用页面。 ([#11767](https://github.com/nocobase/nocobase/pull/11767))
- **[客户端]** 默认应用模板提供可用于选择日期的日历组件。 ([#11771](https://github.com/nocobase/nocobase/pull/11771))

### 🚀 优化

- **[应用模板]** 在 Default 和 Examples 模板中，可从桌面侧栏或手机导航抽屉的底部打开系统设置。 ([#11758](https://github.com/nocobase/nocobase/pull/11758))
- **[Agent]**
  - 可查看单个任务全周期的用量，已无权查看的任务只计入匿名汇总。 ([#11764](https://github.com/nocobase/nocobase/pull/11764))
  - 打开用量页或切换日期范围时，报表加载更快。 ([#11769](https://github.com/nocobase/nocobase/pull/11769))
- **[通知]** 推送通知可在应用关闭时更新已安装应用的图标角标。 ([#11765](https://github.com/nocobase/nocobase/pull/11765))
- **[命令行]** 使用原生 TypeScript 和增量类型检查，加快 NocoBase 应用的构建和类型检查。 ([#11766](https://github.com/nocobase/nocobase/pull/11766))
- **[开发工具]**
  - 新插件默认使用类型感知的 Oxlint，应用插件工具兼容 TypeScript 6 和 7。 ([#11770](https://github.com/nocobase/nocobase/pull/11770))
  - 新建应用和插件使用原生 TypeScript 7，加快构建和类型检查。 ([#11775](https://github.com/nocobase/nocobase/pull/11775))

### 🐛 修复

- **[通知]** 修复浏览器推送订阅，支持专用出站代理，并在设备测试失败时显示原因；点击通知能稳定打开对应页面。 ([#11763](https://github.com/nocobase/nocobase/pull/11763))

## [nocobase-v3-beta/2026-11-27.3](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-11-27.3)

### 🎉 新特性

- **[消息代理]** 消息代理适配器可为每个订阅设置默认尝试次数，显式配置的次数优先。 ([#11760](https://github.com/nocobase/nocobase/pull/11760))

## [nocobase-v3-beta/2026-11-27.2](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-11-27.2)

### 🎉 新特性

- **[服务端]** 审计文件按 UTC 日期和大小轮转，归档自最后一次写入起至少保留配置的时长。 ([#11742](https://github.com/nocobase/nocobase/pull/11742))
- **[应用托管]** 托管 App Host 可在删除应用及其业务数据时保留备份，直到备份到期。 ([#11743](https://github.com/nocobase/nocobase/pull/11743))
- **[审计]** 在应用 YAML 中配置审计快照和脱敏规则，请求与响应正文默认关闭。 ([#11745](https://github.com/nocobase/nocobase/pull/11745))

### 🚀 优化

- **[应用模板]** 默认应用现已预装知识库和验证插件，可按需启用。 ([#11747](https://github.com/nocobase/nocobase/pull/11747))
- **[通用]** 发布的包不再包含 CHANGELOG.md，体积更小。 ([#11754](https://github.com/nocobase/nocobase/pull/11754))

### 🐛 修复

- **[Agent]** OpenCode 可在内网运行环境中完成冷启动，运行环境详情会显示模型检测失败的原因。 ([#11751](https://github.com/nocobase/nocobase/pull/11751))

## [nocobase-v3-beta/2026-11-27.1](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-11-27.1)

### 🎉 新特性

- **[Agent]** 技能接口返回 `SKILL.md` 元数据，应用可以禁止编辑、删除或挂载指定的技能。 ([#11675](https://github.com/nocobase/nocobase/pull/11675))
- **[服务端]** 记录重要的 API 操作，并将审计事件发送到可配置的目标，包括日志文件。 ([#11694](https://github.com/nocobase/nocobase/pull/11694))
- **[消息代理]** 插件可以通过可配置的消息中间件在应用内外发布和消费消息；在数据库事务中发布的消息只在提交后发出，消费方可在与其数据库写入相同的事务中跳过重复消息。 ([#11695](https://github.com/nocobase/nocobase/pull/11695))
- **[客户端]** 登录后的页面可以隐藏应用头部和侧边栏，同时保留访问权限检查。 ([#11720](https://github.com/nocobase/nocobase/pull/11720))
- **[通知]** 支持通过阿里云或腾讯云发送短信，并使用一次性验证码验证手机号及敏感操作。 ([#11722](https://github.com/nocobase/nocobase/pull/11722))
- **[验证码]** 可通过类型安全的请求和 React Hooks 接入验证码、手机号绑定和二次验证。 ([#11738](https://github.com/nocobase/nocobase/pull/11738))
- **[Skills]** 引导社区版应用升级到专业版或企业版，并引导旧场景模板应用迁移到企业版。 ([#11739](https://github.com/nocobase/nocobase/pull/11739))

### 🚀 优化

- **[客户端]** 系统设置入口常驻头像左侧，系统设置和站内信图标支持悬停提示，认证设置页更名为「身份认证」。 ([#11715](https://github.com/nocobase/nocobase/pull/11715))
- **[Agent]** 运行历史较多时，查看 Agent 可用状态更快。 ([#11717](https://github.com/nocobase/nocobase/pull/11717))
- **[邮件]** 邮件相关页面的标题字号与其他设置页保持一致。 ([#11721](https://github.com/nocobase/nocobase/pull/11721))
- **[数据库]** 减少 PostgreSQL 和 SQLite 重复事务中的表结构查询。 ([#11741](https://github.com/nocobase/nocobase/pull/11741))

### 🐛 修复

- **[Agent]**
  - 在用量页按 Agent 查看在线对话的 token 和费用，包括停止或失败前已返回的用量。 ([#11719](https://github.com/nocobase/nocobase/pull/11719))
  - 执行机领活更快释放 Agent 行锁，派发提交前断连时任务仍留在队列中。 ([#11735](https://github.com/nocobase/nocobase/pull/11735))
- **[权限]** 修改或删除已不存在的默认访问规则时，系统会明确提示规则不存在。 ([#11724](https://github.com/nocobase/nocobase/pull/11724))
- **[Agent 运行器]**
  - Runner 现在能识别在 dsh Web 界面中保存的 DeepSeek API key，不再误报 dsh 需要登录。 ([#11726](https://github.com/nocobase/nocobase/pull/11726))
  - 修复执行机在 OpenCode 2.4 刚启动时检测不到模型的问题。 ([#11728](https://github.com/nocobase/nocobase/pull/11728))
- **[数据库]** 在任意一次部署中启用示例数据时，加载新增和此前跳过的示例数据。 ([#11744](https://github.com/nocobase/nocobase/pull/11744))

## [nocobase-v3-beta/2026-11-25.1](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-11-25.1)

### 🚀 优化

- **[创建应用]** 创建应用时，可以通过原有的多应用、子应用和多门户别名启用对应的企业版能力。 ([#11702](https://github.com/nocobase/nocobase/pull/11702))
- **[界面]** 生命周期流程图默认采用精简流程视图，并支持将多节点共享的提前终止终态收口至节点悬停浮卡与执行终止结果徽标。 ([#11707](https://github.com/nocobase/nocobase/pull/11707))

### 🐛 修复

- **[应用基础]** 部署后的应用现在会在系统设置的「未启用」列表中显示开发依赖插件。 ([#11704](https://github.com/nocobase/nocobase/pull/11704))

## [nocobase-v3-beta/2026-11-24.2](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-11-24.2)

### 🎉 新特性

- **[应用托管]** 托管的 App Host 可以用应用自带的备份命令备份和还原其上的应用（进程内与 Docker 均支持），应用镜像（amd64 与 arm64）也内置了所需的 PostgreSQL、MySQL 和 MariaDB 客户端工具。 ([#11668](https://github.com/nocobase/nocobase/pull/11668))

### 🚀 优化

- **[API 密钥]** 应用可关闭成员密钥和规则管理接口，同时保留个人和系统密钥管理。 ([#11696](https://github.com/nocobase/nocobase/pull/11696))

### 🐛 修复

- **[邮件]** 保存邮件模板时若名称与自己已有模板重复，现在会提示名称已被使用，而不是返回服务器错误。 ([#11682](https://github.com/nocobase/nocobase/pull/11682))
- **[权限]** 为已拥有某权限集的用户重复分配该权限集时，现在会提示冲突，而不是返回服务器错误。 ([#11683](https://github.com/nocobase/nocobase/pull/11683))
- **[服务端]** Host 以 in-process 方式加载的应用现在按应用自身包名记录迁移，与 standalone、Docker 和 CLI 一致，跨入口的版本校验和备份还原可以正常工作。 ([#11692](https://github.com/nocobase/nocobase/pull/11692))
- **[Agent 运行器]** 修复子模块内遗留正常 linked worktree 元数据导致任务检出被误拦截的问题，校验活跃子模块 `core.worktree` 并精简 Git 报错，同时为运行临时目录增加属主一致时的权限自愈与详细报错。 ([#11701](https://github.com/nocobase/nocobase/pull/11701))

## [nocobase-v3-beta/2026-11-24.1](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-11-24.1)

### 🎉 新特性

- **[备份]** 通过内置备份命令创建、查看、校验和还原应用数据库与上传文件备份。 ([#11642](https://github.com/nocobase/nocobase/pull/11642))
- **[客户端]**
  - 应用可以按 ID 移除插件页面，并自动隐藏指向这些页面的工具栏入口。 ([#11670](https://github.com/nocobase/nocobase/pull/11670))
  - 应用可以按需关闭内置的设置、聊天、收件箱和邮件页面。 ([#11679](https://github.com/nocobase/nocobase/pull/11679))
- **[认证]** 服务端认证扩展可以使用当前事务，使业务数据变更与认证操作一并提交或回滚。 ([#11681](https://github.com/nocobase/nocobase/pull/11681))
- **[文件]** 应用可以关闭文件存储管理接口，同时保留附件服务。 ([#11685](https://github.com/nocobase/nocobase/pull/11685))
- **[Agent]** 应用可以关闭托管模型服务，同时保留 Runner 模型和用量报表。 ([#11686](https://github.com/nocobase/nocobase/pull/11686))
- **[API 密钥]** 应用可以关闭系统 API 密钥管理接口，已有密钥仍可使用。 ([#11687](https://github.com/nocobase/nocobase/pull/11687))

### 🚀 优化

- **[集群与分布式]** Default 和 Examples 模板已移除内置的分布式插件，已有应用可迁移到 Pro 集群就绪检查插件。 ([#11678](https://github.com/nocobase/nocobase/pull/11678))

### 🐛 修复

- **[Agent]** 关闭模型服务后也能使用演示数据，Agent 和收件箱控件已补齐各支持语言的翻译。 ([#11690](https://github.com/nocobase/nocobase/pull/11690))

## [nocobase-v3-beta/2026-11-23.1](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-11-23.1)

### 🎉 新特性

- **[界面]** UI Library 权限编辑器改为「菜单」「业务对象」「系统设置」三个标签：菜单只控制侧边栏可见，每个业务对象的操作和数据范围只设一处、其他操作跟随或收窄查看范围，系统设置页单独设置、没有数据范围。 ([#11603](https://github.com/nocobase/nocobase/pull/11603))
- **[邮件]**
  - 可为每个邮箱账号选择要同步的文件夹；取消的文件夹在确认后删除其本地邮件，服务器上的邮件不受影响。 ([#11605](https://github.com/nocobase/nocobase/pull/11605))
  - 将单封邮件下载为包含附件的原始 .eml 文件。 ([#11623](https://github.com/nocobase/nocobase/pull/11623))
- **[插件生命周期]** 生命周期定义可以在恢复实例的同一事务中更新相关记录。 ([#11659](https://github.com/nocobase/nocobase/pull/11659))
- **[应用模板]** 从默认模板新建应用后，管理员在添加第一个流程前即可从系统设置打开流程管理。 ([#11660](https://github.com/nocobase/nocobase/pull/11660))
- **[客户端]** 成员可在个人设置中管理账号安全和个人 API 密钥，管理员可在系统设置中管理用户、角色、文件存储和计划任务。 ([#11663](https://github.com/nocobase/nocobase/pull/11663))
- **[Agent]** 运行环境现在可以使用 Antigravity CLI 作为 Agent 工具，工具列表中它排在 Pi 之后。 ([#11664](https://github.com/nocobase/nocobase/pull/11664))

### 🚀 优化

- **[Agent]**
  - 同一模型来自不同服务商时，新添加的 Agent 名称在后面用半角括号带上服务商，如「OpenCode · Qwen3.8 Flash (example-provider)」。 ([#11632](https://github.com/nocobase/nocobase/pull/11632))
  - Skill 页面不再提示「在线 Agent 只能读取、不会执行脚本」，文件树改为只在 scripts 文件夹显示一个图标，不再给每个文件挂「脚本」标签。 ([#11635](https://github.com/nocobase/nocobase/pull/11635))
- **[Skills]** 应用开发 Skill 现在可指导 Agent 为流程实例添加暂停、恢复、重置和重新启动操作，并接入记录级权限与审计历史。 ([#11641](https://github.com/nocobase/nocobase/pull/11641))
- **[Agent 运行器]** Codex、OpenCode 和 Pi 推荐 GPT-6.2 Sol 和 Astra，并提供标准档默认用量价格。 ([#11645](https://github.com/nocobase/nocobase/pull/11645))
- **[插件生命周期]** 扩展可以查询流程实例自指定记录以来是否已离开该次状态停留。 ([#11661](https://github.com/nocobase/nocobase/pull/11661))
- **[应用模板]** 流程定义和执行记录的空状态间距现已统一，流程定义页会提示如何在项目仓库中通过 Agent 管理流程。 ([#11667](https://github.com/nocobase/nocobase/pull/11667))

## [nocobase-v3-beta/2026-11-20.1](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-11-20.1)

### 🎉 新特性

- **[Agent]** 在线 Agent 对话可在模型旁为任意在线模型选择思考等级（默认、关闭，或极低到超高），模型不支持该等级时会在对话中提示。 ([#11555](https://github.com/nocobase/nocobase/pull/11555))
- **[Agent 运行器]** 执行机可使用部署密钥和已核对的主机指纹，通过 SSH 检出、推送并构建仓库。 ([#11614](https://github.com/nocobase/nocobase/pull/11614))
- **[插件生命周期]** 管理员可以挂起、恢复、重置或重启流程实例，并在工单示例中查看处置历史。 ([#11628](https://github.com/nocobase/nocobase/pull/11628))

### 🚀 优化

- **[Agent]** OpenCode、Pi 的模型显示服务商前缀；运行失败时显示编码工具的原始报错。 ([#11622](https://github.com/nocobase/nocobase/pull/11622))

### 🐛 修复

- **[命令行]** 修复网关进行同源跳转时 CLI 和执行机安装失败的问题 ([#11616](https://github.com/nocobase/nocobase/pull/11616))
- **[Agent 运行器]** 只读步骤可通过执行机管理的 SSH 连接拉取，推送会被执行机拒绝。 ([#11627](https://github.com/nocobase/nocobase/pull/11627))

## [nocobase-v3-beta/2026-11-19.1](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-11-19.1)

### 🎉 新特性

- **[命令行]** 支持预装插件及其 Skills，按需启用并打包，也可分别取消注册或彻底卸载。 ([#11612](https://github.com/nocobase/nocobase/pull/11612))

### 🚀 优化

- **[命令行]** `logs export` 不再提供 `--issue` 筛选，导出按所选日期包含所选执行机的全部日志。 ([#11594](https://github.com/nocobase/nocobase/pull/11594))
- **[数据库]** 已执行迁移缺少源码时默认告警，并在回滚最新批次前一次列出所有缺失或不可逆的目标迁移。 ([#11595](https://github.com/nocobase/nocobase/pull/11595))
- **[知识库]**
  - 知识库文档中的链接改为在新标签页打开（页内标题锚点除外），宽表格改为横向滚动而不再挤压列宽。 ([#11598](https://github.com/nocobase/nocobase/pull/11598))
  - 知识库文件条目的替换、下载和历史集中到右上角，MD 预览与正文样式一致，提取的文字按行号显示原文并高亮引用行，预览支持全屏查看。 ([#11601](https://github.com/nocobase/nocobase/pull/11601))
- **[项目]** 项目使用手动表单创建任务和子任务，并移除操作计划、需求整理工具及其命令。 ([#11604](https://github.com/nocobase/nocobase/pull/11604))
- **[应用模板]** 从同一版本的 Default 或 Examples 模板创建的应用会安装相同版本的直接 NocoBase 依赖。 ([#11613](https://github.com/nocobase/nocobase/pull/11613))

### 🐛 修复

- **[Agent 运行器]** 私有包源拒绝授权时使用本次运行的凭据重试，并支持应用创建和模板下载。 ([#11584](https://github.com/nocobase/nocobase/pull/11584))
- **[数据库]** 空的日期时间值在所有数据库上都读为空，不再在 Oracle 兼容模式的 KingbaseES 上被读成非法值 "Z" 而报错。 ([#11597](https://github.com/nocobase/nocobase/pull/11597))
- **[命令行]** 部署归档不再携带开发环境运行配置，打包失败时保留上一份归档。 ([#11600](https://github.com/nocobase/nocobase/pull/11600))
- **[服务端]** 嵌入式部署的应用页面和 API 文档正确显示应用名称与版本。 ([#11608](https://github.com/nocobase/nocobase/pull/11608))
- **[Agent]** Codex 上报当前额度后，运行环境会移除已停用的额度窗口 ([#11609](https://github.com/nocobase/nocobase/pull/11609))

## [nocobase-v3-beta/2026-11-17.2](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-11-17.2)

### 🎉 新特性

- **[Agent]**
  - 导出脱敏运行环境日志并合并本地时间线，支持实时收集进度及服务端配置的日期范围。 ([#11563](https://github.com/nocobase/nocobase/pull/11563))
  - 支持为空闲的 Runner 对话选择执行机，发送下一条消息时生效并保留历史。 ([#11577](https://github.com/nocobase/nocobase/pull/11577))

### 🚀 优化

- **[界面]** 使用与分类标签样式一致的菜单查看工作流版本，并可复用 UI Library 中的版本选择组件。 ([#11569](https://github.com/nocobase/nocobase/pull/11569))
- **[应用托管]** 支持配置预览发布包的校验与解压超时时间。 ([#11578](https://github.com/nocobase/nocobase/pull/11578))
- **[Skills]** 升级 Skill 默认升级到 `latest` 版本，用 beta 创建的应用在正式版发布后也能继续升级。 ([#11589](https://github.com/nocobase/nocobase/pull/11589))

## [nocobase-v3-beta/2026-11-17.1](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-11-17.1)

### 🚀 优化

- **[应用托管]** 托管 Host 可自动分配内部端口并在重启后恢复当前连接，固定端口冲突时会明确报错。 ([#11576](https://github.com/nocobase/nocobase/pull/11576))

### 🐛 修复

- **[Agent]** 在慢速连接下打开会话时，避免重复加载会话列表。 ([#11571](https://github.com/nocobase/nocobase/pull/11571))
- **[认证]** 访客登录后返回原访问页面，并保留查询条件和锚点。 ([#11573](https://github.com/nocobase/nocobase/pull/11573))

## [nocobase-v3-beta/2026-11-16.1](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-11-16.1)

### 🎉 新特性

- **[插件生命周期]** Lifecycle 流程支持独立版本，创建记录时固定参数，并可一次补齐旧单实时参数、显示升级来源。 ([#11507](https://github.com/nocobase/nocobase/pull/11507))
- **[命令行]** 支持创建子应用和扩展部署命令，并按请求路由到独立的 App Host。 ([#11557](https://github.com/nocobase/nocobase/pull/11557))
- **[文件]** 支持为共用同一存储桶的文件仓库配置不同的上传存储目录。 ([#11565](https://github.com/nocobase/nocobase/pull/11565))

### 🚀 优化

- **[权限]** 应用可按发起人的权限授权 Agent 配置应用、发布到受保护环境及编辑知识库。 ([#11554](https://github.com/nocobase/nocobase/pull/11554))

### 🐛 修复

- **[API 密钥]** 默认支持创建和轮换名称最长为 100 个字符的 API 密钥，名称校验失败时返回客户端错误。 ([#11558](https://github.com/nocobase/nocobase/pull/11558))
- **[服务端]** 修复服务器启用环境代理时子应用页面和 WebSocket 连接无法访问的问题。 ([#11564](https://github.com/nocobase/nocobase/pull/11564))
- **[邮件]** 按协议和具体原因提示邮箱连接失败，并记录不含凭据的诊断日志。 ([#11566](https://github.com/nocobase/nocobase/pull/11566))

## [nocobase-v3-beta/2026-11-13.2](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-11-13.2)

### 🎉 新特性

- **[命令行]** CLI 可安全复用声明的操作键、流式上传大文件，并提供独立公开安装入口，同时保留原更新及受保护安装行为。 ([#11535](https://github.com/nocobase/nocobase/pull/11535))
- **[Agent]** 支持为配置 DeepSeek 模型的原生 Agent 启用联网搜索，并复用已有服务凭据。 ([#11551](https://github.com/nocobase/nocobase/pull/11551))

### 🚀 优化

- **[发布管理]** 应用数量增长时保持列表响应，并按字面匹配搜索内容。 ([#11553](https://github.com/nocobase/nocobase/pull/11553))

### 🐛 修复

- **[发布管理]** 发布包下载停滞时自动超时并支持取消，让后续部署继续执行。 ([#11547](https://github.com/nocobase/nocobase/pull/11547))

## [nocobase-v3-beta/2026-11-13.1](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-11-13.1)

### 🎉 新特性

- **[Agent]** 应用可以独立于 Agents 分发 CLI，同时保留既有 Agents 安装的下载与更新协议。 ([#11539](https://github.com/nocobase/nocobase/pull/11539))

### 🚀 优化

- **[Agent]** 运行环境列表在每个编码工具旁显示该工具的并发上限和当前运行数。 ([#11530](https://github.com/nocobase/nocobase/pull/11530))
- **[应用模板]** 新建应用的测试文件改为并行运行，`pnpm test` 的速度提升数倍。 ([#11543](https://github.com/nocobase/nocobase/pull/11543))

### 🐛 修复

- **[认证]** 更新认证依赖，改善登录安全性并保持密码重置正常可用。 ([#11526](https://github.com/nocobase/nocobase/pull/11526))
- **[邮件]**
  - 在邮箱副本核对期间和两轮同步之间及时导入 IMAP 新邮件，并安全续跑大邮箱同步。 ([#11529](https://github.com/nocobase/nocobase/pull/11529))
  - 邮件插件现在要求 imapflow 2.2.9 及以上版本，IMAP 同步需要用到该版本。 ([#11550](https://github.com/nocobase/nocobase/pull/11550))
- **[Agent]** 对话中的 Runner 上传文件后立即在回复中显示附件，并随对话长期保留。 ([#11532](https://github.com/nocobase/nocobase/pull/11532))
- **[发布管理]** 应用宿主因内存不足拒绝部署后，重试会复用已解包的版本；每个应用只显示一个清晰的状态，容量相关提示改为易懂的文案。 ([#11544](https://github.com/nocobase/nocobase/pull/11544))

## [nocobase-v3-beta/2026-11-12.1](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-11-12.1)

### 🎉 新特性

- **[服务端]** 插件可在不替换应用 ID Provider 的情况下提供应用级 ID 生成能力，并保留同步发号接口和已解析的服务引用。 ([#11489](https://github.com/nocobase/nocobase/pull/11489))
- **[创建应用]** 支持创建以根目录为 Main、子应用独立部署的多应用项目，并提供自动同步的开发、迁移与部署 Skills。 ([#11497](https://github.com/nocobase/nocobase/pull/11497))

### 🚀 优化

- **[用户]** 邀请邮件改为只用邀请时选定的一种语言，标题和过期时间随语言显示，注册页面也以该语言打开。 ([#11482](https://github.com/nocobase/nocobase/pull/11482))
- **[Skills]** 新建页面和模板页面的表格行操作统一收进行尾的「⋮」菜单，操作列不显示表头，也不固定在右侧。 ([#11484](https://github.com/nocobase/nocobase/pull/11484))
- **[Agent]** 运行环境列表直接显示各编码工具的额度用量和额度用完后的恢复时间，版本列只显示「最新」或「可升级」。 ([#11494](https://github.com/nocobase/nocobase/pull/11494))
- **[项目]**
  - 在大型任务库中，加快仅负责少量任务的成员的提醒刷新速度。 ([#11502](https://github.com/nocobase/nocobase/pull/11502))
  - 降低项目任务分组查询开销，保留可见父任务上下文和依赖计数。 ([#11503](https://github.com/nocobase/nocobase/pull/11503))
- **[知识库]** 减少知识空间目录的查询次数，保留文档可见性和归档数量。 ([#11506](https://github.com/nocobase/nocobase/pull/11506))
- **[应用模板]** 将仅创建 Main 的多应用模板和相关 Skills 迁移到 Pro，子应用通过部署包交付。 ([#11511](https://github.com/nocobase/nocobase/pull/11511))

### 🐛 修复

- **[演示模式]** 修复在系统设置中把分类和模块嵌套在同一路径下的应用里注册演示模式后，整个应用白屏的问题。 ([#11455](https://github.com/nocobase/nocobase/pull/11455))
- **[邮件]** 加快 IMAP 同步和附件下载，并容忍核对期间的邮箱变化。 ([#11490](https://github.com/nocobase/nocobase/pull/11490))
- **[Agent]** 简化执行机额度设置和空状态，只读用户也能查看阈值，并以易读单位显示额度周期 ([#11493](https://github.com/nocobase/nocobase/pull/11493))
- **[用户]** 关闭自动登录时，注册提交后页面会显示"注册请求已提交"，不再只是清空表单。 ([#11495](https://github.com/nocobase/nocobase/pull/11495))
- **[命令行]** 构建应用时不再编译无关的示例应用，并提高默认编译内存上限。 ([#11508](https://github.com/nocobase/nocobase/pull/11508))
- **[创建应用]** 新增仅作用于 NocoBase 包的源设置，并保留旧 --registry 参数兼容及迁移提示。 ([#11512](https://github.com/nocobase/nocobase/pull/11512))

## [nocobase-v3-beta/2026-11-11.1](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-11-11.1)

### 🎉 新特性

- **[Agent]** 展示 Claude 各额度窗口，并支持执行机所有者设置暂停领取新任务的额度阈值 ([#11483](https://github.com/nocobase/nocobase/pull/11483)) by @2013xile

### 🚀 优化

- **[Skills]** 使用开发 Skill 构建的应用首次交付即适配手机，模板数据表格可在手机上以卡片显示记录。 ([#11402](https://github.com/nocobase/nocobase/pull/11402)) by @chenos
- **[文件]** 支持按存储盘配置附件上限，任务、评论和 Agent 对话使用统一的大小提示与校验。 ([#11460](https://github.com/nocobase/nocobase/pull/11460)) by @2013xile
- **[知识库]** 应用可以关闭知识库语义索引，同时移除其设置、接口和权限项；“知识库索引”权限项现已翻译并归组。 ([#11471](https://github.com/nocobase/nocobase/pull/11471)) by @2013xile
- **[界面]** UI 组件库的任务表格用形状显示状态，显示智能体负责人的头像和所属项目，并支持添加列、分组行和手机紧凑布局。 ([#11478](https://github.com/nocobase/nocobase/pull/11478)) by @2013xile

### 🐛 修复

- **[Agent]**
  - 当运行所属主体不可见时，隐藏其 Agent 运行记录和对话。 ([#11470](https://github.com/nocobase/nocobase/pull/11470)) by @2013xile
  - Agent 仍在回答时发送的消息会进入队列而不再被当作忙碌拒绝；运行在准备阶段失败时，无需刷新即可看到失败原因。 ([#11481](https://github.com/nocobase/nocobase/pull/11481)) by @2013xile
- **[Agent 运行器]** Runner 在模型探测时读取 Claude 用户配置，在对话时读取用户、项目及本地配置，使原生配置的服务与模型映射正常生效。 ([#11480](https://github.com/nocobase/nocobase/pull/11480)) by @2013xile
- **[演示模式]** 演示模式下切换语言只对当前浏览器生效，不再保存到共享的演示账号。 ([#11486](https://github.com/nocobase/nocobase/pull/11486)) by @gchust

## [nocobase-v3-beta/2026-11-10.2](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-11-10.2)

### 🐛 修复

- **[创建应用]** 从 NocoBase 私有源创建应用时，第三方依赖仍使用已配置的默认源。 ([#11473](https://github.com/nocobase/nocobase/pull/11473)) by @chenos

## [nocobase-v3-beta/2026-11-10.1](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-11-10.1)

### 🎉 新特性

- **[Agent]** 用户可以选择自己的任务优先交给个人执行机还是共享执行机；优先的那一类接不了时，另一类约 1 秒后照常接手。 ([#11408](https://github.com/nocobase/nocobase/pull/11408)) by @2013xile
- **[Agent 运行器]** 执行机默认从默认源安装 `@nocobase/*` 包，只在项目声明或包在其他源找不到时，才用应用保存的 Token 访问 NocoBase 私有源。 ([#11415](https://github.com/nocobase/nocobase/pull/11415)) by @2013xile
- **[应用模板]** 应用模板中新建、编辑、删除成功后，相关的列表、详情、卡片和计数在下次显示时即为最新数据。 ([#11417](https://github.com/nocobase/nocobase/pull/11417)) by @katherinehhh
- **[服务端]**
  - 支持多个命名连接的数据库任务协调、自定义作用域模块 CLI 注册，以及已停止部署的可靠清理。 ([#11418](https://github.com/nocobase/nocobase/pull/11418)) by @chenos
  - 支持数据库任务必需的前置准备钩子及其失败诊断，并在 fresh 执行任何迁移或 Seed 前先重置全部选中数据库。 ([#11456](https://github.com/nocobase/nocobase/pull/11456)) by @cgyrock

### 🚀 优化

- **[通知]** 通知模板改为在抽屉中查看并有独立地址，按分类分组并使用紧凑筛选栏，显示可翻译的名称而不是技术标识，预览默认使用界面语言。 ([#11462](https://github.com/nocobase/nocobase/pull/11462)) by @katherinehhh
- **[命令行]** 应用 CLI 支持门户包的注册与包管理，替换尚未发布的旧模块包命名。 ([#11464](https://github.com/nocobase/nocobase/pull/11464)) by @chenos
- **[创建应用]** 支持通过模板简称创建多门户应用，并提供商业私有源登录和访问检查指引。 ([#11466](https://github.com/nocobase/nocobase/pull/11466)) by @chenos

### 🐛 修复

- **[界面]**
  - 手机上 Agent 对话面板的输入框不再被软键盘遮挡。 ([#11409](https://github.com/nocobase/nocobase/pull/11409)) by @zhouyanliang
  - 通知日志区块可以重新通过 `shadcn add` 安装，来源列获得更多宽度，日期按应用语言显示，状态颜色跟随主题，作为页签使用时可隐藏自带标题，并新增韩语和俄语。 ([#11459](https://github.com/nocobase/nocobase/pull/11459)) by @katherinehhh
- **[Agent]** Agent 可在评审前确认当前执行是否使用独立工具会话。 ([#11416](https://github.com/nocobase/nocobase/pull/11416)) by @2013xile
- **[应用模板]** 浏览器或系统使用深色主题时，应用的标签页图标也能清楚显示。 ([#11463](https://github.com/nocobase/nocobase/pull/11463)) by @katherinehhh

## [nocobase-v3-beta/2026-11-09.3](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-11-09.3)

### 🎉 新特性

- **[Skills]** 新增指导 Agent 配置和验证多实例应用及 Redis 共享后端的 Skills。 ([#11397](https://github.com/nocobase/nocobase/pull/11397)) by @chenos
- **[应用基础]** 新增 `foundation.scanOnStart` 配置，可关闭应用启动时的 App Foundation 扫描；测试应用默认关闭，测试启动和关闭更快。 ([#11403](https://github.com/nocobase/nocobase/pull/11403)) by @Molunerfinn

### 🚀 优化

- **[应用模板]** 改进数据库浏览器布局和移动端页面间距，将功能与扩展移至系统设置路径并支持配置访问权限。 ([#11386](https://github.com/nocobase/nocobase/pull/11386)) by @chenos

## [nocobase-v3-beta/2026-11-09.2](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-11-09.2)

### 🚀 优化

- **[应用基础]** 桌面端进入功能与扩展时默认打开第一个匹配功能，并保留筛选条件。 ([#11396](https://github.com/nocobase/nocobase/pull/11396)) by @chenos

### 🐛 修复

- **[应用模板]** 修复生成应用安装扩展插件后，功能目录测试因使用通用介绍而误报失败的问题。 ([#11399](https://github.com/nocobase/nocobase/pull/11399)) by @chenos

## [nocobase-v3-beta/2026-11-09.1](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-11-09.1)

### 🎉 新特性

- **[Agent]** Agent 额度用完后保留原 Runner 上的工作，并在额度恢复后继续原会话。 ([#11372](https://github.com/nocobase/nocobase/pull/11372)) by @2013xile
- **[多语言]** Agent、项目、发布、知识库等核心插件新增俄语和韩语，并修正其他语言中“任务”“执行者”等术语的错译。 ([#11379](https://github.com/nocobase/nocobase/pull/11379)) by @2013xile
- **[应用基础]** 在系统设置中查看功能与扩展及其配置情况，通过 Agent 指引添加或完善功能，并浏览数据库连接、数据表和字段。 ([#11383](https://github.com/nocobase/nocobase/pull/11383)) by @chenos

### 🚀 优化

- **[认证]** 找回密码改用 auth.passwordReset.mailer 配置发件服务，原 auth.email.mailer 引用需直接改到新字段。 ([#11346](https://github.com/nocobase/nocobase/pull/11346)) by @cgyrock
- **[权限]** 减少权限检查和工单自动关闭过程中的重复数据库读取。 ([#11357](https://github.com/nocobase/nocobase/pull/11357)) by @chenos
- **[Agent]**
  - 运行记录的 Agent 筛选可以只列出在该对象上运行过的 Agent，包括已删除的 Agent。 ([#11367](https://github.com/nocobase/nocobase/pull/11367)) by @app/nocobase-studio
  - 执行机所有者和管理员可以在已知重置时间之前清除额度标记；同一额度窗口再次上报未用完时，标记会自动解除。 ([#11369](https://github.com/nocobase/nocobase/pull/11369)) by @2013xile
  - 支持应用将独立 Agent 会话的固定指令前置，提高提示缓存复用机会。 ([#11371](https://github.com/nocobase/nocobase/pull/11371)) by @2013xile
  - 执行机按各自对该编码工具的并发上限等比例领取排队的 Agent 任务，越空闲的执行机越先领到。 ([#11388](https://github.com/nocobase/nocobase/pull/11388)) by @2013xile
- **[发布管理]**
  - 托管环境列表页为每个共享宿主显示一张容量卡片，并可跳到其运行中的应用；应用列表显示运行状态和原因并可按状态筛选；应用页只在受宿主影响时提示。 ([#11380](https://github.com/nocobase/nocobase/pull/11380)) by @2013xile
  - 应用改在环境详情页查看和创建，显示每个应用的运行状态并可按状态筛选；共享宿主卡片按环境链到运行中的应用。 ([#11385](https://github.com/nocobase/nocobase/pull/11385)) by @2013xile
- **[项目]** 任务动态中添加或移除关联时，双方任务都显示「添加了关联」「移除了关联」，不再显示为依赖。 ([#11389](https://github.com/nocobase/nocobase/pull/11389)) by @2013xile
- **[实时更新]** 将应用实时消息的 Broker 配置统一放在 `realtime.broker` 下，保留默认内存模式，并在使用旧配置路径时提供迁移提示。 ([#11392](https://github.com/nocobase/nocobase/pull/11392)) by @cgyrock
- **[服务端]** 统一将 Concurrency、Jobs 和 Queue 的后端配置放在 `backends` 下，旧配置或混合配置会明确提示迁移，不再静默回退到本地执行。 ([#11393](https://github.com/nocobase/nocobase/pull/11393)) by @cgyrock

### 🐛 修复

- **[数据库]** 优化非空字段的索引排序，同时保持空值排序和分页语义。 ([#11356](https://github.com/nocobase/nocobase/pull/11356)) by @chenos
- **[应用托管]**
  - 堆用量短暂升高时保持预览名额准入稳定，并保留宿主轮换的最长等待期限。 ([#11359](https://github.com/nocobase/nocobase/pull/11359)) by @2013xile
  - 通过有界归档处理、实时内存准入及保护在途请求和部署的回收机制，保持共享应用托管服务可用。 ([#11373](https://github.com/nocobase/nocobase/pull/11373)) by @2013xile
- **[Agent]**
  - 保留被拒的对话消息以便恢复，并为对话问题显示统一的下一步。 ([#11361](https://github.com/nocobase/nocobase/pull/11361)) by @2013xile
  - Agent 启动前遇到仓库临时故障时自动退避重试，无法恢复时保留准确的失败原因。 ([#11374](https://github.com/nocobase/nocobase/pull/11374)) by @2013xile
  - Agent 在只读与可写工作之间切换时开启新会话，同时保留已有可写会话的复用。 ([#11377](https://github.com/nocobase/nocobase/pull/11377)) by @2013xile
  - 连接中断过的对话在空闲并刷新后恢复正常。 ([#11381](https://github.com/nocobase/nocobase/pull/11381)) by @2013xile
- **[应用模板]**
  - 移除新建 Examples 应用默认加载的底部悬浮标注工具栏。 ([#11366](https://github.com/nocobase/nocobase/pull/11366)) by @gchust
  - 非英文界面的应用启动时不再先显示英文的 “Loading application…”。 ([#11376](https://github.com/nocobase/nocobase/pull/11376)) by @chenos
- **[发布管理]** 发布页面说明充分利用可用宽度，同时保持页面操作按钮可见。 ([#11368](https://github.com/nocobase/nocobase/pull/11368)) by @gchust
- **[Skills]** UI 组件检查现在会报告原生和 shadcn Input 日期字段；Examples 工作日历的节假日日期改为从日历中选择，不再弹出浏览器原生日期选择器。 ([#11378](https://github.com/nocobase/nocobase/pull/11378)) by @chenos
- **[Agent 运行器]** Runner 服务意外终止后自动恢复，主动停止后保持停止，并报告更新重启失败。 ([#11384](https://github.com/nocobase/nocobase/pull/11384)) by @2013xile

## [nocobase-v3-beta/2026-11-06.1](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-11-06.1)

### 🎉 新特性

- **[Agent]** 向指定用户分享已结束的对话快照，并可撤销其只读访问权限。 ([#11326](https://github.com/nocobase/nocobase/pull/11326)) by @2013xile

### 🚀 优化

- **[发布管理]**
  - 支持在切换前取消部署、替换旧排队部署并显示排队位置，归档处理移到应用 Host 进程之外。 ([#11337](https://github.com/nocobase/nocobase/pull/11337)) by @2013xile
  - 允许应用在制品操作日志中记录已认证的运行身份，便于排查问题。 ([#11360](https://github.com/nocobase/nocobase/pull/11360)) by @2013xile
- **[客户端]** 统一页面、表格、列表、选择器、上传和后台任务的加载反馈，保持提交按钮尺寸稳定，同时保留表单提交保护。 ([#11349](https://github.com/nocobase/nocobase/pull/11349)) by @katherinehhh
- **[应用模板]** 取消普通应用页面及公共生成规范中的默认刷新按钮，保留自动更新和错误场景的重试入口。 ([#11353](https://github.com/nocobase/nocobase/pull/11353)) by @chenos
- **[应用基础]** 应用底座页面的能力改为自动换行的网格，状态以醒目的标签显示，选中状态单独标识，扩展名称更易读，关键数字按能力分组。 ([#11362](https://github.com/nocobase/nocobase/pull/11362)) by @katherinehhh

### 🐛 修复

- **[Agent 会话]** 智能体选项说明超长时仍可加载设置，并显示设置发现失败的具体原因。 ([#11344](https://github.com/nocobase/nocobase/pull/11344)) by @zhouyanliang
- **[发布管理]** 保持使用中的预览连接，让后台标签页释放容量，并限制宿主内存占用与轮换等待时间。 ([#11345](https://github.com/nocobase/nocobase/pull/11345)) by @2013xile
- **[通用]** 统一弹窗底部链接与原生按钮的尺寸和对齐，并支持窄屏长文案换行。 ([#11351](https://github.com/nocobase/nocobase/pull/11351)) by @chenos
- **[应用模板]** 详情页在桌面和手机端保留安全的上级导航入口，并统一新建页面的导航规范。 ([#11352](https://github.com/nocobase/nocobase/pull/11352)) by @chenos
- **[Agent]** 手机 Agent 面板分享弹窗显示遮罩，快照截止时间跟随应用语言，共享回复显示会话的实际 Agent 名称。 ([#11358](https://github.com/nocobase/nocobase/pull/11358)) by @2013xile

## [nocobase-v3-beta/2026-11-05.2](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-11-05.2)

### 🚀 优化

- **[Agent]** 支持应用为 Agent 开启独立会话并提供有界交接摘要。 ([#11341](https://github.com/nocobase/nocobase/pull/11341)) by @2013xile
- **[应用基础]** 应用底座统计改为“指标名称 + 数值”，去掉数量单位，顶部卡片与能力详情使用一致的名称。 ([#11342](https://github.com/nocobase/nocobase/pull/11342)) by @katherinehhh

### 🐛 修复

- **[发布管理]** 修复环境表单中标签换行导致应用输入框不对齐的问题。 ([#11338](https://github.com/nocobase/nocobase/pull/11338)) by @gchust

## [nocobase-v3-beta/2026-11-05.1](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-11-05.1)

### 🎉 新特性

- **[Agent 运行器]**
  - 支持运行使用所提供凭据调用官方 Gitea CLI。 ([#11313](https://github.com/nocobase/nocobase/pull/11313)) by @2013xile
  - 执行机现在可以通过 ACP 使用 DeepSeek Harness 作为编码工具。 ([#11314](https://github.com/nocobase/nocobase/pull/11314)) by @2013xile
- **[通知]** 在统一的只读通知模板目录中展示已登记通知场景并提供安全的合成内容预览。 ([#11331](https://github.com/nocobase/nocobase/pull/11331)) by @katherinehhh
- **[用户]** 跨浏览器和设备保留用户选择的语言，并支持后台任务按用户 ID 解析其偏好语言。 ([#11332](https://github.com/nocobase/nocobase/pull/11332)) by @mytharcher
- **[应用模板]** 基于模板搭建的应用将管理功能统一为一个“系统设置”入口，打开后按分类展示功能卡片，模块内用标签页切换。 ([#11333](https://github.com/nocobase/nocobase/pull/11333)) by @katherinehhh

### 🚀 优化

- **[应用模板]** 将 Default 与 Examples 侧栏和登录页标语统一为“AI + NocoBase”和“Build reliable business systems”，并去掉 Default 页脚模板名称、保留版本号。 ([#11321](https://github.com/nocobase/nocobase/pull/11321)) by @katherinehhh
- **[Agent 会话]**
  - My Agent 会话详情中的用量改为逐行显示，与 Runner 对话一致。 ([#11329](https://github.com/nocobase/nocobase/pull/11329)) by @zhouyanliang
  - 精简 Runner Agent 与 My Agent 会话行，移除多余的 Agent、运行环境和项目名称。 ([#11330](https://github.com/nocobase/nocobase/pull/11330)) by @zhouyanliang
  - 会话详情中关联任务的标题独占首行，编号和状态放在第二行。 ([#11335](https://github.com/nocobase/nocobase/pull/11335)) by @zhouyanliang
- **[Agent]** 运行环境抽屉中概览、工作目录和运行记录表格的宽度优先留给额度、目录和任务，大小、类型和 Agent 名称不再被截断。 ([#11336](https://github.com/nocobase/nocobase/pull/11336)) by @zhouyanliang

### 🐛 修复

- **[演示模式]** 直接打开演示模式业务链接时自动登录，并保留已有账号和目标地址。 ([#11319](https://github.com/nocobase/nocobase/pull/11319)) by @gchust
- **[Agent]** 恢复会话后自动从已归档列表移除。 ([#11320](https://github.com/nocobase/nocobase/pull/11320)) by @gchust
- **[认证]** 准确反馈注册请求结果，默认让新账号自动登录，并对无法提供后续指引的配置发出警告。 ([#11322](https://github.com/nocobase/nocobase/pull/11322)) by @katherinehhh
- **[服务端]** 请求的接收时限由 5 分钟延长到 10 分钟，慢速网络下上传大文件不再因 HTTP 408 中断。 ([#11323](https://github.com/nocobase/nocobase/pull/11323)) by @gchust
- **[命令行]** 命令行升级后重启运行中的后台智能体连接，并在智能体设置无法加载时提供恢复操作提示。 ([#11334](https://github.com/nocobase/nocobase/pull/11334)) by @zhouyanliang

## [nocobase-v3-beta/2026-11-04.1](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-11-04.1)

### 🎉 新特性

- **[服务端]** 找回密码、用户邀请和邮件通知统一使用具名应用发件配置，并保留现有发件配置兼容。 ([#11284](https://github.com/nocobase/nocobase/pull/11284)) by @cgyrock
- **[缓存]** 自定义缓存驱动按应用隔离，并可在首次使用前完成注册。 ([#11302](https://github.com/nocobase/nocobase/pull/11302)) by @cgyrock

### 🚀 优化

- **[界面]**
  - 页面和面板共用对话头部，支持可选关联工作详情和优先打开列表。 ([#11285](https://github.com/nocobase/nocobase/pull/11285)) by @2013xile
  - 会话页面和侧边面板使用同一个工作区，根据可用宽度自动调整布局，两处的样子和交互保持一致。 ([#11312](https://github.com/nocobase/nocobase/pull/11312)) by @2013xile
- **[数据库]** 应用和插件可统一识别受支持数据库的重复键错误，避免将其他 SQLite 约束错误误判为重复键。 ([#11298](https://github.com/nocobase/nocobase/pull/11298)) by @mytharcher
- **[应用基础]** 持久保存应用底座结果，在刷新或内核版本变化时后台更新，并提供紧凑统计和明确的历史状态。 ([#11300](https://github.com/nocobase/nocobase/pull/11300)) by @katherinehhh
- **[Agent]** 说明执行机对话的等待原因，并允许撤回尚未领取的一轮后选择其他 Agent。 ([#11303](https://github.com/nocobase/nocobase/pull/11303)) by @2013xile
- **[应用模板]** 将两套应用模板的主题设置收进用户菜单，并保留已保存的偏好。 ([#11309](https://github.com/nocobase/nocobase/pull/11309)) by @katherinehhh

### 🐛 修复

- **[邮件]** IMAP/SMTP 邮箱可安全移动、归档和删除当前文件夹中的邮件副本，并在操作不可用时显示原因。 ([#10895](https://github.com/nocobase/nocobase/pull/10895)) by @cgyrock
- **[文件]** 在文件预览弹窗中居中显示图片。 ([#11292](https://github.com/nocobase/nocobase/pull/11292)) by @katherinehhh
- **[应用基础]** 保留经已证明的本地回调和查询访问器建立的数据库模型关联，并拒绝格式错误的请求头名称。 ([#11293](https://github.com/nocobase/nocobase/pull/11293)) by @katherinehhh
- **[界面]**
  - 默认文字头像对中日韩姓名忽略空格并显示最后两个字。 ([#11294](https://github.com/nocobase/nocobase/pull/11294)) by @katherinehhh
  - 会话详情在对话区域内打开，点击详情外的区域即可关闭，桌面和手机一致。 ([#11304](https://github.com/nocobase/nocobase/pull/11304)) by @2013xile
- **[Agent]** 允许应用按执行人权限接纳 Agent 运行，并将运行修改评论的范围限定为当前运行自己发布的评论。 ([#11307](https://github.com/nocobase/nocobase/pull/11307)) by @2013xile

## [nocobase-v3-beta/2026-11-02.1](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-11-02.1)

### 🚀 优化

- **[Agent]** 应用可按最近更新时间排列对话关联工作，无需额外请求。 ([#11283](https://github.com/nocobase/nocobase/pull/11283)) by @2013xile
- **[用户]** 受邀用户可选填用户名，遇到冲突时可修改重试而不丢失表单内容。 ([#11289](https://github.com/nocobase/nocobase/pull/11289)) by @2013xile

### 🐛 修复

- **[Agent]**
  - 排队任务额度用完时显示额度原因和已知恢复时间，避免误报为工具不可用。 ([#11279](https://github.com/nocobase/nocobase/pull/11279)) by @zhouyanliang
  - 停止 Runner 当前轮后，未被接收的排队消息沿用原消息继续执行，不再新增副本。 ([#11282](https://github.com/nocobase/nocobase/pull/11282)) by @zhouyanliang
- **[项目]** 返回已保存评论未启动工作的原因，包括达到评论运行次数上限的情况。 ([#11280](https://github.com/nocobase/nocobase/pull/11280)) by @2013xile
- **[Agent 会话]** 手机端我的 Agent 会话中按回车换行，点击发送按钮发送消息。 ([#11281](https://github.com/nocobase/nocobase/pull/11281)) by @app/nocobase-studio
- **[应用基础]** 恢复应用底座通过受保护服务工厂识别有证据的数据模型关联。 ([#11287](https://github.com/nocobase/nocobase/pull/11287)) by @katherinehhh

## [nocobase-v3-beta/2026-10-31.1](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-10-31.1)

### 🎉 新特性

- **[实时更新]** Redis 实时广播改为显式注册商业 Broker 插件后使用，单实例应用仍可使用内置 Memory Broker。 ([#11258](https://github.com/nocobase/nocobase/pull/11258)) by @cgyrock
- **[应用模板]** 新增员工入职四步表单示例，支持私有草稿恢复、条件校验和防重复创建员工。 ([#11259](https://github.com/nocobase/nocobase/pull/11259)) by @katherinehhh

### 🚀 优化

- **[项目]** 减少任务详情读取和进度刷新的数据库查询。 ([#11264](https://github.com/nocobase/nocobase/pull/11264)) by @2013xile
- **[并发控制]** 本地锁会持续持有到显式释放、任务完成或应用关闭，不再将租约时长作为任务超时。 ([#11269](https://github.com/nocobase/nocobase/pull/11269)) by @cgyrock
- **[Agent]** 减少执行机会话的重复读取，并批量加载会话列表的关联工作。 ([#11272](https://github.com/nocobase/nocobase/pull/11272)) by @2013xile

### 🐛 修复

- **[实时更新]** 减少打开任务、收件箱和会话时的重复请求，并保留实时更新。 ([#11257](https://github.com/nocobase/nocobase/pull/11257)) by @2013xile
- **[Agent]**
  - 保存 Agent 描述后立即重新打开编辑器时显示最新内容。 ([#11268](https://github.com/nocobase/nocobase/pull/11268)) by @2013xile
  - 区分工作区准备与 Agent 启动，并将已收到的回复保存在排队追问之前。 ([#11271](https://github.com/nocobase/nocobase/pull/11271)) by @2013xile
- **[Agent 会话]** 页面较窄时优先显示会话列表而不是详情，并记住 My Agent 详情的开关状态。 ([#11275](https://github.com/nocobase/nocobase/pull/11275)) by @gchust

## [nocobase-v3-beta/2026-10-30.1](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-10-30.1)

### 🎉 新特性

- **[并发控制]**
  - 应用开发者可以通过可复用的并发 API 和进程内后端协调固定租期的临界区，支持取消等待、受控的定时器故障处理、准确的关闭超时和自动后端清理。 ([#11209](https://github.com/nocobase/nocobase/pull/11209)) by @cgyrock
  - 应用可以配置具名的单进程并发服务，让多个插件共享同一个锁管理器。 ([#11256](https://github.com/nocobase/nocobase/pull/11256)) by @cgyrock
- **[后台任务]** Redis 后台任务和定时任务现需安装商业 Jobs Redis Server 插件，Memory 任务仍可独立使用。 ([#11229](https://github.com/nocobase/nocobase/pull/11229)) by @cgyrock
- **[认证]** 找回密码支持独立配置 SMTP 或 Resend 发件服务，同时兼容已有自定义函数与旧邮件渠道。 ([#11233](https://github.com/nocobase/nocobase/pull/11233)) by @cgyrock
- **[数据库]** 数据库查询支持用 LOWER 表达式进行可移植的不区分大小写文本搜索。 ([#11236](https://github.com/nocobase/nocobase/pull/11236)) by @2013xile
- **[Agent]**
  - 为每个执行机 Agent 对话选择并保存模型支持的推理强度。 ([#11239](https://github.com/nocobase/nocobase/pull/11239)) by @2013xile
  - 支持执行机对话使用项目仓库，并在更换 Agent 时保留工作目录。 ([#11244](https://github.com/nocobase/nocobase/pull/11244)) by @2013xile

### 🚀 优化

- **[Agent]**
  - Agents 2 移除旧向量集合并提供迁移指引，保留已有数据、模型服务和 Knowledge 独立索引。 ([#11216](https://github.com/nocobase/nocobase/pull/11216)) by @cgyrock
  - 添加或编辑 Agent 时可从小下拉填写「擅长什么」并一步撤销，已知系列的新型号也能自动预填。 ([#11249](https://github.com/nocobase/nocobase/pull/11249)) by @2013xile
- **[项目]**
  - 应用可自定义消息类型来翻译自动评论提示，同时隐藏内部追溯信息。 ([#11220](https://github.com/nocobase/nocobase/pull/11220)) by @2013xile
  - 支持应用在数据库中分页已完成任务，无须加载全部历史任务。 ([#11224](https://github.com/nocobase/nocobase/pull/11224)) by @2013xile
  - 减少任务详情和进度的重复数据库读取与刷新请求。 ([#11225](https://github.com/nocobase/nocobase/pull/11225)) by @2013xile
  - 任务卡片改用轻量批量读取，实时更新时不再重读无关任务详情。 ([#11240](https://github.com/nocobase/nocobase/pull/11240)) by @2013xile
- **[Skills]** 应用开发 Skills 提供可运行并持续测试的列表编辑示例。 ([#11222](https://github.com/nocobase/nocobase/pull/11222)) by @chenos
- **[后台任务]** Redis 队列现在需要显式注册商业服务端插件，进程内 Memory 队列仍可在不依赖 Redis 的情况下使用。 ([#11227](https://github.com/nocobase/nocobase/pull/11227)) by @cgyrock
- **[应用模板]** 精简默认模板和示例模板，移除未使用的客户端扩展入口文件。 ([#11228](https://github.com/nocobase/nocobase/pull/11228)) by @chenos

### 🐛 修复

- **[应用模板]**
  - 模板列表区分暂无数据、筛选无结果、无权限和请求失败，提供明确恢复操作，并支持旧应用通过完整源码升级获得同样能力。 ([#11188](https://github.com/nocobase/nocobase/pull/11188)) by @katherinehhh
  - 修复打开或关闭用户编辑抽屉时加载提示误显、闪烁和表格跳动的问题。 ([#11218](https://github.com/nocobase/nocobase/pull/11218)) by @chenos
- **[Agent]**
  - 返回执行中的 Agent 对话时复用连接，无法恢复时同步已保存回复，并在确认结束后清理仍等待中的浏览器订阅。 ([#11205](https://github.com/nocobase/nocobase/pull/11205)) by @2013xile
  - 当前面的任务不适配时，执行机可在最多 150 个排队候选中继续查找可执行任务。 ([#11210](https://github.com/nocobase/nocobase/pull/11210)) by @2013xile
  - 运行详情首次加载期间状态发生变化时，及时显示最新运行状态。 ([#11226](https://github.com/nocobase/nocobase/pull/11226)) by @2013xile
  - 执行机记录支持每页二十条翻页和准确总数，可按名称进入自己的对话，并统一状态与额度标签。 ([#11238](https://github.com/nocobase/nocobase/pull/11238)) by @2013xile
  - 标记已读时保留会话收尾历史读取。 ([#11251](https://github.com/nocobase/nocobase/pull/11251)) by @2013xile
  - 对话保留受支持的 Agent 默认推理强度，不可用时使用工具默认值，并说明手选强度未能应用的情况。 ([#11255](https://github.com/nocobase/nocobase/pull/11255)) by @2013xile
- **[发布管理]** 生成的初始管理员凭据保留到手动保存或应用删除为止。 ([#11219](https://github.com/nocobase/nocobase/pull/11219)) by @2013xile
- **[Agent 会话]**
  - 统一会话页侧栏工具区的布局，并支持收起和展开侧栏。 ([#11223](https://github.com/nocobase/nocobase/pull/11223)) by @Molunerfinn
  - 发给 Agent 的消息中含长哈希、URL 或无空格英文时，现在会在气泡内换行，不再裁掉每行开头。 ([#11241](https://github.com/nocobase/nocobase/pull/11241)) by @app/nocobase-studio
- **[项目]** 限制长附件历史任务的证据读取量。 ([#11246](https://github.com/nocobase/nocobase/pull/11246)) by @app/nocobase-studio
- **[演示模式]** 安全恢复已结束的每日演示重置失败并推进待处理邮箱清理，避免重复执行已成功的每日重置。 ([#11248](https://github.com/nocobase/nocobase/pull/11248)) by @gchust
- **[应用基础]**
  - 合并重复的设置分组，并将物理外键与逻辑关联字段分开统计。 ([#11253](https://github.com/nocobase/nocobase/pull/11253)) by @katherinehhh
  - 请求日志可识别 API 调用来源，并限制查询参数长度及排除敏感参数。 ([#11254](https://github.com/nocobase/nocobase/pull/11254)) by @2013xile
- **[Skills]** 在开发开始时统一规划前后端，简化常规 CRUD 开发，并在无需常规设计审批停顿的情况下验证完整应用功能。 ([#11260](https://github.com/nocobase/nocobase/pull/11260)) by @chenos
- **[权限]** 统一权限数据范围在操作与分组间的对齐、下拉框宽度及响应式布局。 ([#11262](https://github.com/nocobase/nocobase/pull/11262)) by @katherinehhh

## [nocobase-v3-beta/2026-10-28.2](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-10-28.2)

### 🎉 新特性

- **[演示模式]** 完善演示账户角色显示和重置布局，并为应用提供统一的演示模式判断及有副作用请求拦截能力。 ([#11204](https://github.com/nocobase/nocobase/pull/11204)) by @gchust

### 🐛 修复

- **[Agent]** 会话刷新时及时显示已保存的进度消息，并保留正在生成的执行机回复。 ([#11202](https://github.com/nocobase/nocobase/pull/11202)) by @2013xile
- **[演示模式]** 部署时不再要求填写演示模式的可写数据表变量。 ([#11207](https://github.com/nocobase/nocobase/pull/11207)) by @2013xile

## [release-beta/2026-10-28.1](https://github.com/nocobase/nocobase/releases/tag/release-beta%2F2026-10-28.1)

### 🎉 新特性

- **[Agent]** 支持带任务关联、排队消息和用量的 Runner Agent 对话，并可保留对话历史更换 Agent ([#11189](https://github.com/nocobase/nocobase/pull/11189)) by @2013xile
- **[发布管理]** 支持下载发布版本压缩包，并区分预览和测试环境、查看各环境应用数量 ([#11190](https://github.com/nocobase/nocobase/pull/11190)) by @2013xile
- **[应用模板]** 模板应用默认防止表单和标准动作重复提交，支持安全重试，并为定制应用提供协同升级能力。 ([#11192](https://github.com/nocobase/nocobase/pull/11192)) by @katherinehhh
- **[客户端]** 应用模板在字段旁显示校验原因，自动定位可编辑错误，并在提交失败后保留输入。 ([#11193](https://github.com/nocobase/nocobase/pull/11193)) by @katherinehhh

### 🚀 优化

- **[权限]** 角色权限改用标准顶部标签、紧凑复选框分组、菜单路由和全局授权状态筛选，便于浏览与配置。 ([#11201](https://github.com/nocobase/nocobase/pull/11201)) by @katherinehhh

### 🐛 修复

- **[应用模板]**
  - 删除记录后自动修正无效列表页，并保留筛选、排序及详情返回上下文。 ([#11186](https://github.com/nocobase/nocobase/pull/11186)) by @katherinehhh
  - 模板列表从详情返回时保留排序、每页条数和来源标签，并提供定制应用的源码升级说明。 ([#11187](https://github.com/nocobase/nocobase/pull/11187)) by @katherinehhh
- **[演示模式]** 通过 Users 偏好 API 设置的语言和外观按演示访客会话独立保存，普通部署行为保持不变。 ([#11191](https://github.com/nocobase/nocobase/pull/11191)) by @gchust
- **[Skills]** 允许 Agent 开发无需发布的 App 本地插件，并修复插件 Skill 的 CLI 测试示例在公开 npm 包环境下的运行问题。 ([#11194](https://github.com/nocobase/nocobase/pull/11194)) by @chenos
- **[界面]**
  - 将工作流节点的配置操作显示为紧凑图标按钮，为节点标题保留可读空间。 ([#11195](https://github.com/nocobase/nocobase/pull/11195)) by @mytharcher
  - 将文件预览弹窗的下载按钮移至文件名右侧，避免与窗口右上角的关闭按钮错位。 ([#11196](https://github.com/nocobase/nocobase/pull/11196)) by @mytharcher
- **[Agent]**
  - 发送消息时统一确认最终执行机 Agent，避免为未使用的选择记录切换提示。 ([#11198](https://github.com/nocobase/nocobase/pull/11198)) by @2013xile
  - 对应任务恢复后结清关联会话提问，同时保留更新的问题和未读回复。 ([#11203](https://github.com/nocobase/nocobase/pull/11203)) by @2013xile

## [release-beta/2026-10-27.1](https://github.com/nocobase/nocobase/releases/tag/release-beta%2F2026-10-27.1)

### 🎉 新特性

- **[插件开发]** 支持直接在已有应用的 packages 工作区中创建插件及自定义 scope 插件，无需下载 NocoBase 源码。 ([#11175](https://github.com/nocobase/nocobase/pull/11175)) by @chenos

### 🚀 优化

- **[Skills]** 插件开发指引随 App 依赖版本提供，并在升级时引导迁移旧的全局 Skill。 ([#11178](https://github.com/nocobase/nocobase/pull/11178)) by @chenos

## [release-beta/2026-10-26.3](https://github.com/nocobase/nocobase/releases/tag/release-beta%2F2026-10-26.3)

### 🎉 新特性

- **[命令行]** 支持在应用工作区中使用私有共享包，涵盖开发更新、包检查和独立部署。 ([#11170](https://github.com/nocobase/nocobase/pull/11170)) by @chenos

### 🚀 优化

- **[插件开发]** 可编辑的文件与通知界面统一由 UI Library 提供并附带翻译，同时移除插件自有 Registry 配方和脚手架的 Registry 能力。 ([#11173](https://github.com/nocobase/nocobase/pull/11173)) by @chenos

### 🐛 修复

- **[应用模板]** 模板应用从详情页返回列表时保留搜索、筛选条件和页码。 ([#11177](https://github.com/nocobase/nocobase/pull/11177)) by @katherinehhh
