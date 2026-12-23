import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const jaJP: LocaleResource<typeof enUS> = {
  channels: {
    inApp: 'アプリ内',
  },
  providers: {
    builtIn: '組み込み',
  },
  errors: {
    authenticationRequired: 'サインインが必要です。',
    invalidPageToken: 'pageToken は、この一覧が返したトークンではありません。',
    notFound: '通知メッセージが見つかりませんでした。',
  },
};

export default jaJP;
