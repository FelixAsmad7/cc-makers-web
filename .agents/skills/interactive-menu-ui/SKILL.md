---
name: interactive-menu-ui
description: Crea interfaces web interactivas para menús digitales, tiendas de bebidas/alimentos y reservas con cambio dinámico de tema por producto, personalización en tiempo real y diseño responsive desktop/mobile.
---

# Interactive Menu & Storefront UI Skill

Usa esta guía cuando el usuario pida construir o mejorar una landing page o e-commerce de menú interactivo con estética inmersiva, personalización de productos y reservas.

## 1. Arquitectura Visual y Sistema de Temas Dinámicos
- **Color theming reactivo por producto**: Cada producto destacado en el Hero debe definir una paleta propia (`bgPrimary`, `bgSecondary`, `accent`, `textContrast`). Al cambiar de sabor/ítem en el carrusel, el fondo de toda la sección Hero y los acentos deben transicionar suavemente (`transition: background-color 500ms ease`).
- **Tipografía de alto impacto**:
  - Títulos principales y marcas de agua gigantes de fondo (`opacity: 0.08` - `0.15`, `font-weight: 900`, `text-transform: uppercase`) con fuentes display geométricas o condensadas.
  - Subtítulos y descripciones limpias en sans-serif de alta legibilidad.
- **Superficies Glassmorphism**: Usa tarjetas translúcidas (`backdrop-filter: blur(12px)`, bordes sutiles `1px solid rgba(255,255,255,0.18)`) para los paneles de personalización y formularios sobre fondos de color intenso.

## 2. Componentes Obligatorios de la Experiencia
1. **Hero Interactivo + Personalizador ("Make It Yours")**:
   - **Desktop**: Layout de 3 columnas (Info + Precio a la izquierda, Render/Foto flotante del producto al centro con elementos decorativos sutiles, Panel de personalización a la derecha) + selector de miniaturas circular en la parte inferior.
   - **Mobile**: Stack vertical con el producto centrado arriba, precio y botón rápido "Add to order", y un drawer/tarjeta inferior desplegable para personalizar.
   - **Controles de personalización**: Selector de tamaño (`S / M / L`), barra/botones de nivel de dulzor (`0%` a `100%`), nivel de hielo (`Light / Regular / Extra`) y checkboxes de extras con recálculo de precio en tiempo real.
   - **Feedback inmediato**: Toast notification flotante al añadir al carrito ("Added to your order") y actualización del badge del carrito en el navbar.
2. **Marquee Infinito (Ticker)**:
   - Cinta horizontal animada con palabras clave de la marca separadas por puntos o íconos.
3. **Catálogo Rápido ("Six Sips" / Grid de Tarjetas)**:
   - Cuadrícula de tarjetas con fondo degradado acorde a cada sabor, imagen centrada que escala levemente en `:hover`, precio y botón circular `+` para agregar directo al carrito.
4. **Sección de Historia / Marca ("Story")**:
   - Bloque de alto contraste (fondo oscuro), narrativa breve, fotografía de producto dual y métricas clave en fila (ej. clientes, recetas, calificación, horario).
5. **Pasos ("Yours in three sips")**:
   - Tarjetas numeradas (`01`, `02`, `03`) con tipografía editorial limpia explicando el flujo: elegir, personalizar y disfrutar.
6. **Reserva de Mesa ("Your table is waiting")**:
   - Sección dedicada con formulario interactivo (Nombre, Teléfono, Fecha, Hora, Contador de invitados `- / +`, Notas especiales).
   - **Estado de confirmación**: Al enviar, reemplazar el formulario con una tarjeta de éxito ("SEE YOU SOON!") mostrando el resumen de fecha, hora y personas.

## 3. Reglas de Código y Seguridad
- **Sin dependencias inseguras**: Implementa animaciones y transiciones con CSS puro, Tailwind CSS o Framer Motion estándar. No descargues scripts externos desde CDNs desconocidos.
- **Estado local limpio**: Maneja el carrito, el producto activo y la reserva mediante estado reactivo claro (React `useState`/`useReducer` o equivalente).
- **Accesibilidad y Mobile-First**: Asegura contraste suficiente en botones de acción (ej. botones lima/ámbar con texto oscuro) y áreas táctiles mínimas de `44x44px` en móvil.