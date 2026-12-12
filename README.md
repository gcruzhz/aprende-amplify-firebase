# Aprende Amplify y Firebase

Aplicación web para aprender **AWS Amplify** y **Firebase** desde cero, con
ejemplos y ejercicios. La propia app es el ejemplo completo: está publicada
en Amplify Gen 3 y usa su backend (inicio de sesión con correo y contraseña
+ base de datos PostgreSQL) para guardar el avance de cada usuario.

- **Producción:** https://aprende-amplify-firebase.amplify.app
- **Ambiente de prueba:** https://preview-273f--aprende-amplify-firebase.amplify.app

## Qué trae

- Portada pública con registro e inicio de sesión (Amplify Auth).
- El contenido solo se muestra con sesión iniciada.
- 3 rutas de aprendizaje, 20 lecciones en total:
  - **Amplify desde cero** (8 lecciones)
  - **Firebase desde cero** (8 lecciones)
  - **Amplify + Firebase juntos** (4 lecciones)
- Cada lección: explicación paso a paso, ejemplo de código o comandos con
  botón para copiar y 1 pregunta de ejercicio con retroalimentación inmediata.
- Al acertar ganas **+10 XP**; el avance se guarda en la nube, ligado a tu
  cuenta, con barras de progreso por ruta y total.

## Cómo está hecha

| Pieza | Tecnología |
| --- | --- |
| Frontend | Vite + JavaScript sin framework, CSS propio |
| Hosting | AWS Amplify Gen 3 (`aws amplifygen3`) |
| Login | Amplify Auth (correo y contraseña) |
| Base de datos | PostgreSQL administrado de Amplify, tabla `progreso` |
| Seguridad de datos | Row Level Security: cada usuario solo ve su avance |

La tabla `progreso` guarda una fila por usuario y lección
(`owner_id`, `leccion_id`, `xp`, `completada`, `updated_at`), con políticas
de dueño para leer, insertar, actualizar y borrar. Ver
`migrations/20261212155626_crear_tabla_progreso.sql`.

> Nota honesta: el texto de las lecciones viaja dentro del JavaScript de la
> página. El login protege la interfaz y, con RLS, el avance de cada
> usuario; no es una bóveda contra alguien técnico que inspeccione el
> paquete. Para una app de aprendizaje es suficiente.

## Documentación

- [Guía completa](docs/GUIA.md): cómo se instaló el kit de herramientas de
  agentes para AWS, cómo se creó y publicó la app, cómo actualizarla y cómo
  pasarla a producción.

## Autor

Gerardo Cruz Hernandez — https://github.com/gcruzhz
