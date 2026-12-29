import type { HrLocale } from './en-US.js';

const ptBR: HrLocale = {
  title: 'Sistema de RH',
  baseUrl: 'URL da API',
  baseUrlHint: 'O endereço completo, como https://hr.example.com/api.',
  apiKey: 'Chave de API',
  invalidUrl: 'Insira um endereço completo que comece com https:// ou http://.',
  unreachable:
    'Não foi possível acessar o sistema de RH. Verifique a URL da API.',
  denied: 'O sistema de RH recusou a chave de API.',
  failed: 'O sistema de RH retornou um erro.',
  invalidData: 'O sistema de RH retornou dados em um formato desconhecido.',
};

export default ptBR;
