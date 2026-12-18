# PixelDunk

Juego de baloncesto pixel art, pensado principalmente para móvil. Partidos 3 contra 3 vistos desde arriba, con canastas arriba y abajo de la pantalla.

**Versión actual:** 0.11.0 (ver [CHANGELOG.md](CHANGELOG.md))
**Web:** https://pixeldunk.netlify.app

## Cómo se juega (objetivo de diseño)

- **Toque corto:** pasa al compañero libre más cercano en la dirección del toque.
- **Toque largo:** carga el tiro. Una barra sube; si la sueltas en la zona verde encestas, en la amarilla puede entrar o no, en la roja falla.
- **Defensa:** cada toque intenta robar el balón con el defensor más cercano.
- Tú controlas un equipo. El portador avanza hacia la canasta y se detiene al tirar; los demás se colocan solos.
- Al entrar en la configuración aparecen dos equipos aleatorios, que puedes cambiar desde la cuadrícula de camisetas.
- Duración configurable: 1, 2, 5 o 12 minutos por cuarto; partidos de 2 o 4 cuartos y prórroga opcional.

## Requisitos

- Node.js 20 o superior
- npm

## Desarrollo

```bash
npm install
npm run dev      # servidor local
npm run build    # comprobación de tipos y build de producción en dist/
npm run preview  # sirve dist/ para probar la PWA
```

## Instalación como app

Abre la web en Chrome/Edge (escritorio) o Safari/Chrome (móvil) y elige "Instalar" o "Añadir a pantalla de inicio". Funciona sin conexión tras la primera visita.

## Actualizaciones

El service worker usa estrategia *network first*: intenta siempre la versión online y solo usa la caché si no hay red. El botón ⟳ de la pantalla de inicio fuerza la búsqueda de una versión nueva.

## Estructura

Ver [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md). Producto en [docs/PRODUCT.md](docs/PRODUCT.md), diseño visual en [docs/DESIGN.md](docs/DESIGN.md).

## Contexto para agentes

Instrucciones, decisiones y preferencias de trabajo en [AGENTS.md](AGENTS.md).
