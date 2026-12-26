import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const ptBR: LocaleResource<typeof enUS> = {
  providers: {
    email: 'E-mail',
    smtp: 'SMTP',
    resend: 'Resend',
    feishuWebhook: 'Bot de grupo do Feishu',
    dingtalkWebhook: 'Bot de grupo do DingTalk',
    wecomWebhook: 'Bot de grupo do WeCom',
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
    signatureVerificationSecret: 'Segredo de assinatura',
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
    provider: 'Serviço de envio',
    defaultMailer: 'Usar como serviço de envio padrão',
    replyTo: 'Endereço de resposta',
    host: 'Servidor SMTP',
    port: 'Porta',
    secure: 'Usar TLS',
    aliyun: 'Alibaba Cloud SMS',
    tencent: 'Tencent Cloud SMS',
    notificationTemplate: 'ID do modelo de notificação',
  },
  usedBy: {
    passwordReset: 'Redefinição de senha',
    emailVerification: 'Verificação de e-mail',
    invitations: 'Convites de usuários',
  },
  issues: {
    emailOrigin:
      'Defina app.publicOrigin ou APP_PUBLIC_ORIGIN para incluir links para este aplicativo nos e-mails.',
    dingtalkSecret:
      'Nenhum segredo de assinatura definido. Um bot do DingTalk com assinatura ativa rejeita as solicitações sem uma assinatura válida: defina secret com o segredo de assinatura do bot ou proteja-o com palavras-chave ou uma lista de IPs permitidos.',
    smsNoPhoneDirectory:
      'Sem fonte de telefones dos usuários: ative o plugin de verificação, que guarda os números verificados. Até lá o canal só envia para números indicados na mensagem e não pode ser testado.',
    smsNoNotificationTemplate:
      'Nenhum modelo se chama notification. Adicione um com as variáveis title e body em templates para notificar usuários e testar este canal.',
  },
  errors: {
    channelsLink: 'Canais de notificação',
    sms: {
      signatureInvalid: {
        summary: 'A assinatura de SMS não existe ou não foi aprovada',
        action:
          'Verifique no console do provedor de SMS se a assinatura foi aprovada e informe-a no canal exatamente como aparece lá.',
      },
      templateInvalid: {
        summary: 'O modelo de SMS não existe ou não foi aprovado',
        action:
          'Verifique no console do provedor de SMS se o modelo foi aprovado e pertence a esta conta e corrija o ID do modelo no canal.',
      },
      paramsInvalid: {
        summary: 'Faltam variáveis do modelo de SMS ou elas não são aceitas',
        action:
          'Compare as variáveis do modelo no console do provedor de SMS com os parâmetros de modelo do canal e verifique o tamanho e o conteúdo permitidos em cada uma.',
      },
      invalidPhone: {
        summary: 'O provedor de SMS não aceita este número de telefone',
        action:
          'Verifique o número e o código do país. Se estiverem corretos, pergunte ao provedor de SMS se o número está bloqueado.',
      },
      authFailed: {
        summary: 'O provedor de SMS recusou a chave de acesso',
        action:
          'Verifique a chave de acesso e o segredo dela no canal, e se a chave está ativa e pode enviar SMS.',
      },
      regionNotAllowed: {
        summary: 'O envio de SMS para este país ou região não é permitido',
        action:
          'Permita o país ou a região no console do provedor de SMS e use uma assinatura e um modelo aprovados para esse destino.',
      },
      endpointInvalid: {
        summary: 'O endereço do endpoint de SMS está incorreto',
        action:
          'Corrija o endpoint do canal ou remova-o para usar o endereço padrão do provedor.',
      },
      insufficientBalance: {
        summary: 'A conta de SMS está sem saldo ou sem pacote de SMS',
        action:
          'Recarregue a conta ou compre um pacote de SMS no console do provedor e tente o envio novamente.',
      },
      rateLimited: {
        summary: 'O provedor de SMS limitou a frequência de envio',
        action:
          'Aguarde antes de tentar novamente. Se isso ocorrer com frequência, aumente o limite no console do provedor de SMS.',
      },
      providerUnavailable: {
        summary:
          'Não foi possível acessar o provedor de SMS ou ele não respondeu',
        action:
          'Verifique se o servidor consegue acessar a API do provedor de SMS. Consulte os registros de envio do provedor antes de reenviar, pois a mensagem pode ter sido enviada.',
      },
      aborted: {
        summary: 'A solicitação de SMS terminou antes da resposta do provedor',
        action:
          'Consulte os registros de envio do provedor de SMS antes de reenviar, pois a mensagem pode ter sido enviada.',
      },
      rejected: {
        summary: 'O provedor de SMS rejeitou a mensagem',
        action:
          'Procure este número nos registros de envio do provedor de SMS para ver o motivo.',
      },
    },
    webhook: {
      signatureInvalid: {
        summary: 'A verificação de assinatura do bot de grupo falhou',
        action:
          'Copie novamente o segredo de assinatura do bot para o canal e verifique se o relógio do servidor está correto.',
      },
      keywordMissing: {
        summary: 'A mensagem não contém nenhuma palavra-chave do bot de grupo',
        action:
          'Nas configurações de segurança do bot, adicione uma palavra-chave presente em todas as mensagens ou use outra opção de segurança.',
      },
      ipNotAllowed: {
        summary:
          'O endereço IP do servidor não está na lista de permissões do bot de grupo',
        action:
          'Adicione o endereço IP de saída do servidor à lista de permissões nas configurações de segurança do bot.',
      },
      securityCheck: {
        summary:
          'A mensagem não passou pelas configurações de segurança do bot de grupo',
        action:
          'Verifique o segredo de assinatura, as palavras-chave e a lista de IPs permitidos nas configurações de segurança do bot.',
      },
      webhookInvalid: {
        summary:
          'O endereço do webhook é inválido ou o bot de grupo não está mais disponível',
        action:
          'Verifique se o bot ainda está no grupo e ativado e copie novamente o endereço do webhook para o canal.',
      },
      refused: {
        summary: 'O bot de grupo recusou a solicitação',
        action:
          'Verifique o endereço do webhook e o segredo de assinatura no canal.',
      },
      messageInvalid: {
        summary:
          'O bot de grupo não aceitou o formato ou o conteúdo da mensagem',
        action: 'Encurte a mensagem, verifique o formato e envie-a novamente.',
      },
      rateLimited: {
        summary:
          'As mensagens são enviadas ao bot de grupo com muita frequência',
        action:
          'Aguarde um minuto antes de tentar novamente e envie menos mensagens a este grupo.',
      },
      rejected: {
        summary: 'O serviço do bot de grupo não aceitou a mensagem',
        action:
          'Procure o código de erro na documentação da plataforma e verifique as configurações do bot. Se o serviço estiver fora do ar, tente mais tarde.',
      },
      unreachable: {
        summary:
          'Não foi possível acessar o serviço do bot de grupo ou ele não respondeu a tempo',
        action:
          'Verifique a rede, o DNS, o proxy e o firewall do servidor, e se ele consegue abrir o endereço do webhook por HTTPS.',
      },
    },
    email: {
      authFailed: {
        summary: 'O servidor de e-mail recusou o usuário ou a senha',
        action:
          'Verifique o usuário e a senha do remetente. Alguns serviços exigem uma senha de aplicativo ou a ativação do SMTP nas configurações da caixa de correio.',
      },
      connectionFailed: {
        summary: 'Não foi possível conectar ao servidor de e-mail',
        action:
          'Verifique o host SMTP, a porta e a opção TLS (a porta 465 usa TLS; a 587 normalmente não), e se o firewall permite a conexão.',
      },
      timeout: {
        summary: 'O servidor de e-mail não respondeu a tempo',
        action:
          'Verifique o host SMTP, a porta e a opção TLS. Em geral, a causa é uma porta bloqueada ou a opção TLS incorreta.',
      },
      tlsFailed: {
        summary: 'A conexão segura com o servidor de e-mail falhou',
        action:
          'Verifique se a opção TLS corresponde à porta e se o certificado do servidor de e-mail é válido para o host SMTP.',
      },
      hostNotFound: {
        summary: 'O nome do host do servidor de e-mail não foi encontrado',
        action:
          'Verifique a grafia do host SMTP e as configurações de DNS do servidor.',
      },
      addressRefused: {
        summary:
          'O servidor de e-mail recusou o endereço do remetente ou do destinatário',
        action:
          'Verifique se o destinatário existe e se o endereço do remetente pertence à conta de login ou a um domínio verificado.',
      },
      contentRefused: {
        summary: 'O serviço de e-mail recusou o conteúdo da mensagem',
        action:
          'Verifique o tamanho, os links e os anexos do e-mail, e se o serviço o marcou como spam.',
      },
      resendKeyInvalid: {
        summary: 'O Resend recusou a chave de API',
        action:
          'Crie no Resend uma chave de API com permissão de envio e informe-a nas configurações do remetente.',
      },
      resendDomain: {
        summary: 'O Resend recusou o endereço do remetente ou o e-mail',
        action:
          'Verifique o domínio do remetente no Resend e use um endereço desse domínio. Até lá, o Resend só envia para o seu próprio endereço.',
      },
      quotaExceeded: {
        summary: 'A cota de envio do Resend acabou',
        action:
          'Aguarde a renovação da cota ou mude para um plano maior no Resend.',
      },
      rateLimited: {
        summary: 'Muitos e-mails estão sendo enviados ao mesmo tempo',
        action:
          'Aguarde um pouco antes de tentar novamente. Se isso ocorrer com frequência, aumente o limite do serviço de e-mail ou distribua os envios grandes.',
      },
      resendUnreachable: {
        summary: 'Não foi possível acessar o Resend',
        action:
          'Verifique se o servidor consegue abrir https://api.resend.com pela rede, pelo proxy e pelo firewall.',
      },
      unavailable: {
        summary: 'O serviço de e-mail está indisponível ou recusou o e-mail',
        action: 'Verifique o status do serviço de e-mail e tente mais tarde.',
      },
    },
  },
};

export default ptBR;
