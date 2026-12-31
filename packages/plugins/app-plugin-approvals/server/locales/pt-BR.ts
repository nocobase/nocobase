import accessPtBR from '../../shared/locales/access.pt-BR.js';
import notificationsPtBR from '../../shared/locales/notifications.pt-BR.js';
import type { ApprovalFlowsResource } from './en-US.js';

const ptBR: ApprovalFlowsResource = {
  ...accessPtBR,
  ...notificationsPtBR,
  validation: {
    MAX_LENGTH: 'Digite no máximo {{limit}} caracteres.',
    MIN_LENGTH: 'Digite pelo menos {{limit}} caracteres.',
    MAXIMUM: 'Digite um valor de no máximo {{limit}}.',
    MINIMUM: 'Digite um valor de no mínimo {{limit}}.',
    EXCLUSIVE_MAXIMUM: 'Digite um valor menor que {{limit}}.',
    EXCLUSIVE_MINIMUM: 'Digite um valor maior que {{limit}}.',
    MAX_ITEMS: 'Escolha no máximo {{limit}} itens.',
    MIN_ITEMS: 'Escolha pelo menos {{limit}} itens.',
    PATTERN: 'O valor não está no formato esperado.',
    ENUM: 'Escolha uma das opções disponíveis.',
    TYPE: 'O valor não é do tipo esperado.',
    REQUIRED: 'Este campo é obrigatório.',
    INVALID: 'Digite um valor válido.',
    FIELD_OUT_OF_SCOPE: 'Selecione uma pessoa ativa no escopo permitido.',
    UNAVAILABLE:
      'O registro relacionado não está disponível ou você não tem permissão para vê-lo.',
    NOT_WRITABLE: 'Este campo não pode ser alterado aqui.',
    COLUMNS_UNREADABLE:
      'Você não tem permissão para ler todas as colunas de que este campo precisa.',
  },
};

export default ptBR;
