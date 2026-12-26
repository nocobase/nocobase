import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const frFR: LocaleResource<typeof enUS> = {
  providers: {
    email: 'E-mail',
    smtp: 'SMTP',
    resend: 'Resend',
    feishuWebhook: 'Bot de groupe Feishu',
    dingtalkWebhook: 'Bot de groupe DingTalk',
    wecomWebhook: 'Bot de groupe WeCom',
    sms: 'SMS',
  },
  summary: {
    mailer: 'Service d’envoi',
    server: 'Serveur',
    encryption: 'Chiffrement',
    username: 'Nom d’utilisateur',
    password: 'Mot de passe',
    sender: 'Expéditeur',
    apiKey: 'Clé API',
    webhook: 'Webhook',
    signingSecret: 'Secret de signature',
    signatureVerificationSecret: 'Secret de signature',
    service: 'Service',
    signName: 'Signature',
    templates: 'Modèles',
    accessKeyId: 'AccessKey ID',
    accessKeySecret: 'AccessKey Secret',
    endpoint: 'Point de terminaison',
    secretId: 'SecretId',
    secretKey: 'SecretKey',
    sdkAppId: 'SDK AppID',
    region: 'Région',
  },
  fields: {
    provider: 'Service d’envoi',
    defaultMailer: 'Utiliser comme service d’envoi par défaut',
    replyTo: 'Adresse de réponse',
    host: 'Hôte SMTP',
    port: 'Port',
    secure: 'Utiliser TLS',
    aliyun: 'Alibaba Cloud SMS',
    tencent: 'Tencent Cloud SMS',
    notificationTemplate: 'ID du modèle de notification',
  },
  usedBy: {
    passwordReset: 'Réinitialisation du mot de passe',
    emailVerification: 'Vérification de l’adresse e-mail',
    invitations: 'Invitations d’utilisateurs',
  },
  issues: {
    emailOrigin:
      'Définissez app.publicOrigin ou APP_PUBLIC_ORIGIN pour inclure des liens vers cette application dans les e-mails.',
    dingtalkSecret:
      'Aucun secret de signature n’est défini. Un bot DingTalk dont la signature est activée rejette toute requête sans signature valide : définissez secret avec le secret de signature du bot, ou protégez-le par mots-clés ou liste d’IP autorisées.',
    smsNoPhoneDirectory:
      'Aucune source de numéros d’utilisateurs : activez le plugin de vérification, qui conserve les numéros vérifiés. D’ici là, le canal n’envoie qu’aux numéros indiqués dans un message et ne peut pas être testé.',
    smsNoNotificationTemplate:
      'Aucun modèle ne s’appelle notification. Ajoutez-en un avec les variables title et body sous templates pour notifier les utilisateurs et tester ce canal.',
  },
  errors: {
    channelsLink: 'Canaux de notification',
    sms: {
      signatureInvalid: {
        summary: 'La signature SMS n’existe pas ou n’est pas approuvée',
        action:
          'Vérifiez dans la console du fournisseur SMS que la signature est approuvée, puis saisissez-la à l’identique dans le canal.',
      },
      templateInvalid: {
        summary: 'Le modèle SMS n’existe pas ou n’est pas approuvé',
        action:
          'Vérifiez dans la console du fournisseur SMS que le modèle est approuvé et appartient à ce compte, puis corrigez l’ID du modèle dans le canal.',
      },
      paramsInvalid: {
        summary:
          'Des variables du modèle SMS manquent ou ne sont pas acceptées',
        action:
          'Comparez les variables du modèle dans la console du fournisseur SMS avec les paramètres de modèle du canal, et vérifiez la longueur et le contenu autorisés pour chacune.',
      },
      invalidPhone: {
        summary: 'Le fournisseur SMS n’accepte pas ce numéro de téléphone',
        action:
          'Vérifiez le numéro et l’indicatif du pays. S’ils sont corrects, demandez au fournisseur SMS si le numéro est bloqué.',
      },
      authFailed: {
        summary: 'Le fournisseur SMS a refusé la clé d’accès',
        action:
          'Vérifiez la clé d’accès et son secret dans le canal, et que la clé est active et autorisée à envoyer des SMS.',
      },
      regionNotAllowed: {
        summary:
          'L’envoi de SMS vers ce pays ou cette région n’est pas autorisé',
        action:
          'Autorisez le pays ou la région dans la console du fournisseur SMS, et utilisez une signature et un modèle approuvés pour cette destination.',
      },
      endpointInvalid: {
        summary: 'L’adresse du point d’accès SMS est incorrecte',
        action:
          'Corrigez le point d’accès du canal, ou supprimez-le pour utiliser l’adresse par défaut du fournisseur.',
      },
      insufficientBalance: {
        summary: 'Le compte SMS n’a plus de crédit ni de forfait SMS',
        action:
          'Rechargez le compte ou achetez un forfait SMS dans la console du fournisseur, puis relancez l’envoi.',
      },
      rateLimited: {
        summary: 'Le fournisseur SMS a limité la fréquence d’envoi',
        action:
          'Patientez avant de réessayer. Si cela se produit souvent, augmentez la limite de fréquence dans la console du fournisseur SMS.',
      },
      providerUnavailable: {
        summary: 'Le fournisseur SMS est injoignable ou n’a pas répondu',
        action:
          'Vérifiez que le serveur peut joindre l’API du fournisseur SMS. Consultez son historique d’envoi avant de renvoyer le message, car il a pu être envoyé.',
      },
      aborted: {
        summary:
          'La requête SMS s’est terminée avant la réponse du fournisseur',
        action:
          'Consultez l’historique d’envoi du fournisseur SMS avant de renvoyer le message, car il a pu être envoyé.',
      },
      rejected: {
        summary: 'Le fournisseur SMS a rejeté le message',
        action:
          'Recherchez ce numéro dans l’historique d’envoi du fournisseur SMS pour en connaître la raison.',
      },
    },
    webhook: {
      signatureInvalid: {
        summary: 'La vérification de la signature du robot de groupe a échoué',
        action:
          'Copiez de nouveau le secret de signature du robot dans le canal, et vérifiez que l’horloge du serveur est à l’heure.',
      },
      keywordMissing: {
        summary: 'Le message ne contient aucun mot-clé du robot de groupe',
        action:
          'Dans les paramètres de sécurité du robot, ajoutez un mot-clé présent dans chaque message, ou utilisez un autre réglage que les mots-clés.',
      },
      ipNotAllowed: {
        summary:
          'L’adresse IP du serveur ne figure pas dans la liste autorisée du robot de groupe',
        action:
          'Ajoutez l’adresse IP sortante du serveur à la liste autorisée dans les paramètres de sécurité du robot.',
      },
      securityCheck: {
        summary:
          'Le message n’a pas satisfait aux paramètres de sécurité du robot de groupe',
        action:
          'Vérifiez le secret de signature, les mots-clés et la liste d’IP autorisées dans les paramètres de sécurité du robot.',
      },
      webhookInvalid: {
        summary:
          'L’adresse du webhook n’est pas valide ou le robot de groupe n’est plus disponible',
        action:
          'Vérifiez que le robot est toujours dans le groupe et activé, puis copiez de nouveau l’adresse de son webhook dans le canal.',
      },
      refused: {
        summary: 'Le robot de groupe a refusé la requête',
        action:
          'Vérifiez l’adresse du webhook et le secret de signature dans le canal.',
      },
      messageInvalid: {
        summary:
          'Le robot de groupe n’a pas accepté le format ou le contenu du message',
        action:
          'Raccourcissez le message, vérifiez son format, puis renvoyez-le.',
      },
      rateLimited: {
        summary: 'Les messages sont envoyés trop souvent au robot de groupe',
        action:
          'Attendez une minute avant de réessayer, et envoyez moins de messages à ce groupe.',
      },
      rejected: {
        summary: 'Le service du robot de groupe n’a pas accepté le message',
        action:
          'Recherchez le code d’erreur dans la documentation de la plateforme et vérifiez les paramètres du robot. Si le service est en panne, réessayez plus tard.',
      },
      unreachable: {
        summary:
          'Le service du robot de groupe est injoignable ou n’a pas répondu à temps',
        action:
          'Vérifiez le réseau, le DNS, le proxy et le pare-feu du serveur, et qu’il peut ouvrir l’adresse du webhook en HTTPS.',
      },
    },
    email: {
      authFailed: {
        summary:
          'Le serveur de messagerie a refusé le nom d’utilisateur ou le mot de passe',
        action:
          'Vérifiez le nom d’utilisateur et le mot de passe de l’expéditeur. Certains services exigent un mot de passe d’application ou l’activation de SMTP dans les paramètres de la boîte.',
      },
      connectionFailed: {
        summary: 'Connexion au serveur de messagerie impossible',
        action:
          'Vérifiez l’hôte SMTP, le port et le réglage TLS (le port 465 utilise TLS, le port 587 généralement non), et que le pare-feu autorise la connexion.',
      },
      timeout: {
        summary: 'Le serveur de messagerie n’a pas répondu à temps',
        action:
          'Vérifiez l’hôte SMTP, le port et le réglage TLS. La cause est souvent un port bloqué ou un mauvais réglage TLS.',
      },
      tlsFailed: {
        summary: 'La connexion sécurisée au serveur de messagerie a échoué',
        action:
          'Vérifiez que le réglage TLS correspond au port, et que le certificat du serveur de messagerie est valide pour l’hôte SMTP.',
      },
      hostNotFound: {
        summary: 'Le nom d’hôte du serveur de messagerie est introuvable',
        action:
          'Vérifiez l’orthographe de l’hôte SMTP et la configuration DNS du serveur.',
      },
      addressRefused: {
        summary:
          'Le serveur de messagerie a refusé l’adresse de l’expéditeur ou du destinataire',
        action:
          'Vérifiez que le destinataire existe, et que l’adresse de l’expéditeur appartient au compte de connexion ou à un domaine vérifié.',
      },
      contentRefused: {
        summary: 'Le service de messagerie a refusé le contenu de l’e-mail',
        action:
          'Vérifiez la taille, les liens et les pièces jointes de l’e-mail, et si le service l’a classé comme indésirable.',
      },
      resendKeyInvalid: {
        summary: 'Resend a refusé la clé API',
        action:
          'Créez dans Resend une clé API autorisée à envoyer, puis saisissez-la dans les paramètres de l’expéditeur.',
      },
      resendDomain: {
        summary: 'Resend a refusé l’adresse de l’expéditeur ou l’e-mail',
        action:
          'Vérifiez le domaine de l’expéditeur dans Resend et utilisez une adresse de ce domaine. D’ici là, Resend n’envoie qu’à votre propre adresse.',
      },
      quotaExceeded: {
        summary: 'Le quota d’envoi de Resend est épuisé',
        action:
          'Attendez la réinitialisation du quota, ou passez à une offre supérieure dans Resend.',
      },
      rateLimited: {
        summary: 'Trop d’e-mails sont envoyés en même temps',
        action:
          'Patientez avant de réessayer. Si cela se produit souvent, augmentez la limite du service de messagerie ou étalez les envois importants.',
      },
      resendUnreachable: {
        summary: 'Resend est injoignable',
        action:
          'Vérifiez que le serveur peut ouvrir https://api.resend.com à travers son réseau, son proxy et son pare-feu.',
      },
      unavailable: {
        summary:
          'Le service de messagerie est indisponible ou a refusé l’e-mail',
        action:
          'Vérifiez l’état du service de messagerie et réessayez plus tard.',
      },
    },
  },
};

export default frFR;
