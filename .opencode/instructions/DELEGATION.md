# Protocolo de delegación

Cada tarea enviada a un especialista debe contener:

1. **Objetivo** concreto y verificable.
2. **Archivos** que puede crear/modificar y archivos prohibidos.
3. **Contrato** de entrada/salida (tipos o interfaces) cuando interactúe con otro módulo.
4. **Criterios de aceptación** y prueba que debe acompañar la entrega.
5. **Dependencias** y estado de las mismas.

Reglas:

- El `orchestrator` define contratos antes de integrar.
- Un solo agente por archivo a la vez; comunicar siempre qué archivos se modifican.
- No llamar agentes sin tarea concreta.
- QA verifica la entrega real antes de marcarla completada.
- Si un modelo no está disponible, parar e informar: no sustituciones silenciosas.
