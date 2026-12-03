# Reconectar Social OS a un proyecto nuevo de Supabase

Proyecto nuevo: `ficuzbnlhyceatnjrnaj` (la web ya apunta a él en esta rama).

## Paso 1 · Crear toda la base de datos (una sola vez)
1. Supabase → tu proyecto → **SQL Editor** → **New query**.
2. Abre `sql/99-todo-en-uno.sql`, copia **todo** y pégalo → **Run**.
   - Crea tablas, permisos, funciones, avisos por email, enlaces de aprobación y el bucket de imágenes `brand-public`.
   - Si algo falla a mitad, se puede volver a ejecutar sin problema.
3. Abajo debe salir una fila con `tablas = 18` y `funciones = 5`.

## Paso 2 · Crear tu usuario administrador
1. **Authentication → Users → Add user → Create new user**: tu correo y una contraseña, con «Auto Confirm User» marcado.
2. Abre `sql/09-primer-admin.sql`, cambia `CAMBIA-ESTO@tu-correo.com` por tu correo → **Run**.
3. Debe salir una fila con tu correo y el rol `owner`.

## Paso 3 · Authentication → URL Configuration
- **Site URL**: `https://social.lestudio-crea.com`
- **Redirect URLs**: añade `https://social.lestudio-crea.com/**`
- (Recomendado) Authentication → Sign In / Providers → Email: activa «Leaked password protection».

## Paso 4 · Función para invitar clientes
Supabase → **Edge Functions → Deploy a new function → Via Editor**, nombre `invite-brand-client`, pega `supabase/functions/invite-brand-client/index.ts` → Deploy.
(La de avisos por email, `notify-outbox`, sigue pendiente: necesita una cuenta de Resend.)

## Paso 5 · Publicar la web
Cuando esta rama llegue a `main`, Cloudflare Pages la publica sola. Recarga la app una vez.
Si la app ya estaba instalada en el móvil, cierra sesión y vuelve a entrar.
