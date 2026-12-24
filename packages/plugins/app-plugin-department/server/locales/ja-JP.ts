import directory from '../../shared/directory-locales/ja-JP.js';
import type { DepartmentServerResource } from './en-US.js';

const jaJP: DepartmentServerResource = {
  ...directory,
  errors: {
    NOT_FOUND: 'レコードが見つかりません。',
    REFERENCED_RESOURCE_NOT_FOUND: '参照先のレコードがありません。',
    INVALID_INPUT: '送信した項目を確認してください。',
    DEPARTMENT_NAME_TAKEN: '同じ上位部署に、同じ名前の部署がすでにあります。',
    DEPARTMENT_NAME_INVALID: '部署名に「/」は使えません。',
    DEPARTMENT_HAS_CHILDREN: '先に下位部署を移動または削除してください。',
    DEPARTMENT_PARENT_INVALID:
      'この部署やその下位部署を上位部署には指定できません。',
    ASSIGNMENT_DUPLICATED: 'このメンバーはすでにこの部署に所属しています。',
    PRIMARY_DEPARTMENT_REQUIRED: '主所属は1つだけ指定してください。',
    JOB_TITLE_NAME_TAKEN: 'この役職はすでにあります。',
    JOB_TITLE_DISABLED: '有効な役職を選択してください。',
    JOB_TITLE_IN_USE: '一度使用された役職は、無効化のみ可能です。',
    USER_NOT_ELIGIBLE: 'このアカウントは部署に追加できません。',
    MEMBER_DISPOSITION_REQUIRED: 'すべてのメンバーの異動先を選択してください。',
    MEMBERS_CHANGED:
      'メンバーが変更されました。再読み込みしてから続けてください。',
    REPORTING_CYCLE: 'この変更を行うと、上司と部下の関係が循環してしまいます。',
    BODY_TOO_LARGE: 'リクエストサイズが 4 MB を超えています。',
    LOCK_TIMEOUT:
      'ほかのユーザーが部署を変更しています。しばらくしてからもう一度お試しください。',
    TOO_MANY_DEPARTMENT_OPTIONS:
      '該当する部署が2,000件を超えています。条件を絞って再検索してください。',
  },
};

export default jaJP;
