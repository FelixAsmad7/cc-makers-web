# C&C Makers · Página web, estudio 3D y cotizaciones

Sitio de C&C Makers (Create & Connect), impresión 3D y NFC en Adelaide. Los textos para clientes están en inglés australiano y los precios en AUD.

- `/`: página de inicio animada, con un carrusel de escenas, un laboratorio táctil que simula lo que ve el cliente en el teléfono, los productos y los paquetes.
- `/studio`: configurador 3D con Three.js de los seis productos (llaveros, imanes, posavasos, tarjetas, soportes y placas NFC), con formularios de cotización y consulta.
- `sitio-estatico/`: la versión anterior en HTML que se publica en GitHub Pages desde `main`. Se conserva tal cual como referencia.

Funciona con Vinext (Next.js sobre Vite) y React 19. Se publica como Worker de Cloudflare, con D1 para las solicitudes y R2 para los logos.

## Primera apertura

1. Instala **Node.js 24** con npm.
2. Clona el repositorio y abre la carpeta en VS Code, o abre `CC-Makers.code-workspace`.
3. Abre **Terminal → Ejecutar tarea** y elige **C&C Makers · Iniciar web**. También puedes ejecutar `npm run dev` (en PowerShell, `npm.cmd run dev`). La primera vez instala los paquetes y prepara la base local de cotizaciones.
4. Abre http://localhost:5173. Para detener la web pulsa **Ctrl + C** en la terminal.

Para probar la descarga de logos en tu computadora, copia `.dev.vars.example` como `.dev.vars` y pon una contraseña. Ese archivo no se sube al repositorio.

## Dónde editar

| Qué quieres editar | Dónde encontrarlo |
| --- | --- |
| Textos, colores de producto, precios "desde", paquetes y canales de contacto | `app/catalogue.ts` |
| Página de inicio: textos, secciones y enlaces al estudio | `app/page.tsx` |
| Animaciones de la página de inicio | `app/home/reel.tsx`, `lab.tsx`, `motion.tsx` y `home.css` |
| Fotos de la página de inicio | `public/home/` |
| Configurador 3D y enlaces `?product=`, `?bundle=`, `?panel=` | `app/studio/studio.tsx` |
| Ventanas de ayuda y formularios | `app/panels.tsx` |
| Tipografía, colores y diseño para celulares del estudio | `app/globals.css` |
| Formas y relieve de los productos | `app/studio/models.js` |
| Movimiento de llaveros, anillas y cámara | `app/studio/motion.js` |
| Luz, materiales y sombras | `app/studio/gpu.js`, `software.js` y `shadows.js` |
| Reglas del formulario y límites de envío | `app/api/enquiry/schema.ts` y `limits.ts` |
| Descarga protegida de logos | `app/logos/[file]/route.ts` |
| Fotos de producto, tipografías y símbolo de marca | `public/` |
| Video de referencia del movimiento | `referencias/llaveros-higgsfield.mp4` |

## Comandos

| Comando | Función |
| --- | --- |
| `npm run dev` | Inicia la web local en el puerto 5173. |
| `npm test` | Comprueba las formas, los precios, las reglas del formulario y los límites de envío. |
| `npm run typecheck` / `npm run lint` | Comprueban TypeScript y el estilo del código. |
| `npm run build` | Genera la compilación en `dist/`. |
| `npm run db:local` | Aplica las migraciones a la base local. |
| `npm run deploy` | Compila y publica en Cloudflare. |
| `npm run db:remote` | Aplica las migraciones a la base de Cloudflare. |

## Seguridad

- **Logos de clientes:** se descargan en `/logos/<archivo>` con usuario y contraseña (`ADMIN_USER` y `ADMIN_PASSWORD`). Sin contraseña configurada, las descargas quedan desactivadas.
- **Envíos masivos:** un campo oculto frena a los robots simples, y cada visitante puede enviar 5 solicitudes cada 10 minutos y 20 al día. El sitio entero acepta 150 por hora. Solo se guarda un hash de la IP, que se borra al día siguiente.
- **Turnstile (opcional):** se activa al configurar `TURNSTILE_SECRET_KEY` y `VITE_TURNSTILE_SITE_KEY`.

## Publicar en Cloudflare

1. `npx wrangler login`
2. `npx wrangler d1 create cc-makers` y copia el `database_id` en `wrangler.jsonc`.
3. `npx wrangler r2 bucket create cc-makers-logos`
4. `npm run db:remote`
5. `npx wrangler secret put ADMIN_PASSWORD` y `npx wrangler secret put RATE_LIMIT_SALT`, con textos largos al azar.
6. `npm run deploy`

Pendiente de confirmar por el propietario: el teléfono, el tamaño y precio de las placas NFC, los precios de los paquetes y los canales de WhatsApp y redes sociales.
