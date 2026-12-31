import type { LocaleResource } from '@nocobase/i18n';

import pagesRuRU from '../../shared/locales/pages.ru-RU.js';
import type enUS from './en-US.js';

const ruRU: LocaleResource<typeof enUS> = {
  access: pagesRuRU.access,
  errors: {
    originalNotFound: 'Исходного письма больше нет у почтового провайдера.',
    originalTooLarge:
      'Исходное письмо превышает ограничение на скачивание — 40 МиБ.',
    operationUnsupported: 'Это действие с почтой недоступно.',
    connectionAuthenticationFailed:
      'Ошибка аутентификации {{protocol}}. Проверьте логин и пароль или пароль приложения.',
    connectionHostNotFound:
      'Не удалось найти хост {{protocol}}. Проверьте имя сервера.',
    connectionConnectionRefused:
      'Сервер {{protocol}} отклонил подключение. Проверьте хост, порт и доступность сервера.',
    connectionConnectionTimeout:
      'Истекло время ожидания подключения {{protocol}}. Проверьте настройки сервера и сети.',
    connectionCertificateInvalid:
      'Не удалось проверить сертификат {{protocol}}. Проверьте сертификат и имя сервера.',
    connectionTlsFailed:
      'Не удалось установить TLS-соединение {{protocol}}. Проверьте настройки SSL/STARTTLS и порт.',
    connectionConnectionFailed:
      'Не удалось подключиться по {{protocol}}. Проверьте настройки сервера и сети.',
    connectionHostNotAllowed:
      'Этот адрес сервера {{protocol}} не разрешён. Укажите общедоступный адрес сервера почтового провайдера.',
    connectionConnectionLost:
      'Соединение {{protocol}} прервано. Повторите попытку.',
    imapMoveLocationChanged:
      'Выбранная папка или письмо изменились. Выполните синхронизацию и снова откройте исходную папку.',
    imapMoveNotWritable:
      'В выбранной папке это действие запрещено. Проверьте права доступа к почтовому ящику.',
    imapMoveSourceRequired:
      'Чтобы переместить или удалить письмо, сначала откройте папку, в которой оно находится.',
    imapMoveUnsupported:
      'Этот сервер не поддерживает безопасное перемещение писем. Воспользуйтесь своей почтовой программой.',
    imapTrashNotFound:
      'У этой учётной записи нет папки «Корзина». Воспользуйтесь своей почтовой программой.',
    imapMoveOutcomeUnknown:
      'Перемещение не завершено, или его результат неизвестен. Проверьте почтовый ящик, прежде чем повторять попытку.',
    invalidRecipient:
      'Прежде чем отправить письмо, исправьте адреса и имена получателей.',
    accessDenied: 'Нужен доступ к почте.',
    idempotencyConflict:
      'Этот ключ идемпотентности уже связан с другим запросом.',
    invalidRequest: 'Некорректный запрос к почте.',
    accountCredentialsInvalid:
      'Не удалось войти в почтовый ящик. Проверьте логин и пароль или код авторизации и убедитесь, что включён доступ по IMAP/SMTP. Для Gmail и некоторых других сервисов может понадобиться пароль приложения.',
    requestFailed: 'Не удалось выполнить запрос к почте.',
    providerRateLimited:
      'Почтовый сервис получает слишком много запросов. Повторите попытку позже.',
    providerUnavailable:
      'Не удалось связаться с почтовым сервисом. Повторите попытку позже.',
    reauthorizationRequired:
      'Чтобы пользоваться этой почтовой учётной записью, подключите её заново.',
    syncRunNotFound: 'Запись о синхронизации почты не найдена.',
    forwardAttachmentUnavailable:
      'Не удалось скачать вложение. Проверьте исходное письмо и повторите попытку.',
    attachmentsTooLarge: 'Общий размер вложений не должен превышать 25 МБ.',
    messageNotFound: 'Письмо не найдено.',
    authorizationStateRequired:
      'Не передан параметр состояния авторизации почты.',
    settingsChanged:
      'Другой пользователь только что изменил настройки. Обновите страницу и повторите попытку.',
    settingsStoreDisabled:
      'В этом приложении нет хранилища настроек, поэтому изменить их можно только в config.yml.',
    settingsSecretKeys:
      'Прежде чем сохранять здесь секрет, задайте secrets.keys в config.yml.',
    settingsRejected:
      'Настройки не приняты. Проверьте значения и повторите попытку.',
    providerNameTaken: 'Это название уже занято.',
    providerInUse: 'Через этого провайдера ещё подключены учётные записи.',
    providerNotDeletable:
      'Этот провайдер задан настройками развёртывания, его можно только отключить.',
    providerNotFound: 'Этого провайдера больше нет.',
  },
};

export default ruRU;
