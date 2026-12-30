import type { HrLocale } from './en-US.js';

const esES: HrLocale = {
  title: 'Sistema de RR. HH.',
  baseUrl: 'URL de la API',
  baseUrlHint: 'La dirección completa, como https://hr.example.com/api.',
  apiKey: 'Clave de API',
  invalidUrl:
    'Introduce una dirección completa que empiece por https:// o http://.',
  unreachable:
    'No se puede conectar con el sistema de RR. HH. Comprueba la URL de la API.',
  denied: 'El sistema de RR. HH. rechazó la clave de API.',
  failed: 'El sistema de RR. HH. devolvió un error.',
  invalidData:
    'El sistema de RR. HH. devolvió datos en un formato desconocido.',
};

export default esES;
