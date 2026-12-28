import type { PasskeyServerLocaleResource } from './en-US.js';

const frFR: PasskeyServerLocaleResource = {
  type: "Clé d'accès",
  signIn: "Se connecter avec une clé d'accès",
  fields: {
    rpName: 'Nom affiché par le navigateur',
    rpNameHint:
      "Ce que l'on voit en ajoutant ou en utilisant une clé d'accès. Si ce champ est vide, le nom de l'application.",
    rpID: 'Domaine',
    rpIDHint:
      "Le domaine auquel appartiennent les clés d'accès, par exemple example.com. Si ce champ est vide, celui de l'adresse publique. Le modifier rend inutilisables toutes les clés d'accès déjà ajoutées.",
    origin: 'Adresse de connexion',
    originHint:
      "L'adresse à laquelle on ouvre l'application, par exemple https://app.example.com. Si ce champ est vide, l'adresse publique. Les clés d'accès exigent HTTPS, sauf sur localhost.",
  },
  problems: {
    rpID: '{{label}} : saisissez un domaine comme example.com, sans https:// ni port.',
    origin:
      '{{label}} : saisissez une adresse https sans chemin, par exemple https://app.example.com. http ne fonctionne que sur localhost.',
  },
};

export default frFR;
