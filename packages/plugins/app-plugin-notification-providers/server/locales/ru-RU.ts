import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const ruRU: LocaleResource<typeof enUS> = {
  providers: {
    email: 'Электронная почта',
    smtp: 'SMTP',
    resend: 'Resend',
    feishuWebhook: 'Групповой бот Feishu',
    dingtalkWebhook: 'Групповой бот DingTalk',
    sms: 'SMS',
  },
  summary: {
    mailer: 'Почтовый сервис',
    server: 'Сервер',
    encryption: 'Шифрование',
    username: 'Имя пользователя',
    password: 'Пароль',
    sender: 'Отправитель',
    apiKey: 'Ключ API',
    webhook: 'Webhook',
    signingSecret: 'Секрет подписи',
    service: 'Сервис',
    signName: 'Подпись',
    templates: 'Шаблоны',
    accessKeyId: 'AccessKey ID',
    accessKeySecret: 'AccessKey Secret',
    endpoint: 'Конечная точка',
    secretId: 'SecretId',
    secretKey: 'SecretKey',
    sdkAppId: 'SDK AppID',
    region: 'Регион',
  },
  fields: {
    replyTo: 'Адрес для ответа',
    mailerEffect:
      'Почтовый сервис из Настройки › Почта, через который идёт отправка. Пусто — сервис по умолчанию.',
    host: 'SMTP-сервер',
    port: 'Порт',
    secure: 'Использовать TLS',
    secureEffect:
      'Включите для порта 465; для 587, который шифрует через STARTTLS, оставьте выключенным.',
    signingSecretEffect:
      'Секрет подписи робота, если для него включена подпись.',
    aliyun: 'Alibaba Cloud SMS',
    tencent: 'Tencent Cloud SMS',
    notificationTemplate: 'ID шаблона уведомлений',
    notificationTemplateEffect:
      'Одобренный шаблон с переменными title и body для уведомлений и тестов.',
  },
  issues: {
    emailOrigin:
      'Задайте app.publicOrigin или APP_PUBLIC_ORIGIN, чтобы добавлять в письма ссылки на это приложение.',
    dingtalkSecret:
      'Секрет подписи не задан. Робот DingTalk с включённой подписью отклоняет все сообщения без него: задайте secret или защитите робота ключевыми словами либо списком разрешённых IP.',
    smsNoPhoneDirectory:
      'Нет источника телефонов пользователей: включите плагин проверки, который хранит подтверждённые номера. До этого канал отправляет только на номера из сообщения и не может отправить тест.',
    smsNoNotificationTemplate:
      'Нет шаблона с именем notification. Добавьте в templates шаблон с переменными title и body, чтобы уведомлять пользователей и проверять канал.',
  },
};

export default ruRU;
