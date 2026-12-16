# Plan maestro de PixelDunk

Versión inicial: 1.0.0. Estado: Fase 0 completada; Fase 1 pendiente.

## Principio de prioridad

Jugabilidad real > estabilidad > arquitectura > IA deportiva > rendimiento > calidad visual > funcionalidades complementarias > documentación.

No avanzar de fase sin cumplir los criterios de aceptación y sus pruebas.

---

## Fase 0 — Auditoría (COMPLETADA)

Criterios de aceptación:
- [x] Inspeccionar entorno y OpenCode v2.4.5.
- [x] Verificar proveedores y modelos (`opencode models`).
- [x] Confirmar `opencode/hy4-flash-free` y `opencode/nemotron-3.5-super-vl-free`.
- [x] Localizar y leer skills: `frontend-design`, `anti-ui-slop`, `graphify`, `web-design-guidelines`.
- [x] Registrar ausencia de `modern-design-guidelines` y su sustituta.
- [x] Crear 8 agentes en `.opencode/agents/`.
- [x] Crear `opencode.jsonc` y `AGENTS.md`.
- [x] Crear documentación inicial.
- [x] Definir arquitectura y versionado.
- [x] Validar que OpenCode descubre los agentes (`opencode debug agents`) y el `default_agent`.

Salida: documentación, contratos y plan listos para implementar.

---

## Fase 1 — Prototipo jugable (PRIORIDAD ABSOLUTA)

Objetivo: un partido completo 5 contra 5 jugable de principio a fin.

Criterios de aceptación:
- Cancha con geometría y límites.
- Diez jugadores (5 por equipo), jugador controlado por el usuario.
- Movimiento con aceleración, colisiones razonables.
- Balón con trayectoria, altura y rebote simulados.
- Pase, lanzamiento, puntuación de 2 y 3 puntos.
- IA básica de compañeros y rivales.
- Marcador, cronómetro, cuartos y final de partido.
- Cámara de seguimiento suave.
- Controles táctiles y teclado/ratón.
- Pruebas: movimiento, pase, lanzamiento, puntuación, fin de partido.

Agents: `architect` (contratos), `gameplay`, `basketball-ai` (IA básica), `pixel-art-ui` (HUD/cancha mínima), `qa-testing`.

No avanzar hasta que un partido termine correctamente y sea verificable.

---

## Fase 2 — Motor completo

Acciones especiales (mate, alley-oop, robo, tapón, rebotes, bloqueo, fintas), IA avanzada, defensa colectiva, pausa táctica, tres dificultades y animaciones deportivas.

## Fase 3 — Equipos y datos

30 equipos NBA, plantillas reales documentadas, atributos, equipaciones, editor de equipos/jugadores/equipaciones y editor de pistas por capas.

## Fase 4 — Competiciones

Partido rápido, temporada de 82 partidos con generador validado, clasificación, simulación estadística coherente y playoffs al mejor de siete con ventaja de campo.

## Fase 5 — PWA y persistencia

Service worker, caché offline, manifest, iconos, IndexedDB con Dexie, guardado automático, recuperación, exportación e importación.

## Fase 6 — Acabado y QA

Pruebas completas, rendimiento móvil, accesibilidad, corrección de regresiones, revisión visual con skills de diseño, documentación final y cierre de versión.

---

## Registro de dependencias

- Fase 1 depende de contratos de Fase 0.
- Fase 2 depende de Fase 1 jugable.
- Fase 3 puede preparar datos en paralelo a Fase 2 previo contrato de `Player`/`Team`.
- Fase 4 depende de Fase 2 y de los datos de Fase 3.
- Fase 5 depende de modelos de datos estables (Fase 3/4).
- Fase 6 depende de todas las anteriores.

## Control de cambios

Cada entrega delega con: objetivo, archivos a modificar, criterios de aceptación y dependencias. El coordinador revisa y QA verifica. Una entrega lógica = un incremento de versión.
