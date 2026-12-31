import type { DeviceApprovalLocale } from './en-US.js';

const jaJP: DeviceApprovalLocale = {
  formFeedback: {
    required: 'この項目を入力してください。',
    invalidValue: 'この値を確認してください。',
    field: 'この値は使用できません。確認してもう一度お試しください。',
    invalid: '強調表示された項目を確認して、もう一度お試しください。',
    failed:
      '保存できませんでした。入力内容は残っています。もう一度お試しください。',
    network:
      '接続できませんでした。ネットワーク接続を確認して、もう一度お試しください。入力内容は残っています。',
    denied:
      '現在の権限ではこのフォームを送信できません。入力内容は残っています。',
  },
  'deviceApproval.title': 'デバイスを承認',
  'deviceApproval.description':
    'コマンドラインまたは別のデバイスが、このアカウントでのサインインを求めています。自分で開始したサインインの場合だけ承認してください。',
  'deviceApproval.enterCode':
    'デバイスに表示されているコードを入力してください。',
  'deviceApproval.codeLabel': 'コード',
  'deviceApproval.continue': '続ける',
  'deviceApproval.checking': 'コードを確認中…',
  'deviceApproval.confirm':
    'このコードが、デバイスに表示されているコードと一致することを確認してください。',
  'deviceApproval.client': '要求元：{{client}}',
  'deviceApproval.approve': '承認',
  'deviceApproval.approving': '承認中…',
  'deviceApproval.deny': '拒否',
  'deviceApproval.denying': '拒否中…',
  'deviceApproval.approved':
    'デバイスを承認しました。ターミナルに戻って続けてください。このページは閉じてかまいません。',
  'deviceApproval.denied':
    'リクエストを拒否しました。デバイスはサインインしていません。このページは閉じてかまいません。',
  'deviceApproval.expired':
    'このコードは有効期限が切れています。デバイスでサインインをやり直してください。',
  'deviceApproval.invalid':
    'このコードは正しくありません。デバイスの表示を確認して、もう一度お試しください。',
  'deviceApproval.notYours':
    'このコードは、すでに別のアカウントで承認の手続き中です。',
  'deviceApproval.error': '問題が発生しました。もう一度お試しください。',
  'deviceApproval.retry': '再試行',
  'deviceApproval.otherCode': '別のコードを入力',
};

export default jaJP;
