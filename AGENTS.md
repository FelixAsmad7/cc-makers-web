# C&C Makers

Proyecto local para editar el catálogo de impresión 3D y NFC de C&C Makers. La comunicación con el propietario es en español. Los textos visibles para clientes están en inglés australiano y la moneda prevista es AUD.

## Desarrollo

- Node.js 24 y npm. Con `npm run dev` se inicia Vinext y Vite. El paso previo instala las dependencias si faltan y aplica las migraciones de Drizzle a D1 local. En PowerShell también funciona `npm.cmd run dev`.
- `npm test` prueba las geometrías, las trayectorias, las reglas del formulario y los límites de envío. `npm run typecheck` comprueba TypeScript. `npm run build` compila la aplicación y su Worker.
- Para cambios visuales, compara las vistas de computadora y celular. Prueba el giro manual, la pausa, los acabados, el cambio a foto y el flujo de cotización si se modifican. En la página de inicio, prueba el carrusel, el laboratorio táctil y los enlaces al estudio.

## Elementos de la aplicación

- La configuración comercial está en `app/catalogue.ts`. Las 50 unidades son una cantidad editable de ejemplo. Las tarifas y los canales comerciales se completarán cuando el propietario los confirme.
- La página de inicio (`/`) está en `app/page.tsx`. Sus partes animadas viven en `app/home/` y sus fotos en `public/home/`. Los estilos de `app/home/home.css` solo afectan a `.home`. Si el sistema pide menos movimiento, la página mantiene fundidos suaves en lugar de desplazamientos.
- El configurador 3D vive en `/studio`. Sus componentes principales están en `app/studio/studio.tsx`, `app/panels.tsx` y `app/studio/viewer.tsx`. Acepta `?product=`, `?bundle=` y `?panel=` para abrirse desde la página de inicio. La identidad visual usa beige, carbón y azul petróleo.
- Three.js crea la geometría en `app/studio/models.js`. WebGL y el renderizador por software comparten mallas. Los cambios de material se reflejan en `gpu.js` y `software.js`.
- `app/studio/motion.js` contiene los tiempos y ángulos del ciclo de 5,05 segundos. `referencias/llaveros-higgsfield.mp4` es el material de comparación. Los acabados Flat y Raised tienen el dorso liso.
- `app/api/enquiry/route.ts` guarda las solicitudes en D1 y los archivos en R2. El esquema está en `db/schema.ts` y las migraciones en `drizzle/`.
- Contra envíos masivos: un campo oculto (`company_url`), un límite por visitante en `app/api/enquiry/limits.ts` (5 cada 10 minutos, 20 al día y 150 por hora en todo el sitio) y Turnstile opcional. La tabla `submissions` guarda solo un hash de la IP y borra lo que tiene más de un día.
- `app/logos/[file]/route.ts` entrega los logos de los clientes tras pedir usuario y contraseña (`ADMIN_USER` y `ADMIN_PASSWORD`). Sin contraseña configurada, las descargas quedan desactivadas.
- La aplicación solo usa React, Vinext, Three.js, lucide-react, Drizzle y Zod, con CSS propio. No hay Tailwind ni componentes de plantilla.

## Configuración y publicación

- `wrangler.jsonc` declara el Worker, la base D1 (`DB`) y el bucket R2 (`BUCKET`) de la cuenta propia de Cloudflare. Sirve igual para el desarrollo local.
- Los valores secretos locales están en `.dev.vars`, que no se versiona. `.dev.vars.example` y `.env.example` explican cada variable.
- Primera publicación: `npx wrangler login`, `npx wrangler d1 create cc-makers` (copia el `database_id` en `wrangler.jsonc`), `npx wrangler r2 bucket create cc-makers-logos`, `npm run db:remote` y `npx wrangler secret put` para `ADMIN_PASSWORD` y `RATE_LIMIT_SALT` (y `ADMIN_USER` si no quieres `studio`). Después, `npm run deploy`.
- Turnstile: crea un widget en el panel de Cloudflare, guarda la clave secreta con `npx wrangler secret put TURNSTILE_SECRET_KEY` y la clave pública como `VITE_TURNSTILE_SITE_KEY` en `.env` antes de `npm run deploy`. Se activan juntas.
