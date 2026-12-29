import type { PasskeyLocaleResource } from './en-US.js';

const ptBR: PasskeyLocaleResource = {
  title: 'Passkey',
  signIn: 'Entrar com uma passkey',
  description:
    'Login com impressão digital, rosto ou chave de segurança. Cada pessoa adiciona suas passkeys em {{link}}.',
  errors: {
    cancelled:
      'A solicitação da passkey foi cancelada ou expirou. Tente novamente.',
    notSupported:
      'Este navegador não pode usar passkeys aqui. Abra o aplicativo por HTTPS em um navegador atualizado.',
    address:
      'As passkeys não funcionam neste endereço. Peça a um administrador que verifique o domínio delas e o endereço público do aplicativo.',
    alreadyAdded: 'Este dispositivo já tem uma passkey para sua conta.',
    notFound:
      'Esta passkey não está registrada aqui. Entre de outra forma e adicione-a novamente.',
    verification: 'Não foi possível verificar a passkey. Tente novamente.',
  },
  panel: {
    title: 'Passkeys',
    intro:
      'Entre com sua impressão digital, seu rosto ou uma chave de segurança em vez de uma senha.',
    empty: 'Você ainda não tem passkeys.',
    add: 'Adicionar passkey',
    addTitle: 'Adicionar uma passkey',
    addDescription:
      'Informe um nome que ajude você a reconhecê-la e siga as instruções do navegador.',
    name: 'Nome',
    placeholder: 'Notebook do trabalho',
    added: 'Passkey adicionada',
    rename: 'Renomear',
    renameTitle: 'Renomear passkey',
    save: 'Salvar',
    renamed: 'Passkey renomeada',
    delete: 'Excluir',
    deleteTitle: 'Excluir {{name}}?',
    deleteDescription:
      'Você não poderá mais entrar com esta passkey. Se ela ainda estiver no seu dispositivo ou gerenciador de senhas, remova-a de lá também.',
    deleted: 'Passkey excluída',
    unnamed: 'Passkey sem nome',
    actions: 'Ações para {{name}}',
    single: 'Somente este dispositivo',
    multi: 'Sincronizável entre dispositivos',
    backedUp: 'Com backup',
    notBackedUp: 'Sem backup',
    addedAt: 'Adicionada em {{date}}',
    cancel: 'Cancelar',
    loadFailed: 'Não foi possível carregar suas passkeys.',
    retry: 'Tentar novamente',
  },
};

export default ptBR;
