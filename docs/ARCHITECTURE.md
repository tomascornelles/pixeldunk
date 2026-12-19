# Arquitectura

## Principios

- Clean architecture: el dominio del juego no depende de Phaser ni del DOM.
- SOLID: cada módulo tiene una responsabilidad; las reglas se extienden sin tocar el motor.
- Legible: nombres en inglés en el código, textos de interfaz en español.

## Capas

```
src/
  core/     Dominio puro: versión, tipos, reglas de partido (sin dependencias de navegador).
   game/     Casos de uso: simulación del partido, IA, temporadas y resultados.
  render/   Adaptadores de Phaser: dibujo de canchas, sprites pixel art, animaciones.
   ui/       Pantallas HTML: inicio, ajustes, temporada, pausa y marcador.
  pwa/      Service worker, registro y comprobación de actualizaciones.
public/
  sw.js           Service worker (network first).
  manifest.webmanifest
  icons/
docs/             Documentación del proyecto.
```

## Dependencias

`ui` y `render` dependen de `game`. `game` depende de `core`. `core` no depende de nadie. Así la simulación se puede probar sin navegador.

`core/grid.ts` convierte posiciones a la rejilla lógica 5 × 8. `game/match.ts` actualiza los relojes de partido, turno y posesión; `game/turns.ts` consume acciones del usuario y coordina la respuesta de la IA. `render/motion.ts` interpola visualmente jugadores y balón a partir del estado lógico sin alterarlo.

`game/season.ts` genera el calendario por conferencia, calcula la clasificación, resuelve los cuadros de playoffs y persiste la temporada activa en `localStorage`. Los partidos ajenos al equipo elegido se simulan; los del usuario usan el motor normal y pueden jugarse con `home` o `away` como equipo controlado.

`ui/icons.ts` centraliza los iconos como SVG inline, evitando depender de glifos de sistema o assets remotos.

## Estrategia offline

- `sw.js` intenta siempre red (`cache: "no-store"`), guarda la respuesta en caché y solo sirve caché si no hay conexión.
- `pwa/register.ts#checkForUpdate` fuerza `registration.update()` y recarga si hay un service worker nuevo esperando.
- La versión de caché (`CACHE`) debe coincidir con la versión de la app al publicar.

## Despliegue

Build estático (`dist/`) publicado en Netlify en `pixeldunk.netlify.app`. El manifest y el service worker van en la raíz del dominio.

## Decisiones abiertas

- Lógica del partido: modelo de tiempo real con paso fijo (propuesta) frente a reloj de pared.
- Renderizado: Phaser maneja escena y entradas; la simulación se mantiene fuera de Phaser para poder testearla.
