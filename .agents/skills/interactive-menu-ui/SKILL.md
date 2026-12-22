---
name: interactive-menu-ui
description: Diseña interfaces interactivas de alta gama con cambio dinámico de tema por producto o marca cliente, configurador glassmorphism en tiempo real ("Make It Yours"), marquee accesible, catálogo filtrable con View Transitions y morph de formulario a tarjeta de confirmación. Adaptada para productos físicos/smart NFC+QR (C&C Makers — Create & Connect) y storefronts multi-industria B2B/B2C.
---

# Interactive Brand Showcase & Dynamic Theme UI Skill

Usa esta guía cuando construyas o mejores una landing page, catálogo interactivo o configurador de cotización donde cada producto o cliente necesita sentirse **hecho a su medida** (colores propios, silueta propia y personalización en tiempo real), manteniendo credibilidad B2B, accesibilidad y cumplimiento comercial real.

## 1. Arquitectura Visual y Sistema de Temas Dinámicos
- **Color theming reactivo por cliente/producto**: Cada preset destacado define una paleta propia y validada en contraste (`bgPrimary`, `bgSecondary`, `accent`, `accentText`, `watermark`). Al cambiar de ítem en el selector inferior, **solo la sección inmersiva** transiciona suavemente su fondo y acentos (`transition: background-color 500ms cubic-bezier(0.22, 1, 0.36, 1)`), manteniendo el marco global de la página sobrio y consistente (ej. Warm White `#FAF8F5` + Obsidian `#111418`).
- **Marca de agua arquitectónica de fondo**:
  - Tipografía display en mayúsculas de gran escala (`clamp(4.2rem, 13vw, 11.5rem)`, `font-weight: 700`, `opacity: 0.08`–`0.11`, `white-space: nowrap`, `pointer-events: none`, `user-select: none`).
  - Siempre contenida dentro de un padre con `overflow: hidden` para garantizar cero desbordamiento horizontal en móvil (`390px`) y desktop.
- **Superficies Glassmorphism calibradas**:
  - Panel de configuración translúcido sobre fondos ricos: `background: rgba(17, 20, 24, 0.36)`, `backdrop-filter: blur(14px)`, `border: 1px solid rgba(250, 248, 245, 0.18)` y sombra suave.
  - Garantiza contraste WCAG AA usando texto claro `#FAF8F5` en etiquetas/valores y texto oscuro de alto contraste (`accentText`) sobre botones de acento luminosos (ámbar, crema, oro cepillado, salvia).

## 2. Componentes Clave (Adaptados a Productos Físicos & Smart NFC/QR)
1. **Escenario Reactivo "Make It Yours" (Live Brand Immersion)**:
   - **Desktop (3 columnas)**:
     - Izquierda: industria/kicker, título display, descripción concisa y precio/guía indicativa AUD en tiempo real.
     - Centro: fotografía real flotante enmarcada del producto en su entorno cliente, con transición suave de entrada (`crossfade + scale`) y pie de foto de paleta.
     - Derecha: panel glassmorphism **`Make It Yours`** con controles reales del negocio (Forma/Acabado, Tecnología `NFC + QR / NFC Only / QR Only`, selector libre de cantidad `- / +` + input numérico, cálculo indicativo AUD inmediato).
   - **Selector inferior circular**: miniaturas circulares (`56px`–`64px`) con anillo de foco activo acorde a `accent` y etiqueta corta bajo cada una.
   - **Mobile**: stack vertical limpio con áreas táctiles mínimas de `44×44px`, sin textos comprimidos ni scroll horizontal.
   - **Feedback inmediato y continuidad**: Toast flotante accesible (`role="status" aria-live="polite"`) originado en la esquina inferior derecha con resumen exacto y deep-link directo al cotizador (`quote-estimator.html?product=...&qty=...&smart=...&notes=...`).
2. **Marquee Infinito Accesible (Capability Ticker)**:
   - Cinta horizontal de alto contraste con capacidades reales separadas por puntos (`CREATE & CONNECT · CUSTOM SHAPES · YOUR BRAND COLOURS · 13.56 MHZ NFC · UNIVERSAL QR BACKUP · ADELAIDE SA · NO-APP LOYALTY`).
   - Copia semántica única para lectores de pantalla y pista duplicada `aria-hidden="true"`.
   - Pausa automática en `:hover` / `:focus-within` y fallback estático limpio (`flex-wrap`, `animation: none`) con `prefers-reduced-motion: reduce`.
3. **Catálogo de Precisión & Laboratorio Interactivo**:
   - Tarjetas sobrias con escala sutil en `:hover`, precios indicativos honestos y acordeones `<details>` progresivos para especificaciones.
   - View Transitions dinámicas **solo durante el cambio de filtro** (nunca dejar `view-transition-name` fijo en reposo para no romper stacking contexts ni headers sticky).
   - Sección oscura de alto contraste (Obsidian) para mostrar ingeniería real (macro NFC) e interacción física simulada (llavero tocando smartphone).
4. **Morph de Formulario a Tarjeta de Confirmación ("Quote Brief Ready")**:
   - Al validar y enviar un formulario de cotización o proyecto, reemplazar in-place el paso final por una tarjeta oscura de confirmación con:
     - Badge de estado + código de referencia (`CC-YYYY-XXXX`).
     - Resumen en 3 bloques (Producto/Cantidad, Tecnología Smart, Entrega/Guía AUD).
     - Acciones honestas (`Open Email to Send Now`, `Copy Quote Summary` y `← Edit Quote Details`).
   - Nunca simular éxito si no existe endpoint backend real: en hosting estático indicar con claridad que el resumen está listo para despachar por correo o copiar.

## 3. Guardrails B2B, Motion y Cumplimiento (Australia)
- **Cero clichés ni métricas falsas**: No introducir controles de bebidas/restaurante (`dulzor`, `hielo`, `reserva de mesa`) ni KPIs inventados (`6K+`, `4.8★`) en sitios B2B reales.
- **Disciplina de Motion (Emil Kowalski)**:
  - Prohibido `transition: all`; declara siempre propiedades compositor explícitas (`transform`, `opacity`, `background-color`, `border-color`).
  - Curva de salida suave `--ease-out-quint: cubic-bezier(0.22, 1, 0.36, 1)`, duraciones `180–240ms` para UI, `120ms` (`scale(0.97)`) en pulsación táctil y `500ms` para cambios atmosféricos de tema.
  - Respeta `@media (prefers-reduced-motion: reduce)` en todas las animaciones.
  - Header sticky siempre opaco/esmerilado (`z-[100]`, `backdrop-filter: blur(16px)`).
- **Cumplimiento comercial (Australia)**:
  - Inglés australiano (`customise`, `colour`, `catalogue`, `visualise`, `personalised`, `AUD`).
  - GST configurable (`GST_REGISTERED = false` por defecto hasta confirmar registro ante la ATO).
  - Precios indicativos claramente etiquetados (`Indicative AUD guide only`), sin plazos ni garantías térmicas sin validar.
  - Política Google Maps: usar `"Leave a Google Review"` (nunca pedir reseñas de "5 estrellas" ni ofrecer incentivos).
  - Privacidad Loyalty: sin app, sin email/teléfono/contraseña; solo ID opaco + validación autorizada de personal.
- **Seguridad y dependencias**:
  - Animaciones con CSS puro y JS vanilla ligero sin scripts de CDNs desconocidos.
  - Escape seguro al interpolar datos de usuario en confirmaciones o URLs (`textContent` / `encodeURIComponent`).
