# Fase 0 — Auditoría

Fecha: 2026-12-16. Responsable: `orchestrator`.

## Hallazgos

- Repositorio vacío (sin commits), rama `main`.
- OpenCode v2.4.5 instalado en `~/.opencode/bin/opencode`.
- Configuración global: proveedores Google y OpenCode autenticados; modelo global `ollama/qwen2.5:1.5b`. NO se modifica la configuración global.
- Modelos verificados con `opencode models`:
  - `opencode-go/hy4-flash` (disponible) → planificación.
  - `opencode/nemotron-3.5-super-vl-free` (disponible) → programación.
  - Nota: la sesión actual corre con `opencode/hy4-flash-free`, también listado.
- Skills en `~/.agents/skills/`: `frontend-design`, `graphify`, `anti-ui-slop`, `web-design-guidelines`, `caveman`, `grilling`, etc.
  - `modern-design-guidelines` NO existe. Se documenta `web-design-guidelines` como sustituta; no se inventa contenido.
  - `aunti-ui-slop` NO existe literalmente; nombre real `anti-ui-slop`.
- Formato de agentes confirmado desde la documentación oficial de OpenCode v2: archivos Markdown en `.opencode/agents/` con frontmatter `description`, `mode`, `model`, `color`; cuerpo = prompt del sistema. V2 usa `permissions` como lista (no el objeto legacy `permission`).

## Tareas completadas

1. [x] Inspección de entorno y versión.
2. [x] Verificación de modelos e identifiers exactos.
3. [x] Lectura completa de skills relevantes.
4. [x] Creación de 8 agentes con modelos asignados.
5. [x] `opencode.jsonc` con `default_agent: orchestrator` y `model: opencode/hy4-flash-free`.
6. [x] `AGENTS.md`, `.opencode/instructions/`, documentación `docs/`.
7. [x] Definición de arquitectura y versionado.

## Verificación final

- [x] `opencode debug agents` confirma que los 8 agentes (`orchestrator`, `architect`, `gameplay`, `basketball-ai`, `pixel-art-ui`, `teams-data`, `pwa-storage`, `qa-testing`) son descubiertos con sus prompts y modelos asignados. El comando correcto en v2 es `opencode debug agents` (no `opencode agent list`).

## Pendiente

- Ninguno en Fase 0. Siguiente: Fase 1 (prototipo jugable).

## Decisión de versión

Cambios de Fase 0 son de documentación/configuración inicial: no incrementan la versión pública. Se mantiene 1.0.0.
