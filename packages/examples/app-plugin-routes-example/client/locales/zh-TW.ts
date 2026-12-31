import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const zhTW: LocaleResource<typeof enUS> = {
  providerDescription: '此頁面使用由同一客戶端外掛貢獻的提供程式。',
  loadError: '無法載入伺服器路由。',
  clientExample: '客戶端路由範例',
  title: '路線範例',
  pageDescription: '它是延遲載入的，並從同一外掛的伺服器路由讀取回應。',
  loading: '正在載入伺服器資料...',
  retry: '重試請求',
  plugin: '外掛',
  scope: '範圍',
  message: '留言',
  settingsTitle: '路由範例設定',
  settingsDescription: '由路由範例外掛透過 defineSystemSettingsRoutes() 宣告。',
  settingsBody:
    '這個設定頁來自外掛：它以 defineSystemSettingsRoutes() 宣告，加入「系統」分類，掛在 /settings 下。',
  workspaceTitle: '請求工作台',
  workspaceSections: '請求工作台分區',
  workspaceGroup: '請求',
  workspaceInbox: '收件匣',
  workspaceMine: '我的',
  workspaceDone: '已完成',
  workspaceListDescription:
    '此分類下的範例請求。開啟一筆，側邊欄中的分類仍保持選取。',
  workspaceRequest: '請求 #{{id}}',
  workspaceRequestTitle: '請求',
  workspaceRequestDescription:
    '此詳情頁沒有自己的選單項目，它讓開啟它的分類保持選取。',
  workspaceRequestMissing: '此請求不存在。',
  workspaceNew: '新增請求',
  workspaceNewDescription: '請求工作台側邊欄的主要操作開啟此頁面。',
  libraryTitle: '文件庫',
  libraryNavigation: '文件庫資料夾與標籤',
  libraryFolders: '資料夾',
  libraryLabels: '標籤',
  libraryFolderProjects: '專案',
  libraryFolderWebsite: '網站',
  libraryFolderMobile: '行動應用程式',
  libraryFolderContracts: '合約',
  libraryFolderArchive: '封存',
  libraryLabelUrgent: '緊急',
  libraryLabelReview: '審閱中',
  libraryLabelFinance: '財務',
  libraryFolder: '資料夾',
  libraryLabel: '標籤',
  libraryDescription:
    '範例文件。側邊欄中的資料夾與標籤來自文件庫的資料，而非路由。',
  libraryDocument: '文件 #{{id}}',
  libraryEmpty: '這裡還沒有文件。',
  libraryMissing: '此資料夾或標籤不存在。',
  libraryNew: '新增文件',
  libraryNewDescription: '文件庫側邊欄的主要操作會開啟此頁面。',
};

export default zhTW;
