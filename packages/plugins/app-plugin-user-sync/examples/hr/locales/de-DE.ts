import type { HrLocale } from './en-US.js';

const deDE: HrLocale = {
  title: 'Personalsystem',
  baseUrl: 'API-Adresse',
  baseUrlHint: 'Die vollständige Adresse, z. B. https://hr.example.com/api.',
  apiKey: 'API-Schlüssel',
  invalidUrl:
    'Geben Sie eine vollständige Adresse ein, die mit https:// oder http:// beginnt.',
  unreachable:
    'Das Personalsystem ist nicht erreichbar. Prüfen Sie die API-Adresse.',
  denied: 'Das Personalsystem hat den API-Schlüssel abgelehnt.',
  failed: 'Das Personalsystem hat einen Fehler zurückgegeben.',
  invalidData:
    'Das Personalsystem hat Daten in einem unbekannten Format zurückgegeben.',
};

export default deDE;
