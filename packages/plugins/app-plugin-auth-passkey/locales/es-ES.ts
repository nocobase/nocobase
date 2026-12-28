import type { PasskeyServerLocaleResource } from './en-US.js';

const esES: PasskeyServerLocaleResource = {
  type: 'Clave de acceso',
  signIn: 'Iniciar sesión con una clave de acceso',
  fields: {
    rpName: 'Nombre que muestra el navegador',
    rpNameHint:
      'Lo que se ve al añadir o usar una clave de acceso. Si está vacío, el nombre de la aplicación.',
    rpID: 'Dominio',
    rpIDHint:
      'El dominio al que pertenecen las claves de acceso, como example.com. Si está vacío, el de la dirección pública. Si lo cambias, las claves de acceso ya añadidas dejan de funcionar.',
    origin: 'Dirección de inicio de sesión',
    originHint:
      'La dirección con la que se abre la aplicación, como https://app.example.com. Si está vacía, la dirección pública. Las claves de acceso necesitan HTTPS, salvo en localhost.',
  },
  problems: {
    rpID: '{{label}}: introduce un dominio como example.com, sin https:// ni puerto.',
    origin:
      '{{label}}: introduce una dirección https sin ruta, como https://app.example.com. http solo funciona en localhost.',
  },
};

export default esES;
