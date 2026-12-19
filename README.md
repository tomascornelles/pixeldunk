# PixelDunk

Juego de baloncesto pixel art, pensado principalmente para móvil. Partidos 3 contra 3 vistos desde arriba, con canastas arriba y abajo de la pantalla.

**Versión actual:** 0.26.0 (ver [CHANGELOG.md](CHANGELOG.md))
**Web:** https://pixeldunk.netlify.app

## Cómo se juega (objetivo de diseño)

- **Deslizar:** mueve una casilla (8 direcciones); en defensa mueve al defensor más cercano.
- **Tocar compañero:** pase. **Tocar al portador rival junto a él:** intento de robo.
- **Toque largo:** tira. La precisión de la barra determina la zona del tiro.
- Turnos de 5 s; 24 s por posesión. Los demás jugadores se recolocan tras cada acción.
- Tras un tiro fallado, el balón queda suelto; desliza para que tu jugador más cercano dispute el rebote.
- Tú controlas un equipo; la IA responde con un movimiento táctico.
- Al entrar en la configuración aparecen dos equipos aleatorios, que puedes cambiar desde la cuadrícula de camisetas.
- Duración configurable: 1, 2, 5 o 12 minutos por cuarto; partidos de 2 o 4 cuartos y prórroga opcional.
- En modo temporada eliges una franquicia: juegas 10 partidos de conferencia, con guardado local; el top 8 avanza a playoffs y los campeones disputan la final NBA.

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
