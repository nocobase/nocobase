import type { FileUiResource } from './en-US.js';
const messages = {
  'files.ooxmlLoadFailed':
    'Не удалось показать этот файл Office (Office Open XML).',
  'files.ooxmlLoadTimedOut': 'Предпросмотр не загрузился за {{minutes}} мин.',
  'files.previewRequestFailed':
    'Не удалось получить предпросмотр ({{status}}).',
  uploadFailed: 'Не удалось загрузить файл.',
  fileLimitReached: 'Добавлено максимальное число файлов.',
  fileTooLarge: 'Файл больше допустимого размера.',
  fileTypeNotAllowed: 'Файлы этого типа загружать нельзя.',
  removalFailed: 'Не удалось удалить файл.',
  urlNotAllowed: 'Этот URL файла использовать нельзя.',
  downloadFailed: 'Не удалось скачать файл.',
  invalidUrl: 'URL файла не указан или его нельзя использовать.',
  pdfPreviewFailed: 'Не удалось загрузить предпросмотр PDF.',
  pdfPreviewMarkup: 'Вместо PDF по URL файла получен HTML или XML.',
  previewFailed: 'Не удалось загрузить предпросмотр файла.',
  'files.empty': 'Файлов нет',
  'files.preview': 'Предпросмотр',
  'files.download': 'Скачать',
  'files.remove': 'Удалить',
  'files.chooseMany': 'Выбрать файлы',
  'files.chooseOne': 'Выбрать файл',
  'files.retry': 'Повторить',
  'files.done': 'Готово',
  'files.uploading': 'Загрузка',
  'files.longWait': 'Загрузка ещё идёт. Подождите или отмените.',
  'files.failed': 'Ошибка',
  'files.pending': 'Ожидает',
  'files.previous': 'Предыдущий файл',
  'files.next': 'Следующий файл',
  'files.loadingPreview': 'Загрузка предпросмотра…',
  'files.downloadFile': 'Скачать файл',
  'files.previewUnavailable': 'Файлы этого типа нельзя просмотреть.',
  'files.imageFailed':
    'Не удалось показать изображение. Возможно, файл повреждён или его формат не поддерживается.',
  'files.officeFailed': 'Office Online не смог загрузить этот файл.',
  'files.officeUrl':
    'Для просмотра в Office Online нужен полный URL файла, доступный из интернета.',
  'files.cancelFile': 'Отменить загрузку «{{filename}}»',
  'files.status.uploading': 'Загрузка',
  'files.status.pending': 'Ожидает',
  'files.status.error': 'Ошибка',
};

const resource: FileUiResource = { fileUi: messages };
export default resource;
