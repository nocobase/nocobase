import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const zhCN: LocaleResource<typeof enUS> = {
  providerDescription: '此页面使用同一客户端插件提供的 Provider。',
  loadError: '无法加载服务端路由。',
  clientExample: '客户端路由示例',
  title: '路由示例',
  pageDescription: '此页面按需加载，并读取同一插件服务端路由的响应。',
  loading: '正在加载服务端数据…',
  retry: '重试请求',
  plugin: '插件',
  scope: '作用域',
  message: '消息',
  settingsTitle: '路由示例设置',
  settingsDescription: '由路由示例插件通过 defineSystemSettingsRoutes() 声明。',
  settingsBody:
    '这个设置页来自插件：它用 defineSystemSettingsRoutes() 声明，加入“系统”分类，挂在 /settings 下。',
  workspaceTitle: '请求工作台',
  workspaceSections: '请求工作台分区',
  workspaceGroup: '请求',
  workspaceInbox: '收件箱',
  workspaceMine: '我的',
  workspaceDone: '已完成',
  workspaceListDescription:
    '此分类下的示例请求。打开一条，侧边栏中的分类仍保持选中。',
  workspaceRequest: '请求 #{{id}}',
  workspaceRequestTitle: '请求',
  workspaceRequestDescription:
    '此详情页没有自己的菜单项，它让打开它的分类保持选中。',
  workspaceRequestMissing: '此请求不存在。',
  workspaceNew: '新建请求',
  workspaceNewDescription: '请求工作台侧边栏的主操作打开此页面。',
};

export default zhCN;
