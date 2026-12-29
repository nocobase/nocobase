import type { HrLocale } from './en-US.js';

const deDE: HrLocale = {
  title: 'HR-System',
  baseUrl: 'API-URL',
  baseUrlHint: 'Die vollständige Adresse, z. B. https://hr.example.com/api.',
  apiKey: 'API-Schlüssel',
  invalidUrl:
    'Geben Sie eine vollständige Adresse ein, die mit https:// oder http:// beginnt.',
  unreachable: 'Das HR-System ist nicht erreichbar. Prüfen Sie die API-URL.',
  denied: 'Das HR-System hat den API-Schlüssel abgelehnt.',
  failed: 'Das HR-System hat einen Fehler zurückgegeben.',
  invalidData:
    'Das HR-System hat Daten in einem unbekannten Format zurückgegeben.',
};

export default deDE;
