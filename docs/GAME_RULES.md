# Reglas de baloncesto implementadas

Estado: **diseño Fase 0, sin implementar**. Responsable: agente `gameplay`.

## Configuración de partido

Duración por cuarto configurable: 2, 5, 8 y 12 minutos. Cuatro cuartos con descansos. Prórroga si hay empate al final.

## Reglas previstas para la primera versión

- Marcador con canastas de 2 y 3 puntos según posición de lanzamiento.
- Cronómetro y cuartos; saques y cambios de posesión coherence.
- Tiros libres si se implementan faltas; en ese caso, reglas coherentes y documentadas antes de activarlas.
- Rebote ofensivo y defensivo con posesión resultante coherente.
- Estadísticas individuales y colectivas.

No es necesario reproducir absolutamente todas las reglas arbitrales NBA en la primera versión, pero la lógica debe ser consistente y estar documentada aquí antes de considerar terminada cada regla.

## Dificultad

Fácil, Normal y Difícil, modificando decisiones de IA (no sólo atributos). Detalle en `docs/BASKETBALL_AI.md`.

## Registro de decisiones de reglas

Cada regla añadida debe documentar: cuándo se activa, cómo se resuelve y qué prueba la cubre.Las correcciones de reglas incrementan PATCH salvo que añadan funcionalidad.
