import type { FileUiResource } from './en-US.js';
const messages = {
  'files.ooxmlLoadFailed':
    'この Office ファイル（Office Open XML）を表示できませんでした。',
  'files.ooxmlLoadTimedOut':
    '{{minutes}}分以内にプレビューを読み込めませんでした。',
  'files.previewRequestFailed':
    'プレビューを取得できませんでした（{{status}}）。',
  uploadFailed: 'ファイルをアップロードできませんでした。',
  fileLimitReached: 'ファイル数の上限に達しています。',
  fileTooLarge: 'ファイルサイズが上限を超えています。',
  fileTypeNotAllowed: 'この形式のファイルはアップロードできません。',
  removalFailed: 'ファイルを削除できませんでした。',
  urlNotAllowed: 'このファイル URL は使用できません。',
  downloadFailed: 'ファイルをダウンロードできませんでした。',
  invalidUrl: 'ファイルの URL がないか、使用できない URL です。',
  pdfPreviewFailed: 'PDF のプレビューを読み込めませんでした。',
  pdfPreviewMarkup:
    'ファイルの URL から PDF ではなく HTML または XML が返されました。',
  previewFailed: 'ファイルのプレビューを読み込めませんでした。',
  'files.empty': 'ファイルはありません',
  'files.preview': 'プレビュー',
  'files.download': 'ダウンロード',
  'files.remove': '削除',
  'files.chooseMany': 'ファイルを選択',
  'files.chooseOne': 'ファイルを選択',
  'files.retry': '再試行',
  'files.done': '完了',
  'files.uploading': 'アップロード中',
  'files.longWait':
    'まだアップロード中です。このまま待つか、キャンセルしてください。',
  'files.failed': '失敗',
  'files.pending': '待機中',
  'files.previous': '前のファイル',
  'files.next': '次のファイル',
  'files.loadingPreview': 'プレビューを読み込み中…',
  'files.downloadFile': 'ファイルをダウンロード',
  'files.previewUnavailable': 'この形式のファイルはプレビューできません。',
  'files.imageFailed':
    '画像を表示できませんでした。破損しているか、対応していない形式の可能性があります。',
  'files.officeFailed': 'Office Online でこのファイルを読み込めませんでした。',
  'files.officeUrl':
    'Office Online で表示するには、インターネットからアクセスできるファイルの絶対 URL が必要です。',
  'files.cancelFile': '「{{filename}}」のアップロードをキャンセル',
  'files.status.uploading': 'アップロード中',
  'files.status.pending': '待機中',
  'files.status.error': '失敗',
};

const resource: FileUiResource = { fileUi: messages };
export default resource;
