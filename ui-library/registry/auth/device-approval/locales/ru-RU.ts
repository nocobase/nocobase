import type { DeviceApprovalLocale } from './en-US.js';

const ruRU: DeviceApprovalLocale = {
  formFeedback: {
    required: 'Заполните это поле.',
    invalidValue: 'Проверьте это значение.',
    field: 'Это значение не принято. Проверьте его и повторите попытку.',
    invalid: 'Проверьте выделенные поля и повторите попытку.',
    failed:
      'Не удалось сохранить. Введённые данные остались в форме. Повторите попытку.',
    network:
      'Не удалось подключиться. Проверьте соединение и повторите попытку. Введённые данные остались в форме.',
    denied:
      'У вас нет прав на отправку этой формы. Введённые данные остались в форме.',
  },
  'deviceApproval.title': 'Подключение устройства',
  'deviceApproval.description':
    'Командная строка или другое устройство запрашивает вход под вашей учётной записью. Разрешайте, только если вы сами начали этот вход.',
  'deviceApproval.enterCode': 'Введите код, показанный на устройстве.',
  'deviceApproval.codeLabel': 'Код',
  'deviceApproval.continue': 'Продолжить',
  'deviceApproval.checking': 'Проверка кода…',
  'deviceApproval.confirm':
    'Убедитесь, что этот код совпадает с кодом на устройстве.',
  'deviceApproval.client': 'Запрос от: {{client}}',
  'deviceApproval.approve': 'Разрешить',
  'deviceApproval.approving': 'Подтверждение…',
  'deviceApproval.deny': 'Отклонить',
  'deviceApproval.denying': 'Отклонение…',
  'deviceApproval.approved':
    'Вход с устройства разрешён. Вернитесь в терминал, чтобы продолжить; эту страницу можно закрыть.',
  'deviceApproval.denied':
    'Запрос отклонён. Вход на устройстве не выполнен; эту страницу можно закрыть.',
  'deviceApproval.expired':
    'Срок действия кода истёк. Начните вход на устройстве заново.',
  'deviceApproval.invalid':
    'Код неверен. Сверьте его с кодом на устройстве и повторите попытку.',
  'deviceApproval.notYours':
    'Этот код уже подтверждается под другой учётной записью.',
  'deviceApproval.error': 'Что-то пошло не так. Повторите попытку.',
  'deviceApproval.retry': 'Повторить',
  'deviceApproval.otherCode': 'Ввести другой код',
};

export default ruRU;
