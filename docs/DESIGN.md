# Diseño

Basado en **BounceBox** de designmd.ai (https://designmd.ai/chef/bouncebox, licencia MIT).

## Advertencia de adecuación

BounceBox está pensado para entretenimiento infantil (3 a 8 años). PixelDunk apunta a un público general. Se mantienen sus tokens y componentes, pero si el juego apunta a adolescentes o adultos, conviene revisar el tono (formas, color y tipografía) antes de publicar.

## Color

| Token | Valor | Uso |
|---|---|---|
| `--primary` | `#FF6B6B` | Acción principal, equipo local |
| `--secondary` | `#4ECDC4` | Acciones secundarias, equipo visitante |
| `--tertiary` | `#FFE66D` | Recompensas, sombras de marcador |
| `--surface` | `#FFFFFF` | Fondo |
| `--ink` | `#1F2937` | Texto y botones (contraste AA sobre coral) |
| `--info` | `#60A5FA` | Foco visible |

Texto sobre `--primary` usa `--ink`. El blanco sobre coral no cumple AA. Las zonas de tiro se distinguen también por posición en la barra, no solo por color.

## Tipografía

- Titan One para títulos, marcador y botones.
- Poppins para texto de interfaz. Mínimo 14 px (BounceBox indica no usar menos).

## Forma y espaciado

- Botones en píldora (`border-radius: 999px`) con sombra de color de 8 px.
- Área táctil mínima de 56 px en controles del partido, 44 px como mínimo absoluto.
- Escala de 8 px. Respeto de `env(safe-area-inset-*)`.
- Bordes gruesos y discontinuos (`dashed`) en botones secundarios.

## Principios de uso

- Máximo tres opciones interactivas visibles a la vez en la pantalla de inicio.
- Iconos grandes y simples. Texto mínimo, icono primero.
- Errores amables, nunca rojos agresivos.

## Movimiento

Transiciones cortas. Con `prefers-reduced-motion` se desactivan las pulsaciones.
