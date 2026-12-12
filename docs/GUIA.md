# Guía: kit de agentes de AWS + app en Amplify con login

Esta guía documenta, paso a paso, cómo se configuró el entorno y cómo se
creó y publicó esta app. Sirve para repetir el proceso o actualizarla.

## 1. Kit de herramientas de agentes para AWS

Se siguió el setup oficial de
[aws/agent-toolkit-for-aws](https://github.com/aws/agent-toolkit-for-aws/blob/main/setup-instructions/setup.md),
con región **us-east-2** y la **nueva experiencia de AWS** (proyecto).

1. Instalar `uv` y el AWS CLI v2 (instaladores oficiales; el del CLI verifica
   la firma GPG del paquete).
2. Crear el perfil y la región:

   ```bash
   aws configure set region us-east-2 --profile gerardo
   ```

3. Iniciar sesión sin pegar llaves secretas. En una máquina sin pantalla se
   usa el flujo remoto: imprime una liga, inicias sesión en el navegador y
   pegas el código de autorización de un solo uso:

   ```bash
   aws login --region us-east-2 --profile gerardo --remote
   ```

   Las credenciales duran 12 horas y se renuevan por 90 días sin volver a
   iniciar sesión en el navegador.
4. Verificar el acceso:

   ```bash
   aws sts get-caller-identity --profile gerardo
   ```

5. Instalar las skills y el servidor MCP de AWS (el servicio del kit vive
   en us-east-1 aunque tu proyecto esté en otra región):

   ```bash
   aws configure agent-toolkit --yes --region us-east-1 --profile gerardo
   ```

   Esto instala las skills por defecto (incluida `aws-amplify`) y configura
   el servidor `aws-mcp`. En la configuración del MCP hay que indicar el
   perfil con la variable `AWS_MCP_PROXY_PROFILES=gerardo`, o el servidor
   buscará credenciales en el perfil `default` y fallará al arrancar.
6. Verificar el catálogo:

   ```bash
   aws agent-toolkit list-available-skills --region us-east-1 --profile gerardo
   ```

En la nueva experiencia de AWS se dice **proyecto** (no cuenta), los
recursos se crean en la región del proyecto y la facturación/límites se
gestionan en AWS Settings.

## 2. Crear la app con backend (login + base de datos)

La app es Vite + JavaScript sin framework. El backend de Amplify Gen 3 da
PostgreSQL administrado, inicio de sesión y una API de datos, todo detrás
de un solo endpoint.

1. Scaffold del backend en el directorio de la app:

   ```bash
   aws amplifygen3 local init --type fullstack --app aprende-amplify-firebase
   ```

   Esto escribe `amplify.jsonc` (con bloques `deploy` y `backend`),
   `migrations/` y `.secrets/` (nunca se sube a Git), e instala el SDK
   cliente `@aws-amplifygen3/backend-client-js`.
2. En `amplify.jsonc` el login queda así:

   ```jsonc
   "backend": {
     "auth": {
       "appName": "Aprende Amplify y Firebase",
       "emailAndPassword": { "enabled": true }
     }
   }
   ```

3. La tabla del avance se crea con una migración SQL
   (`migrations/20261212155626_crear_tabla_progreso.sql`): tabla
   `public.progreso` con `owner_id` por defecto `auth.uid()`, Row Level
   Security activado, 4 políticas de dueño (select/insert/update/delete) y
   `grant` solo al rol `authenticated`. Sin sesión no se ve ninguna fila;
   con sesión, cada quien solo ve las suyas.
4. El frontend crea un solo cliente y lo usa para login y datos:

   ```js
   import { createClient } from '@aws-amplifygen3/backend-client-js'
   const backend = createClient(url, publishableKey)
   await backend.auth.signUp.email({ email, password, name })
   await backend.auth.signIn.email({ email, password })
   await backend.from('progreso').upsert({ leccion_id, xp, completada })
   ```

   La URL del backend y la llave publicable llegan al build como
   `AMPLIFY_BACKEND_URL` y `AMPLIFY_BACKEND_PUBLISHABLE_KEY`; en Vite se
   inyectan con `define` en `vite.config.js`. La llave publicable es segura
   en el navegador: solo da acceso de visitante y RLS protege los datos.
   Nunca pongas llaves privadas en el frontend.

## 3. Publicar en ambiente de prueba (preview)

```bash
aws amplifygen3 deploy --profile gerardo --region us-east-2
```

Sin `-e`, despliega a **preview**. La primera vez crea el backend, aplica
las migraciones, compila el sitio y al final imprime la liga `Visit:` y
comprueba que responde. Cada ambiente (preview/production) tiene sus
propios usuarios y datos: nada se copia entre ambientes.

## 4. Verificar el login y la seguridad

`scripts/check-login.mjs` crea 2 usuarios de prueba contra preview, guarda
avance con uno y comprueba que el otro (y un visitante sin sesión) no ven
nada. Resultado esperado: `{ own: 1, other: 0, anon: 0 } OK`. Al terminar
se borran la fila y ambos usuarios de prueba
(`scripts/delete-test-users.mjs`). Nunca corras esta prueba contra
producción.

## 5. Actualizar la app

1. Edita el contenido en `src/content.js` o el código en `src/main.js`.
2. Si cambia la base de datos, crea una migración nueva (nunca edites una
   ya aplicada).
3. Vuelve a desplegar a preview, revisa la liga y, con visto bueno, a
   producción:

   ```bash
   aws amplifygen3 deploy --profile gerardo --region us-east-2
   aws amplifygen3 deploy -e production --profile gerardo --region us-east-2
   ```

## 6. Costos

El proyecto está en plan gratuito con crédito. Amplify Gen 3 en su plan
básico cubre esta app; aun así, revisa el gasto y el límite en
AWS Settings > Billing, y limpia los recursos que ya no uses.

## Estructura del repositorio

```text
index.html              Página principal
src/main.js             Interfaz, login y lógica de avance
src/content.js          Las 3 rutas y 20 lecciones
src/style.css           Estilos
amplify.jsonc           Configuración de Amplify (deploy + backend)
migrations/             SQL que crea la tabla progreso con RLS
scripts/                Prueba de login y borrado de usuarios de prueba
docs/GUIA.md            Esta guía
```

No se suben a Git: `.secrets/`, `amplify.local.json`, `node_modules/` ni
`dist/` (ver `.gitignore`).
