---
pkg: "@nocobase/plugin-ai"
title: "Integración de AI Employee con MCP"
description: "Conecte servicios MCP a los AI Employees, pruebe la disponibilidad del servicio MCP y administre los permisos de invocación de herramientas MCP."
keywords: "habilidades de AI Employee,MCP,Model Context Protocol,tools"
---

# Integración con MCP

Los AI Employees pueden conectarse a servicios MCP que sigan el protocolo Model Context Protocol (MCP). Una vez integrado un servicio MCP, el AI Employee podrá utilizar las herramientas que dicho servicio proporcione para completar tareas.


## Configuración de MCP

Acceda al módulo de configuración de MCP. Desde aquí puede añadir nuevos servicios MCP y mantener los servicios MCP ya integrados.

![20260323095943](https://static-docs.nocobase.com/20260323095943.png)

## Añadir un servicio MCP remoto

En la configuración de MCP, haz clic en **Añadir** e indica un nombre único, un título visible y, si lo deseas, una descripción. Elige HTTP (Streamable) o SSE, introduce la URL del servicio y añade las cabeceras necesarias. La interfaz y la API solo admiten los valores literales `http` y `sse` para `transport`.

Solo la URL y los valores de las cabeceras admiten variables. Puedes usar variables de entorno y, si activas la opción de dependencia del usuario actual, también las del usuario actual y las de la solicitud de NocoBase. Los nombres de las cabeceras y el transporte deben ser fijos.

![20260323103906](https://static-docs.nocobase.com/20260323103906.png)

### Prueba de disponibilidad

Ejecuta la prueba de disponibilidad para comprobar la conexión. Si el servicio depende del usuario actual, la prueba utiliza tu cuenta y la solicitud actual.

![20260323105608](https://static-docs.nocobase.com/20260323105608.png)

## Desplegar y migrar servicios Stdio

:::warning
Tras la actualización, los servicios Stdio antiguos marcados con **Migration required** son de solo lectura. Hasta que los migres, no podrás probarlos ni activarlos y los empleados de IA no podrán usar sus herramientas.
:::

Pide al administrador del despliegue que revise el comando, los argumentos y las variables de entorno y añada el servicio a `storage/ai/mcp/servers.json`. Si se ha definido `STORAGE_PATH`, la ruta es `$STORAGE_PATH/ai/mcp/servers.json`. El archivo contiene un array JSON. Este ejemplo presupone que el servicio está instalado en `/opt/mcp/catalog` en el entorno de ejecución de NocoBase.

```json
[
  {
    "name": "catalog",
    "transport": "stdio",
    "command": "/opt/mcp/catalog"
  }
]
```

Asigna un `name` único a cada servicio. Al migrar, conserva el `name` original. El campo `command` es obligatorio y `args` y `env` son opcionales. NocoBase usa estos valores literalmente, sin interpretar plantillas. Omite `enabled` y `fromFile`.

Guarda el archivo y reinicia NocoBase. Actualizar la página o reconstruir las conexiones no vuelve a cargar el archivo. Comprueba que **Migration required** haya desaparecido de la configuración de MCP. Los servicios con el mismo nombre conservan su estado de activación y, si estaban activos, pueden iniciarse inmediatamente tras el reinicio.

Puedes probar, activar y desactivar estos servicios en la interfaz. Para cambiar la conexión, edita el archivo y reinicia NocoBase. Al eliminar una entrada del archivo se conserva el servicio guardado. Si quieres detenerlo, desactívalo primero en la interfaz.

## Consultar un servicio MCP

Haga clic en el botón `View` de la lista de servicios MCP para consultar la lista de herramientas que ofrece el servicio MCP.

En la lista de herramientas del servicio MCP también puede configurar los permisos con los que el AI Employee utilizará cada herramienta. Cuando el permiso de la herramienta está establecido en `Ask`, antes de invocarla se preguntará si se permite la llamada; cuando está establecido en `Allow`, la herramienta se invocará directamente cuando sea necesario.

![20260323111106](https://static-docs.nocobase.com/20260323111106.png)

## Uso del servicio MCP

Una vez habilitados los servicios MCP que desee utilizar en el módulo de configuración de MCP, durante la conversación con un AI Employee este utilizará automáticamente las herramientas proporcionadas por los servicios MCP para completar las tareas.

![20260323110535](https://static-docs.nocobase.com/20260323110535.png)
