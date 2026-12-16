# Diseño de PixelDunk

## Identidad visual

Videojuego deportivo arcade de baloncesto, 16 bits, años 90. Referencia conceptual: https://designmd.ai/yiujc/flip7-card-game — se adapta su lenguaje visual retro, alegre y colorido; **no se copia literalmente** su interfaz de cartas. Debe sentirse como un juego de baloncesto clásico, no como una app SaaS.

## Paleta de referencia

| Color | Uso sugerido |
|---|---|
| Turquesa | Acento principal, selección, energía |
| Coral | Acciones, alertas, equipos visitantes |
| Dorado | Campeonatos, logros, marcador destacado |
| Crema | Fondo de menús, texto principal sobre oscuro |
| Azul cielo | Superficies secundarias, HUD, pista exterior |

Los colores exactos se fijarán como tokens en Fase 1 (`docs/DECISIONS.md`). Regla anti-slop: **un solo acento dominante**; los demás colores son funcionales y están justificados.

## Tipografía

Fuente pixel/bitmap original o con licencia (por ejemplo, una fuente libre de estilo arcade), con dos roles claramente distintos: display para marcadores y títulos, y una más pequeña y legible para datos. Evitar fuentes por defecto del sistema y estilos genéricos. Ver `frontend-design`.

## Espaciado y componentes

- Escala de espaciado única (múltiplos de 4-8 px lógicos).
- Un único conjunto de radios de esquina; en pixel art se prefiere borde escalonado antes que `border-radius` suave.
- Botones con estados: normal, foco, pulsado, deshabilitado. Sin gradientes decorativos sin razón.
- Menús con navegación clara y retroalimentación audible/visual.
- Marcadores y HUD con contraste alto, legibles en pantallas pequeñas.

## Pantallas

Inicio, menú principal, selección de modo, selección de equipos, configuración de partido, partido, pausa táctica, resultados, estadísticas, temporada, clasificación, calendario, playoffs, editor de equipos, editor de jugadores, editor de equipaciones, editor de pistas y ajustes. La versión `PIXELDUNK v1.0.0` aparece de forma discreta pero legible en inicio, ajustes e información.

## HUD

Marcador, tiempo, cuarto, posesión, jugador controlado, acciones contextuales y estado del partido. En móvil, priorizar marcador/reloj y acciones contextuales; el resto se colapsa sin perder legibilidad.

## Animaciones

Movimiento con dirección y ocho frames de carrera por equipación; espera, pase, lanzamiento, mate, defensa, salto, recuperación y celebración. La trayectoria del balón se comunica con sombra y sprite de altura. Movimiento de cámara suave siguiendo balón y acción.

## Diseño responsive

Móvil vertical y horizontal, tablet y escritorio. Zonas táctiles cómodas; en escritorio, ratón y teclado opcional. La pista mantiene contexto de jugada en todos los tamaños.

## Reglas de coherencia

1. Todo control visible hace algo real; no hay botones decorativos.
2. Estados de carga, vacío, error y éxito donde corresponda.
3. Cero emoji en chrome de UI; cero etiquetas duplicadas para una misma intención.
4. Un acento cromático dominante; decidir antes de codificar.
5. La crítica visual se hace en un contexto separado del código (skill `anti-ui-slop`).

## Estado

Esta guía es la base Fase 0. Los tokens concretos y capturas de validación se añadirán en Fase 1 por `pixel-art-ui` usando `frontend-design` + `anti-ui-slop` + `web-design-guidelines`.
