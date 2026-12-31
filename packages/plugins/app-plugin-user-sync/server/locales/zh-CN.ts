import type { UserSyncServerResource } from './en-US.js';

const zhCN: UserSyncServerResource = {
  errors: {
    sourceNotFound: '该同步来源已不存在。',
    nameTaken: '已有同名的来源。',
    authenticatorTaken: '该认证器已被其他来源使用。',
    sourceChanged: '设置已被他人修改，请重新打开后再试。',
    writing: '“{{name}}”正在写入，请在完成后再试。',
    identityLocked: '已写入过数据，不能更换连接方式、认证器和外部 ID 设置。',
    secretRequired: '服务器地址已更改，请重新输入密码。',
    readOnly: '此应用不能保存设置。',
    inDeployment: '该来源由部署配置定义，只能在部署配置中删除。',
    testLimit: '测试连接过于频繁，请一分钟后再试。',
    testUnsupported: '该来源类型不支持测试连接。',
    typeUnknown: '该来源类型的插件未启用。',
    modeUnsupported: '该来源类型不支持此连接方式。',
    authenticatorRequired: '请选择认证器。',
    authenticatorMissing: '该认证器已不存在。',
    nothingToSync: '请至少打开“同步用户”或“同步部门”。',
    createAccountsRequired:
      '两个关联开关都关闭时，必须打开“为新用户创建账号”。',
    departmentsUnavailable: '部门插件未启用，不能同步部门。',
    parentMissing: '上级部门已删除，请重新选择。',
    parentOwn: '上级部门不能是该来源同步的部门或其下级。',
    parentRequired: '创建部门前，请先选择上级部门。',
    departmentNameInvalid: '请输入部门名称，最多 100 个字符，不能包含“/”。',
    departmentNameTaken: '上级部门下已有同名部门，请输入其他名称。',
    departmentToCreateTaken:
      '上级部门下已有部门与要为该来源创建的部门同名。请先修改已有部门的名称，或在来源设置中修改部门名称，再重新同步。',
    fieldRequired: '请填写{{label}}。',
    fieldInvalid: '{{label}}无效。',
    fieldUnknown: '该来源类型没有设置项“{{field}}”。',
    runSuperseded: '本次同步已失效。',
    runSourceChanged: '来源已更改，本次同步已失效。',
    planOutdated: '预览已在另一个页签中更新，请重新查看。',
    runNotFound: '本次同步已不存在。',
    sourceUnavailable: '该来源存在问题，不能同步，请检查设置。',
    configBusy: '其他设置正在保存，请重试。',
    choiceInvalid: '部分处理方式已不可用，请重新选择。',
  },
  connection: {
    tooManyUsers: '来源的用户超过 10,000 个，请拆分为多个来源。',
    tooManyDepartments: '来源的部门超过 2,500 个，请拆分为多个来源。',
    CONFIG_INVALID: '来源设置不完整或无法使用，请检查设置。',
    UNREACHABLE: '无法连接来源，请检查地址和网络。',
    ACCESS_DENIED: '账号或密钥错误，或没有读取权限。',
    INCOMPLETE: '没有读取完整，请稍后重试或缩小同步范围。',
    INVALID_DATA: '来源返回的数据不符合要求，请联系来源插件的提供方。',
    UNKNOWN: '连接失败，请查看服务日志。',
  },
  review: {
    renamed: '（原）',
    renamedAgain: '（原{{number}}）',
  },
};

export default zhCN;
