/**
 * Única fuente de verdad de la versión de PixelDunk.
 * Reglas: docs/VERSIONING.md
 * - Feature: MINOR +0.1, PATCH a 0
 * - Fix: PATCH +0.001
 * - Mixto: MINOR +0.1, PATCH a 0
 * - Docs/refactor interno: sin cambio
 * La UI y package.json se generan a partir de este archivo.
 */
export const VERSION = '1.0.1' as const;

export const VERSION_LABEL = `PIXELDUNK v${VERSION}` as const;
