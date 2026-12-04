# Actualizar a v3.0 · Proyectos, tareas, finanzas por mes y calendario (guía paso a paso)

## Qué trae
- **Clientes por proyecto** (ej. Nueveventicinco, rediseño web): al crear una marca eliges *Tipo de trabajo*. Un proyecto tiene su propio espacio: Resumen (estado, fecha de entrega, avance, presupuesto), Tareas, **Cobros** (anticipo, entrega final… con abonos, IVA, adjuntos y la misma notificación de cobro), Notas y Referencias.
- **Tareas** (antes «Mi trabajo»): ordena por prioridad, fecha límite más próxima o más lejana; filtra por cliente o marca; marca como hecha con un toque; añade tareas al instante con Enter.
- **Finanzas**: todo junto (planes mensuales + proyectos), agrupado por mes, con gráfica, filtros por fechas, cliente, marca y estado (por cobrar / atrasados / pagados) y exportación CSV.
- **Calendario**: todas las marcas a la vez con filtro por marca y vistas **Día, Semana, Mes y Año**. Muestra publicaciones, tareas con fecha límite y cobros por vencer.
- **Inicio** pensado para el día a día: tareas de hoy y atrasadas, atención, próximos 7 días y notas rápidas.
- **Teléfono**: botón «+» flotante para crear tarea, nota, publicación, cobro o proyecto al momento.
- Menú más simple: Inicio, Calendario, Tareas, Finanzas, Aprobaciones y Clientes (marcas y proyectos viven dentro de cada cliente). Se quitan «Biblioteca» y «Actividad» (las referencias siguen dentro de cada marca).

## Paso 1 · Ejecutar el SQL en Supabase (una sola vez, repetible)
1. Supabase → proyecto **le studio os** → **SQL Editor** → **New query**.
2. Pega el contenido de `sql/11-proyectos.sql` y pulsa **Run**.
3. Debe salir `OK: proyectos y notas listos`.

## Paso 2 · Esperar la web nueva y recargar
Tras fusionar, Cloudflare publica en 1–2 minutos. Recarga con Ctrl+Shift+R. Abajo a la izquierda debe poner **v3.0.0**.

## Paso 3 · Crear tu primer proyecto
1. **Clientes → + Nuevo cliente** (Nueveventicinco).
2. En su tarjeta: **+ Marca o proyecto** → *Tipo de trabajo: Proyecto puntual*. Rellena estado, fecha de entrega, presupuesto y brief.
3. Dentro del proyecto: **Cobros → + Cobro** (por ejemplo «Anticipo 50%»). Toca el cobro para ver, imprimir (PDF) o gestionarlo.
