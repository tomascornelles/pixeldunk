# PWA, offline y persistencia

Estado: **diseño Fase 0, sin implementar**. Responsable: agente `pwa-storage`.

## Objetivo

Aplicación instalable en Android, iOS (dentro de las posibilidades de PWA de Safari) y escritorio, responsive y **completamente funcional offline** tras la primera carga e instalación de recursos.

## Requisitos

- Service Worker con caché de app shell, sprites, sonidos y datos.
- Manifest con nombre, colores, iconos originales y `display: standalone`.
- Pantalla de carga y actualizaciones controladas (sin recargar partidas en curso).
- Sin cuenta de usuario y sin internet para: jugar, crear equipos, editar plantillas, crear pistas, temporadas, estadísticas y guardar.
- IndexedDB con Dexie para todo estado persistente.
- Guardado automático y recuperación tras recarga; exportación e importación; gestión de errores.

## Datos persistentes

Ver `docs/DATA_MODEL.md`: partidas, settings, equipos, jugadores, pistas, temporadas, playoffs y estadísticas.

## Seguridad de datos

- No sobrescribir datos del usuario sin autorización.
- Las migraciones son aditivas; una actualización nunca destruye guardados.
- La exportación genera un archivo JSON versionado; la importación valida antes de fusionar.

## Estado de implementación (2026-12-16)

- `src/storage/db.ts`: Dexie, esquema versión 1 con todas las tablas; migraciones **aditivas** (nunca borrar tablas/campos).
- `src/storage/repositories.ts`: guardado automático, recuperación, ajustes, CRUD de entidades, exportación e importación JSON versionado. `importData` valida antes de escribir, exige confirmación y nunca sobrescribe sin ella; la versión se deriva de `src/version.ts`.
- `public/manifest.webmanifest` y `public/icon.svg`: PWA instalable, icono pixel art original.
- Pruebas: 15/15 con `fake-indexeddb` en `src/test/setup.ts` (persistencia verificada de verdad, no omitida).

Pendiente para cierre de Fase 5: service worker con caché offline, pantalla de carga, actualizaciones controladas y prueba E2E de offline con Playwright. Ver `docs/TESTING.md`.
