import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

import pagesPtBR from '../../shared/locales/pages.pt-BR.js';

const ptBR: LocaleResource<typeof enUS> = {
  access: pagesPtBR.access,
  errors: {
    originalNotFound:
      'A mensagem original não está mais disponível no provedor de e-mail.',
    originalTooLarge:
      'A mensagem original excede o limite de download de 40 MiB.',
    operationUnsupported: 'Esta operação de e-mail não está disponível.',
    connectionAuthenticationFailed:
      'Falha na autenticação {{protocol}}. Verifique o login e a senha ou senha de aplicativo.',
    connectionHostNotFound:
      'Não foi possível resolver o host {{protocol}}. Verifique o nome do servidor.',
    connectionConnectionRefused:
      'A conexão {{protocol}} foi recusada. Verifique o host, a porta e a disponibilidade do servidor.',
    connectionConnectionTimeout:
      'A conexão {{protocol}} expirou. Verifique o servidor e a rede.',
    connectionCertificateInvalid:
      'Falha na validação do certificado {{protocol}}. Verifique o certificado e o nome do host.',
    connectionTlsFailed:
      'Falha na negociação TLS de {{protocol}}. Verifique SSL/STARTTLS e a porta.',
    connectionConnectionFailed:
      'Falha na conexão {{protocol}}. Verifique o servidor e a rede.',
    connectionHostNotAllowed:
      'O endereço do servidor {{protocol}} não é permitido. Use o endereço público do servidor do provedor de e-mail.',
    connectionConnectionLost:
      'A conexão {{protocol}} foi perdida. Tente novamente.',

    imapMoveLocationChanged:
      'A pasta ou cópia selecionada mudou. Sincronize a caixa de correio e abra novamente a pasta de origem.',
    imapMoveNotWritable:
      'A pasta selecionada não permite esta operação. Verifique as permissões da caixa de correio.',
    imapMoveSourceRequired:
      'Abra a pasta de origem antes de mover ou excluir esta mensagem.',
    imapMoveUnsupported:
      'Este servidor não pode mover mensagens com segurança. Use seu cliente de e-mail.',
    imapTrashNotFound:
      'Esta conta não tem uma pasta Lixeira. Use seu cliente de e-mail.',
    imapMoveOutcomeUnknown:
      'A movimentação está incompleta ou o resultado é desconhecido. Verifique a caixa de correio antes de tentar novamente.',
    invalidRecipient:
      'Corrija os endereços de e-mail e os nomes de exibição dos destinatários antes de enviar.',
    accessDenied: 'O acesso ao correio é necessário.',
    idempotencyConflict:
      'A chave de idempotência já está associada a outra solicitação.',
    invalidRequest: 'A solicitação de email é inválida.',
    accountCredentialsInvalid:
      'Falha na autenticação da caixa postal. Verifique seu nome de login e senha ou código de autorização e confirme se IMAP/SMTP está ativado. Gmail e outros serviços podem exigir uma senha de aplicativo.',
    requestFailed: 'A solicitação de correio não pôde ser concluída.',
    providerRateLimited:
      'O serviço de correio está recebendo muitas solicitações. Tente novamente mais tarde.',
    providerUnavailable:
      'Não foi possível contatar o serviço de correio. Tente novamente mais tarde.',
    reauthorizationRequired:
      'Esta conta de e-mail deve ser reconectada antes de poder ser usada.',
    syncRunNotFound:
      'A execução de sincronização de correio não foi encontrada.',
    forwardAttachmentUnavailable:
      'Não foi possível baixar um anexo. Verifique a mensagem original e tente novamente.',
    attachmentsTooLarge: 'O tamanho total dos anexos não pode exceder 25 MB.',
    messageNotFound: 'A mensagem de correio não foi encontrada.',
    authorizationStateRequired:
      'O estado de autorização de correio é necessário.',
    settingsChanged:
      'A configuração acabou de ser alterada por outra pessoa. Atualize e tente novamente.',
    settingsStoreDisabled:
      'Este aplicativo não tem armazenamento de configuração, portanto as configurações só podem ser alteradas em config.yml.',
    settingsSecretKeys:
      'Defina secrets.keys em config.yml antes de salvar um segredo aqui.',
    settingsRejected:
      'A configuração não aceitou estes valores. Verifique-os e tente novamente.',
    providerNameTaken: 'Este nome já está em uso.',
    providerInUse: 'Ainda há contas conectadas por este provedor.',
    providerNotDeletable:
      'Este provedor faz parte da implantação e só pode ser desativado.',
    providerNotFound: 'Este provedor não existe mais.',
  },
};

export default ptBR;
