---
pkg: "@nocobase/plugin-ai"
title: "Intégration MCP pour les AI Employees"
description: "Intégrez des services MCP aux AI Employees, testez la disponibilité des services MCP et gérez les autorisations d'appel des outils MCP."
keywords: "compétences AI Employees,MCP,Model Context Protocol,tools"
---

# Intégration MCP

Les AI Employees peuvent se connecter à des services MCP qui suivent le protocole Model Context Protocol (MCP). Une fois connecté à un service MCP, l'AI Employee peut utiliser les outils fournis par ce service pour accomplir des tâches.


## Configuration MCP

Accédez au module de configuration MCP : vous pouvez y ajouter de nouveaux services MCP et gérer ceux qui sont déjà intégrés.

![20260323095943](https://static-docs.nocobase.com/20260323095943.png)

## Ajouter un service MCP distant

Dans la configuration MCP, cliquez sur **Ajouter**. Saisissez un nom unique, un titre à afficher et, si vous le souhaitez, une description. Choisissez HTTP (Streamable) ou SSE, indiquez l’URL du service et ajoutez les en-têtes nécessaires. L’interface et l’API acceptent uniquement les valeurs littérales `http` et `sse` pour `transport`.

Seuls l’URL et les valeurs des en-têtes acceptent des variables. Vous pouvez utiliser des variables d’environnement. Si vous activez la dépendance à l’utilisateur actuel, vous pouvez aussi utiliser les variables de cet utilisateur et de la requête NocoBase. Les noms des en-têtes et le transport restent fixes.

![20260323103906](https://static-docs.nocobase.com/20260323103906.png)

### Test de disponibilité

Lancez le test de disponibilité pour vérifier la connexion. Si le service dépend de l’utilisateur actuel, le test utilise votre compte et la requête en cours.

![20260323105608](https://static-docs.nocobase.com/20260323105608.png)

## Déployer et migrer des services Stdio

:::warning
Après la mise à niveau, les anciens services Stdio portant la mention **Migration required** sont en lecture seule. Tant que la migration reste à faire, vous ne pouvez ni les tester ni les activer et les employés IA ne peuvent pas appeler leurs outils.
:::

Demandez à l’administrateur du déploiement de vérifier la commande, les arguments et les variables d’environnement, puis d’ajouter le service à `storage/ai/mcp/servers.json`. Si `STORAGE_PATH` est défini, utilisez `$STORAGE_PATH/ai/mcp/servers.json`. Le fichier contient un tableau JSON. Dans cet exemple, le service est installé dans `/opt/mcp/catalog` dans l’environnement d’exécution de NocoBase.

```json
[
  {
    "name": "catalog",
    "transport": "stdio",
    "command": "/opt/mcp/catalog"
  }
]
```

Attribuez un `name` unique à chaque service. Pour une migration, conservez le `name` d’origine. Le champ `command` est obligatoire, `args` et `env` sont facultatifs. NocoBase utilise ces valeurs telles quelles, sans interpréter les modèles. Omettez `enabled` et `fromFile`.

Enregistrez le fichier et redémarrez NocoBase. Actualiser la page ou recréer les connexions ne recharge pas le fichier. Vérifiez que la mention **Migration required** a disparu de la configuration MCP. Un service portant le même nom conserve son état d’activation et peut donc démarrer dès le redémarrage s’il était activé.

Vous pouvez tester, activer et désactiver ces services dans l’interface. Pour modifier la connexion, adaptez le fichier et redémarrez NocoBase. Supprimer une entrée du fichier laisse le service enregistré. Pour l’arrêter, désactivez-le d’abord dans l’interface.

## Consulter un service MCP

Cliquez sur le bouton «Voir» dans la liste des services MCP pour consulter la liste des outils fournis par ce service MCP.

Dans la liste des outils du service MCP, vous pouvez également configurer les autorisations d'utilisation de l'outil par l'AI Employee. Lorsque l'autorisation de l'outil est définie sur `Ask`, l'utilisateur sera consulté avant l'appel de l'outil ; lorsqu'elle est définie sur `Allow`, l'outil sera appelé directement en cas de besoin.

![20260323111106](https://static-docs.nocobase.com/20260323111106.png)

## Utiliser un service MCP

Une fois le service MCP activé dans le module de configuration MCP, lors d'une conversation avec un AI Employee, ce dernier utilisera automatiquement les outils fournis par le service MCP pour accomplir ses tâches.

![20260323110535](https://static-docs.nocobase.com/20260323110535.png)
