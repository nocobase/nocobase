import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const ruRU: LocaleResource<typeof enUS> = {
  providers: {
    email: 'Электронная почта',
    smtp: 'SMTP',
    resend: 'Resend',
    feishuWebhook: 'Групповой бот Feishu',
    dingtalkWebhook: 'Групповой бот DingTalk',
    wecomWebhook: 'Групповой бот WeCom',
    sms: 'SMS',
  },
  summary: {
    mailer: 'Почтовый сервис',
    server: 'Сервер',
    encryption: 'Шифрование',
    username: 'Имя пользователя',
    password: 'Пароль',
    sender: 'Отправитель',
    apiKey: 'API-ключ',
    webhook: 'Webhook',
    signingSecret: 'Секрет подписи',
    signatureVerificationSecret: 'Секрет подписи',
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
    provider: 'Способ отправки',
    defaultMailer: 'Служба отправки по умолчанию',
    replyTo: 'Адрес для ответа',
    host: 'SMTP-сервер',
    port: 'Порт',
    secure: 'Использовать TLS',
    aliyun: 'Alibaba Cloud SMS',
    tencent: 'Tencent Cloud SMS',
    notificationTemplate: 'ID шаблона уведомлений',
  },
  usedBy: {
    passwordReset: 'Сброс пароля',
    emailVerification: 'Подтверждение электронной почты',
    invitations: 'Приглашения пользователей',
  },
  issues: {
    emailOrigin:
      'Задайте app.publicOrigin или APP_PUBLIC_ORIGIN, чтобы добавлять в письма ссылки на это приложение.',
    dingtalkSecret:
      'Секрет подписи не задан. Бот DingTalk с включённой подписью отклоняет все запросы без действительной подписи: укажите в secret секрет подписи бота или защитите бота ключевыми словами либо списком разрешённых IP.',
    smsNoPhoneDirectory:
      'Нет источника телефонов пользователей: включите плагин проверки, который хранит подтверждённые номера. До этого канал отправляет SMS только на номера, указанные в сообщении, и не может отправить тестовое.',
    smsNoNotificationTemplate:
      'Нет шаблона с именем notification. Добавьте в templates шаблон с переменными title и body, чтобы уведомлять пользователей и проверять канал.',
  },
};

export default ruRU;
