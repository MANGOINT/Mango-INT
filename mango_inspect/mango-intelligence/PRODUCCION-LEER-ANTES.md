# Mango Intelligence – versión PWA para iPhone

## Qué es esta versión

Mango Intelligence está preparada como aplicación web progresiva (PWA). En iPhone se instala desde Safari con **Compartir → Agregar a pantalla de inicio**. No es una APK ni una app nativa distribuida por App Store; para publicar una app nativa se necesita macOS/Xcode y firma de Apple.

## Requisitos de publicación

En Vercel configurar estas variables de entorno para Production, Preview y Development:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
 
Para habilitar la opción de recibir por correo una copia de cada respuesta de cuestionario, configurar también en Vercel (Production, Preview y Development):
- `SUPABASE_SERVICE_ROLE_KEY` (o `SUPABASE_SECRET_KEY`): clave secreta de servidor, nunca exponerla al navegador.
- `RESEND_API_KEY`: clave API de Resend.
- `MANGO_MAIL_FROM`: remitente verificado en Resend, usando el nombre y la dirección aprobados para Mango.

No anteponer `NEXT_PUBLIC_` a ninguna de estas claves secretas. Sin estas tres variables, las respuestas se guardan en el Historial de formularios, pero no se envía el correo.


No incluir nunca una clave `service_role` o `sb_secret` en el frontend.

En Supabase → Authentication → URL Configuration:
- Site URL: `https://mango-intelligence.vercel.app`
- Agregar a Redirect URLs: `https://mango-intelligence.vercel.app/**`

En Supabase → Authentication → Sign In / Providers → Email, desactivar **Confirm email** si se quiere que el registro inicie sesión automáticamente sin confirmación por correo.

## Acceso y recuperación

- El registro crea la cuenta e intenta iniciar sesión automáticamente. Esto requiere que `Confirm email` esté desactivado.
- Si el correo ya existe, hay que iniciar sesión con la contraseña original.
- En el formulario de ingreso está el enlace **Olvidé mi contraseña**. Supabase envía un enlace único de recuperación; cada solicitud genera un token distinto y el enlace solo se puede utilizar una vez.
- El enlace vuelve siempre a `https://mango-intelligence.vercel.app/`. Al abrirlo, la aplicación detecta el evento `PASSWORD_RECOVERY` y permite establecer una contraseña definitiva.
- El cambio de contraseña desde Mi cuenta sigue disponible cuando el usuario ya inició sesión.
- El envío de un código numérico para escribir en la app requiere cambiar la plantilla de correo de Supabase para que incluya `{{ .Token }}`. Este proyecto está en el plan Free creado el 30/12/2026; Supabase restringe la edición de plantillas en proyectos Free creados desde el 03/06/2026 mientras usen el servicio de correo integrado. Para habilitar códigos numéricos hay que configurar SMTP propio o cambiar de plan. Mientras tanto, se usa el enlace único seguro, sin exponer contraseñas por email.

La recuperación necesita que el dominio de producción esté autorizado en Supabase Redirect URLs. Si no está autorizado, Supabase puede rechazar o redirigir incorrectamente el enlace.

## Instalar en iPhone

1. Publicar esta versión en el dominio HTTPS de producción.
2. Abrir `https://mango-intelligence.vercel.app` en Safari del iPhone.
3. Tocar **Compartir**.
4. Elegir **Agregar a pantalla de inicio**.
5. Confirmar **Agregar**. El icono naranja con la G blanca aparecerá en la pantalla de inicio.

## Compilación y verificación

Ejecutar `npm install` y `npm run build` desde la raíz del proyecto. Probar login, registro, recuperación por correo, cambio de contraseña, permisos GM, lectura/escritura de negocios y archivos privados antes de considerar el despliegue listo.
