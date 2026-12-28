import type { PasskeyServerLocaleResource } from './en-US.js';

const ptBR: PasskeyServerLocaleResource = {
  type: 'Passkey',
  signIn: 'Entrar com uma passkey',
  fields: {
    rpName: 'Nome exibido pelo navegador',
    rpNameHint:
      'O que as pessoas veem ao adicionar ou usar uma passkey. Se vazio, o nome do aplicativo.',
    rpID: 'Domínio',
    rpIDHint:
      'O domínio ao qual as passkeys pertencem, como example.com. Se vazio, o do endereço público. Alterá-lo inutiliza todas as passkeys já adicionadas.',
    origin: 'Endereço de login',
    originHint:
      'O endereço em que o aplicativo é aberto, como https://app.example.com. Se vazio, o endereço público. As passkeys exigem HTTPS, exceto em localhost.',
  },
  problems: {
    rpID: '{{label}}: informe um domínio como example.com, sem https:// nem porta.',
    origin:
      '{{label}}: informe um endereço https sem caminho, como https://app.example.com. http só funciona em localhost.',
  },
};

export default ptBR;
