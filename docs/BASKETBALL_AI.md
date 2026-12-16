# Inteligencia artificial de baloncesto

Estado: **diseño Fase 0, sin implementar**. Responsable: agente `basketball-ai`.

## Principio

La IA lee el estado del motor y emite intenciones; el motor las ejecuta. No escribe posiciones ni modifica física directamente. El mismo sistema gobierna a los cuatro compañeros y a los cinco rivales, con distintos roles, estrategia y dificultad.

## Comportamiento previsto

- Ofensiva: espaciado, cortes, bloqueos, pases, selección de tiro, penetración, rebote ofensivo y transición.
- Defensiva: defensa individual, ayudas, rotaciones, rebote defensivo y Anticipación.
- Colectivo: coordinación entre los cinco jugadores, evitando decisiones sin sentido; toda decisión debe tener una razón explicable.

## Dificultad (modifica decisiones, no artificios de atributos)

| Nivel | Comportamiento |
|---|---|
| Fácil | Menos agresiva, menor precisión, decisiones más lentas, más oportunidades para el usuario |
| Normal | Equilibrada, defensa razonable, ataques variados, eficacia moderada |
| Difícil | Mejor posicionamiento, mejor selección de tiros, defensa inteligente, anticipación y coordinación colectiva |

## Instrucciones del jugador

La pausa táctica permite cambiar el jugador controlado y modificar estrategia ofensiva y defensiva; la IA debe respetar esas instrucciones tras reanudar.

## Parámetros

Los parámetros concretos (umbrales, pesos, tiempos de reacción) se documentarán aquí en Fase 2 junto con pruebas que demuestren la diferencia entre dificultades.
