import type { HrLocale } from './en-US.js';

const zhCN: HrLocale = {
  title: 'HR 系统',
  baseUrl: '接口地址',
  baseUrlHint: '填写完整地址，例如 https://hr.example.com/api。',
  apiKey: '接口密钥',
  invalidUrl: '请填写以 https:// 或 http:// 开头的完整地址。',
  unreachable: '无法连接 HR 系统，请检查接口地址。',
  denied: 'HR 系统拒绝了该接口密钥。',
  failed: 'HR 系统返回错误。',
  invalidData: 'HR 系统返回的数据格式无法识别。',
};

export default zhCN;
