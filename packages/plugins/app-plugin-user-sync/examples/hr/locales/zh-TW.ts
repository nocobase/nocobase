import type { HrLocale } from './en-US.js';

const zhTW: HrLocale = {
  title: 'HR 系統',
  baseUrl: '介面網址',
  baseUrlHint: '填寫完整網址，例如 https://hr.example.com/api。',
  apiKey: '介面金鑰',
  invalidUrl: '請填寫以 https:// 或 http:// 開頭的完整網址。',
  unreachable: '無法連線到 HR 系統，請檢查介面網址。',
  denied: 'HR 系統拒絕了該介面金鑰。',
  failed: 'HR 系統傳回錯誤。',
  invalidData: 'HR 系統傳回的資料格式無法識別。',
};

export default zhTW;
