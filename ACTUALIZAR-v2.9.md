# Actualizar a v2.9 · Cobros automáticos (guía paso a paso)

## Qué trae
- **Editar periodos abiertos**: botón «Editar fechas» (Plan) con control de solapes, y en la tabla de trabajos puedes marcar cada uno como *Pendiente*, *Hecho* o *No se hizo*.
- **Cerrar periodo = cobro listo**: al cerrar, la app genera la «Notificación de cobro» (mismo estilo de tus PDF) y te la muestra al momento. Imprímela o guárdala en PDF con **Imprimir / PDF**.
- **Disponible para ti y para el cliente** en la pestaña *Facturación* (botón «Ver cobro»), con los archivos adjuntos (por ejemplo la factura de dominios).
- **Estado del cobro**: *Pendiente*, *Abonado*, *Pagado* y **Atrasado** (automático: pasan 5 días desde el cierre sin pagarse del todo).
- Datos del cliente para el documento: razón social, RIF/NIF, dirección, medios de pago y moneda local con tasa (ej. Bs a tasa BCV).

## Paso 1 · Ejecutar el SQL en Supabase (una sola vez, es repetible)
1. Entra en https://supabase.com → proyecto **le studio os**.
2. Menú izquierdo → **SQL Editor** → **New query**.
3. Abre el archivo `sql/10-cobros.sql`, copia todo, pégalo y pulsa **Run**.
4. Debe salir una fila con `OK: cobros listos`.

## Paso 2 · Esperar la web nueva
Cloudflare publica solo al fusionar. Después recarga con Ctrl+Shift+R (o borra datos del sitio). Abajo a la izquierda debe poner **v2.9.0**.

## Paso 3 · Usarlo
1. **Marca → Plan → Editar plan**: rellena razón social, RIF/NIF, dirección, medios de pago y, si cobras en bolívares, escribe «Bs» en *Moneda local*.
2. **Plan → Cerrar periodo**: se genera el cobro (vence a los 5 días).
3. **Facturación → Gestionar**:
   - *Estado del cobro*: Pendiente / Abonado / Pagado. «Pagado» registra solo lo que falte; «Abonado» pide el importe recibido.
   - *Tasa de cambio*: pon la tasa y el documento muestra el equivalente en Bs.
   - *Nota visible*: ej. «Recibimos 540 € el 11 de noviembre».
   - *Añadir factura o archivo*: PDF/PNG/JPG (máx. 10 MB). El cliente lo ve en el cobro.
4. Los cobros antiguos siguen funcionando; el estado «Atrasado» se calcula desde la fecha de cierre.

## Importante
- El documento dice **«Documento informativo · No es factura legal»**, como tus PDF.
- Los adjuntos se guardan con una dirección imposible de adivinar; solo quien tenga el enlace puede abrirlos.
