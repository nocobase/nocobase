import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const ptBR: LocaleResource<typeof enUS> = {
  providers: {
    email: 'E-mail',
    smtp: 'SMTP',
    resend: 'Resend',
    feishuWebhook: 'Bot de grupo do Feishu',
    dingtalkWebhook: 'Bot de grupo do DingTalk',
    sms: 'SMS',
  },
  summary: {
    mailer: 'Serviço de e-mail',
    server: 'Servidor',
    encryption: 'Criptografia',
    username: 'Usuário',
    password: 'Senha',
    sender: 'Remetente',
    apiKey: 'Chave de API',
    webhook: 'Webhook',
    signingSecret: 'Segredo de assinatura',
    service: 'Serviço',
    signName: 'Assinatura',
    templates: 'Modelos',
    accessKeyId: 'AccessKey ID',
    accessKeySecret: 'AccessKey Secret',
    endpoint: 'Endpoint',
    secretId: 'SecretId',
    secretKey: 'SecretKey',
    sdkAppId: 'SDK AppID',
    region: 'Região',
  },
  fields: {
    replyTo: 'Endereço de resposta',
    mailerEffect:
      'O serviço de e-mail em Configurações › E-mail usado no envio. Vazio usa o padrão.',
    host: 'Servidor SMTP',
    port: 'Porta',
    secure: 'Usar TLS',
    secureEffect:
      'Ative para a porta 465; deixe desativado para a 587, que criptografa via STARTTLS.',
    signingSecretEffect:
      'O segredo de assinatura do robô, quando a assinatura está ativada.',
    aliyun: 'Alibaba Cloud SMS',
    tencent: 'Tencent Cloud SMS',
    notificationTemplate: 'ID do modelo de notificação',
    notificationTemplateEffect:
      'Um modelo aprovado com as variáveis title e body, usado para notificações e testes.',
  },
  issues: {
    emailOrigin:
      'Defina app.publicOrigin ou APP_PUBLIC_ORIGIN para incluir links para este aplicativo nos e-mails.',
    dingtalkSecret:
      'Nenhum segredo de assinatura definido. Um robô do DingTalk com assinatura ativa rejeita mensagens sem ele: defina secret com o segredo de assinatura do robô ou proteja-o com palavras-chave ou lista de IPs permitidos.',
    smsNoPhoneDirectory:
      'Sem fonte de telefones dos usuários: ative o plugin de verificação, que guarda os números verificados. Até lá o canal só envia para números indicados na mensagem e não pode ser testado.',
    smsNoNotificationTemplate:
      'Nenhum modelo se chama notification. Adicione um com as variáveis title e body em templates para notificar usuários e testar este canal.',
  },
};

export default ptBR;
