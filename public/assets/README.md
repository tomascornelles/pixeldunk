# Assets

## Balón
- `sprites/ball.svg` (10 × 10). Editable con cualquier editor de SVG.

## Equipos
Cada equipo tiene su carpeta en `teams/<id>/`:

| Archivo | Tamaño | Uso |
|---|---|---|
| `court.png` | 320 × 480 | Campo del equipo. El color exterior está en esta imagen. |
| `association.png` | 24 × 32 | Camiseta del local. |
| `icon.png` | 24 × 32 | Camiseta del visitante, opción 1 (color del equipo). |
| `statement.png` | 24 × 32 | Camiseta del visitante, opción 2 (negra con franja del equipo). |

- Para un equipo nuevo, crea otra carpeta con esos cuatro archivos y añade su id a `TEAM_IDS` en `src/render/assets.ts`.
- Los números de las camisetas no van en el PNG: los dibuja el juego en el centro.
- Puedes regenerar los placeholders con `node tools/generate-team-assets.mjs`. Ahí están el color exterior del campo (`OUTER_COLOR`) y los colores de cada equipo.

## Logo e icono
- `logo.png` (1254 × 1254). Se muestra en la pantalla de inicio.
- `../icons/`: versiones 512, 192, 180 y 32 generadas a partir de `logo.png`. Para regenerarlas: `convert public/assets/logo.png -resize 512x512 public/icons/icon-512.png` (igual para los demás tamaños).
