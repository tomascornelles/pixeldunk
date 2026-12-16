# Motor y mecánicas de partido

Estado: **diseño Fase 0, sin implementar**. Responsable: agente `gameplay`.

## Bucle de simulación

- Paso fijo de 1/60 s con acumulador; render desacoplado e interpolado.
- Entradas: comandos del usuario (táctil/teclado/ratón) e intenciones de `basketball-ai`.
- Salida: snapshot inmutable del partido para UI y renderizador.

## Entidades

Cada jugador: posición, velocidad, dirección, aceleración, animación, equipo, rol, atributos, posesión y estado de selección. Diez jugadores activos (5 por equipo); uno controlado por el usuario, cuatro compañeros y cinco rivales con IA.

Balón: posición, velocidad, trayectoria, altura simulada, rebote, posesión, pase, lanzamiento, interceptación y recuperación. La altura se comunica con sombra y sprite.

## Acciones a implementar (Fase 1-2)

Fase 1: movimiento, pase directo, pase a compañero, lanzamiento, entrada a canasta, puntuación, rebote básico y cambios de posesión.

Fase 2: mate, alley-oop, robo, tapón, rebote ofensivo/defensivo, bloqueo, fintas, cambios de dirección y defensa individual/colectiva.

Ninguna acción es decorativa: toda acción implementada modifica el estado del partido.

## Cámara

Vista cenital, seguimiento suave de balón y acción, adaptación a móvil/escritorio y mantenimiento del contexto de la jugada.

## Control directo y táctico

- Ataque: tocar compañero para pasar, canasta rival para lanzar, espacios para orientar movimiento, objetivos de pase y acciones contextuales.
- Defensa: seleccionar defensor, tocar atacante/balón para acciones contextuales.
- Pausa táctica: congelar tiempo, cambiar jugador controlado, dar instrucciones, modificar estrategia ofensiva/defensiva, consultar estados y reanudar desde el mismo estado.

## Atributos que afectan a la simulación

Tiro, velocidad, pase, defensa, mate y rebote (escala 1-100, definidos en `docs/TEAMS_AND_PLAYERS.md`). Deben influir realmente en precisión, rapidez, decisión y resultado.

## Verificación

Pruebas unitarias del motor con semillas deterministas; pruebas E2E de partido completo. Ver `docs/TESTING.md`.
