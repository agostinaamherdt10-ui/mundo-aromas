# Forja

Simulador de meta, escuela, creador de productos y cursos, plan de lanzamiento. Abrir `index.html`. El borrador se guarda en el navegador. La generación automática (`api/generar.js`) usa Gemini y necesita en Vercel `GEMINI_API_KEY`. Opcional: `GEMINI_MODEL`.

Vercel también necesita `FORJA_LLAVE`: sin ella no funcionan el registro, el ingreso ni las consultas. En la base se guarda solo su huella (`interno.llave`); para cambiarla hay que actualizar las dos.

Cuentas, cupos y consultas en Supabase (proyecto `forja`). Desde su editor SQL:

    select activar_plan('correo@ejemplo.com', 'pro', 1);   -- plan y cantidad de meses
    select * from consultas order by creado desc; Falta: cuentas, publicación de páginas de venta y cobros.

## Suscripciones (Mercado Pago)

Se activan al agregar `MP_ACCESS_TOKEN` en Vercel y volver a publicar. En el panel de Mercado Pago, los avisos (webhooks) de producción van a `/api/pago` con los eventos "Pagos" y "Planes y suscripciones". Los precios en pesos están en `api/pago.js`.

## Videos reales

Con `YOUTUBE_API_KEY` (YouTube Data API v3) en Vercel, cada módulo de un curso busca videos. Sin ella queda un enlace de búsqueda.
