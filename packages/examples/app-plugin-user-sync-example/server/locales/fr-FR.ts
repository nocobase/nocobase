import type { HrLocale } from './en-US.js';

const frFR: HrLocale = {
  title: 'Système RH',
  baseUrl: 'URL de l’API',
  baseUrlHint: 'L’adresse complète, par exemple https://hr.example.com/api.',
  apiKey: 'Clé d’API',
  invalidUrl:
    'Saisissez une adresse complète commençant par https:// ou http://.',
  unreachable: 'Impossible de joindre le système RH. Vérifiez l’URL de l’API.',
  denied: 'Le système RH a refusé la clé d’API.',
  failed: 'Le système RH a renvoyé une erreur.',
  invalidData: 'Le système RH a renvoyé des données dans un format inconnu.',
};

export default frFR;
