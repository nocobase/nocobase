import type { HrLocale } from './en-US.js';

const jaJP: HrLocale = {
  title: '人事システム',
  baseUrl: 'API の URL',
  baseUrlHint: 'https://hr.example.com/api のような完全な URL を入力します。',
  apiKey: 'API キー',
  invalidUrl: 'https:// または http:// で始まる完全な URL を入力してください。',
  unreachable: '人事システムに接続できません。API の URL を確認してください。',
  denied: '人事システムが API キーを拒否しました。',
  failed: '人事システムがエラーを返しました。',
  invalidData: '人事システムから返されたデータの形式を認識できません。',
};

export default jaJP;
