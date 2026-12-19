# AGENTS.md

Contexto e instrucciones acumuladas durante el desarrollo de PixelDunk. Léelo antes de tocar código.

## Instrucciones del propietario

- Rol: crear webapps profesionales con interfaces modernas y estándares actuales.
- Todas las webapps deben poder instalarse y funcionar en escritorio y móvil (PWA).
- Versionado semántico con regla fija:
  - Nueva feature: sube la versión menor (0.1.0 → 0.2.0, o 0.1.1 → 0.2.0).
  - Bug resuelto: sube el parche (0.1.0 → 0.1.1).
- Arquitectura limpia y principios SOLID, legible por humanos.
- Usar Node.js, no Python.
- Documentos obligatorios: README.md, AGENTS.md, CHANGELOG.md, docs/ARCHITECTURE.md, docs/DESIGN.md, docs/PRODUCT.md.
- SEO y accesibilidad desde el código (HTML semántico, metadatos, etiquetas ARIA, contraste, foco visible).
- Siempre debe existir una opción para actualizar y que el service worker busque primero la versión online.
- Preguntar antes de actuar cuando haya ambigüedad. Ser crítico con las decisiones; no dar la razón por defecto.
- Textos de la interfaz en español, mínimo texto posible, más iconos y menos explicaciones.

## Decisiones tomadas

| Tema | Decisión | Motivo |
|---|---|---|
| Diseño visual | Sistema sobrio oscuro con acento cálido | El pixel art del campo debe tener protagonismo. Pendiente de validar contra designmd.ai |
| Pixel art | Dibujado en código, sin assets externos | Sin dudas de licencia, control total |
| Control | El usuario controla un equipo, la IA el otro | Petición explícita |
| Pases | Compañero libre más cercano en la dirección del toque | Propuesta aceptada |
| Robo | Defensor más cercano al balón, dependiente del momento del toque | Propuesta aceptada |
| Tiro | Precisión de la barra + factor aleatorio pequeño | Evita azar puro y resultados predecibles |
| Reglas v1 | Sin faltas ni reglas de tiempo (24 s) | Probar primero el sistema de juego |
| Tiempo | Reloj real | Petición explícita |
| Cuartos | Elegir 2 o 4; checkbox para prórroga | Petición explícita |
| Motor | Phaser 3 con TypeScript y Vite | Aceptado |
| Idioma | Español | Aceptado |
| PWA | Network first + botón de actualización | Aceptado |
| Hosting | pixeldunk.netlify.app | Indicado por el propietario |
| Alcance v0.1.0 | Estructura, documentación, PWA y pantalla de inicio | Primer entregable |
| Partido | Empieza en 3 contra 3 | Indicado por el propietario |

## Pendiente

- Validar el diseño visual elegido contra designmd.ai. No se pudo abrir la web directamente durante la primera sesión.
- Probar los umbrales táctiles (toque corto/largo, 250 ms propuestos) en un móvil real.
- Implementar la simulación del partido (v0.2.0 en adelante).

## Notas de sesión

- El botón de actualización muestra un aviso mínimo cuando no hay versión nueva. Hay que sustituirlo por un icono en la siguiente versión, según la preferencia de menos texto.
- La caché del service worker va versionada en `public/sw.js`. Al subir versión, actualizar también la constante `CACHE`.

## Actualización 0.2.0

| Tema | Decisión | Motivo |
|---|---|---|
| Diseño | BounceBox (designmd.ai/chef/bouncebox) | Elegido por el propietario. Riesgo: público objetivo infantil |
| Partido | 3 contra 3, reloj de 2 min por cuarto fijo | Alcance acordado. Configurable en 0.3.0 |
| Tiro | Barra oscilante 0→1→0 con zonas fijas | Evita azar puro; la habilidad está en soltar en la zona |
| Probabilidades | Verde 90 %, amarilla 50 %, roja 5 % | Valores iniciales, pendientes de calibrar con pruebas |
| Robo | 40 % si hay defensor a menos de 40 px del portador | Valor inicial |
| Control | Pase: compañero con mejor alineación con el toque | Propuesta aceptada |
| Cancha | Canvas de 320 × 480 escalado; pixel art dibujado en código | Sin assets externos |

### Limitaciones conocidas de 0.2.0
- No hay tests automatizados aún. La lógica de `game/` es pura y está lista para testearse.
- La IA es básica (defensa individual). Hay que comprobar que la partida se lee bien.
- `updatePlayers` no reacciona al balón suelto; los jugadores vuelven a su posición base.
- El botón ⟳ sigue usando `alert` en vez de un icono de estado.
- El bundle de Phaser pesa ~344 kB comprimidos; se puede dividir más adelante.
- No se han probado los umbrales táctiles (250 ms) en un móvil real.

### Pendiente antes de 0.3.0
- Probar en móvil real el toque corto/largo.
- Decidir si el tono de BounceBox se mantiene para el público previsto.

## Actualización 0.3.0

- Bugs corregidos: el equipo visitante no atacaba (portadores sin decisiones, atacantes sin destino real). Ver CHANGELOG.
- Nueva lógica: `game/actions.ts` (pase, tiro, robo, decisiones IA), `game/ai.ts` (movimiento por papel), `game/shot.ts` (zonas dependientes de la distancia).
- Decisión: el tiro de lejos reduce la zona de éxito y el de cerca la amplía (factor 1.6 a 0.6, entre 60 y 300 px).
- Decisión: la configuración de cuartos (1, 2, 5, 12 min; 2 o 4 cuartos; prórroga) pasa a 0.4.0 porque la jugabilidad necesitaba corregirse primero.
- Limitación: los parámetros de `AI` y `SHOT` en `core/constants.ts` no están calibrados con partidas reales.
- Limitación: el movimiento se valida solo con compilación. Falta una prueba de partido completo.

## Actualización 0.4.0

- Decisión: la zona verde es canasta segura (probabilidad 1).
- Decisión: un tiro desde fuera de la línea de 118 px vale 3 puntos. Propuesto por mí, pendiente de confirmar.
- Decisión: la prórroga dura lo mismo que un cuarto (propuesta, pendiente de confirmar).
- Decisión: los defensores vuelven a su zona de 150 px antes de marcar; si están fuera, van al punto de defensa a 110 px del aro.
- Decisión: la IA roba con probabilidad 0,35 por segundo cuando hay contacto con el portador del usuario.
- Limitación: el balón en vuelo al final de un cuarto se resuelve antes del descanso, así que una canasta sobre la bocina cuenta para ese cuarto.
- Limitación: no hay persistencia entre partidas; la configuración vive en memoria mientras la app esté abierta.

## Actualización 0.5.0

- Decisión: sprites en SVG editables en `public/assets/sprites/`, referenciados desde `src/render/assets.ts`. Son placeholders hasta que el propietario añada los suyos.
- Decisión: los números de los jugadores se añadirán después, por el propietario.
- Decisión: el saque inicial usa la barra en versión de centro (factor 1), verde gana, amarilla 50 %, roja pierde.
- Decisión: tras canasta sacan desde detrás del aro encajado, con 1 s de bloqueo para la IA.
- Decisión: el color exterior del campo está en `court.svg` y se cambiará cuando el propietario lo indique.
- Limitación: los jugadores del equipo del usuario también se mueven solos. Solo el portador responde a toques.
- Limitación: no hay estadísticas ni ajuste de dificultad. Pendiente para 0.6.0.
- Limitación: el rebote contra la IA y el contra el usuario se resuelven con la misma probabilidad (aleatoria).
- Limitación: los sprites no se han visto en pantalla. La build compila, pero el aspecto real hay que comprobarlo en navegador.

## Actualización 0.5.1

- Decisión: la zona verde se calcula por distancia. 25 % de la barra a 60 px del aro, 0 % a 212 px (medio campo). La amarilla es la verde más 8 % a cada lado.
- Decisión: el saque inicial usa una distancia de referencia de 136 px, lo que da una verde de 12,5 %.
- Confirmado por el propietario: tras canasta saca el equipo que recibió, desde detrás del aro. El que anotó pasa a defender.
- Decisión: el rebote no tiene ventaja por posición ni por altura. Lo coge el primero que llega.

## Actualización 0.6.0

- Decisión: las camisetas sustituyen a los sprites de jugador. El número se dibuja en el centro.
- Decisión: el balón va en el centro de la camiseta del portador.
- Decisión: el local usa `association`. El visitante elige `icon` o `statement`.
- Decisión: el campo del partido es el `court.png` del equipo local.
- Decisión: los PNG son placeholders generados por `tools/generate-team-assets.mjs`. Se sustituyen por los del propietario con el mismo nombre.
- Pendiente de validar: el aspecto real en navegador y móvil. No se ha podido ejecutar el juego en un navegador en este entorno.
- Pendiente: ajuste de dificultad y calibración (planificado para 0.7.0).

## Actualización 0.7.0

- Decisión: el saque inicial se resuelve con un toque (no mantenido) según la posición de la flecha. Zona verde: 40 % a 60 % de la barra. Ciclo de 1,2 s.
- Decisión: tu equipo es siempre "home" en el motor; el rival, "away". Esto no cambia quién controla el juego.
- Decisión: el campo mostrado es el del equipo elegido por el jugador (lado "home").
- Decisión: los nombres de los equipos salen de `team.json` dentro de cada carpeta. El índice se genera antes de cada dev o build.
- Pendiente: el saque inicial no tiene versión para "perder el balón" distinta de "ganarlo". Ahora ambos equipos reciben pase directo al jugador central.

## Actualización 0.7.0

- Decisión: el saque inicial se resuelve con un toque según la posición de la flecha. Zona verde: 40 % a 60 % de la barra. Ciclo de 1,2 s.
- Decisión: tu equipo es siempre "home" en el motor; el rival, "away".
- Decisión: el campo mostrado es el del equipo elegido por el jugador.
- Decisión: los nombres de los equipos salen de `team.json` dentro de cada carpeta. El índice se genera antes de cada dev o build.
- Pendiente: en el saque, el equipo que pierde no tiene animación propia; el balón va al jugador central del equipo que gana.

## Actualización 0.7.1

- Decisión: el jugador que controla el usuario no se mueve con el balón. Antes se movía solo hacia el aro y eso rompía los tiros de triple.
- Decisión: tras canasta hay 1 s de pausa (lock) en la que nadie se mueve ni decide. Se muestra "+2" o "+3" sobre el aro.
- Decisión: el saque de fondo se hace desde la línea de fondo. El sacador queda fijo hasta soltar el balón (`inboundFrom`).
- Decisión: la defensa usa carriles en x = 100 (dorsal 1), 160 (dorsal 2) y 220 (dorsal 3). Cada defensor avanza hacia la pelota según la profundidad del portador.
- Limitación: la defensa por carriles no tiene ayudas entre defensores; un atacante que cruce el carril puede quedar libre.

## Actualización 0.8.0

- Decisión: durante el lock de saque de fondo los jugadores se colocan, pero no hay decisiones de IA ni robos.
- Decisión: el compañero más cercano al sacador se coloca a 45 px de él; el otro, en el centro del campo. El equipo que defiende vuelve a su carril.
- Decisión: la ayuda entre defensores es un desplazamiento de hasta 60 px hacia el portador. La separación mínima es 34 px.
- Pendiente: la calibración de dificultad pasa a 0.9.0.

## Actualización 0.9.0

- Decisión: se añaden los 30 equipos NBA con nombres oficiales y colores aproximados, sin logos ni escudos.
- Decisión: los equipos aparecen en un desplegable en lugar de botones.
- Pendiente: los nombres de equipo son marcas registradas. Antes de publicar, revisar el uso con un abogado.
- Pendiente: la calibración de dificultad pasa a 0.10.0.

## Actualización 0.9.1

- Decisión: la camiseta sale de la plantilla SVG en tres equipaciones. association: cuerpo blanco, acento del equipo. icon: cuerpo del equipo, acentos blancos. statement: cuerpo negro, acento del equipo.
- Decisión: los equipos de ejemplo se eliminan. Solo quedan los de la NBA.
- Cómo regenerar: `npm install` y `node tools/generate-team-assets.mjs`.

## Actualización 0.10.0

- Decisión: los Lakers usan blanco, amarillo `#FDB927` y morado `#552583` en sus tres equipaciones.
- Decisión: cada nuevo inicio de configuración elige dos equipos distintos al azar; el usuario puede cambiarlos en una modal con cuadrícula de camisetas icon y nombres.
- Decisión: el portador avanza hacia la canasta y se detiene durante el tiro.
- Corrección: el movimiento llega a las posiciones sin sobrepasarlas; los pases buscan al compañero libre más cercano y la IA evita devolver inmediatamente el balón al pasador.

## Actualización 0.11.0

- Decisión: el portador queda inmóvil desde que empieza la carga del tiro hasta que termina el lanzamiento.
- Decisión: el HUD usa un marcador estilo estadio con nombres de los equipos, puntuaciones iluminadas, reloj central y periodo.

## Actualización 0.12.0

- Decisión: el partido usa una rejilla invisible de 5 × 8 y turnos. Deslizar mueve una casilla en 8 direcciones; tocar un compañero pasa; toque largo tira.
- Decisión: en defensa se mueve el defensor más cercano; tocar al portador desde una casilla adyacente intenta robar (40 %).
- Decisión: tras cada acción, la formación se recoloca y la IA responde con una acción táctica.
- Decisión: cada turno da 5 s para decidir y cada posesión dura 24 s reales, hasta el tiro o cambio de balón.
- Decisión: la flecha de saque rebota entre los extremos.
- Corrección 0.12.1: si falla un robo, avanza una casilla el portador rival; todos se recolocan salvo el defensor que intentó robar.

## Actualización 0.13.0

- Decisión: la interpolación visual vive en `src/render/motion.ts` (`MatchAnimator`) sin modificar la lógica pura de `src/game/`.
- Jugadores: transición `easeOutCubic` de 200 ms entre casillas con un salto sutil de 3 px.
- Balón: arco parabólico con escala y sombra en pases y tiros; transición suave de 160 ms en cambios de portador sin vuelo (robos, rebotes, saque de fondo o expiración de posesión).
- En cambio de cuarto o reinicio se hace `snap` inmediato a las posiciones iniciales.

## Actualización 0.14.0

- Decisión: un tiro fallado deja el balón suelto en una casilla libre cercana al aro, desviada según el ángulo del tiro.
- Decisión: en cada turno, el usuario y la IA mueven una casilla a su jugador más cercano hacia el balón; quien entra en su casilla lo recoge.
- El reloj de posesión queda pausado durante el balón suelto y vuelve a 24 s cuando se recoge.

## Actualización 0.22.0

- Decisión: la pantalla inicial ofrece partido rápido o temporada.
- Decisión: una temporada activa por dispositivo, guardada automáticamente en `localStorage`.
- Decisión: cada equipo juega 10 partidos contra rivales de su conferencia; el resto de resultados se simula.
- Decisión: los 8 mejores de cada conferencia entran en playoffs de eliminación directa y los campeones disputan una final NBA.
- Limitación: el progreso de partido en curso no se persiste; solo se guarda al completar cada encuentro.

## Actualización 0.23.0

- Decisión: los iconos de acciones y controles son SVG inline definidos en `src/ui/icons.ts`.

## Actualización 0.24.0

- Decisión: la franquicia de temporada se elige desde una modal con grid de camisetas.
- Decisión: la localía de cada partido de temporada respeta el calendario; la equipación elegida se usa tanto de local como de visitante.

## Actualización 0.25.0

- Decisión: con temporada guardada, el inicio ofrece continuar o empezar otra.
- Decisión: confirmar el reemplazo de temporada usa un `<dialog>` propio, no `window.confirm`.

## Actualización 0.26.0

- Decisión: antes del partido se muestra una pantalla de previa con los dos equipos y selección de equipación para cada uno.
- Decisión: el equipo local y visitante se etiquetan explícitamente; en temporada se respeta la localía del calendario.

## Actualización 0.27.0

- Decisión: el fallo de robo intercambia posiciones solo si el defensor ocupa la casilla de avance del portador; en otro caso el atacante avanza y el defensor queda atrás.
- Decisión: un defensor adyacente puede taponar un tiro con 30 % de probabilidad; el balón queda suelto y se disputa el rebote.
- Decisión: robos y tapones muestran avisos flotantes «¡ROBO!» y «¡TAPÓN!» sin alterar el marcador.

## Actualización 0.28.0

- Decisión: un defensor puede interceptar un pase o taponar un tiro si está en la trayectoria o puede alcanzar una casilla de ella durante el vuelo.

## Actualización 0.28.1

- Corrección: el equipo defensivo conserva la posición del deslizamiento durante la respuesta inmediata de la IA.
- Corrección: el canvas bloquea gestos nativos del navegador durante el juego y recibe liberación del puntero fuera del canvas.

## Actualización 0.28.2

- Decisión: el modelo tipado separa vuelos de pase y de tiro; solo los tiros admiten tapón, las intercepciones de pase son robos.

## Actualización 0.28.3

- Corrección: el pase que sigue al salto inicial se marca como no interceptable.

## Actualización 0.33.0

- Decisión: la camiseta de la equipación activa se muestra dentro del botón con el nombre del equipo en la configuración de temporada.
- Decisión: las secciones de la configuración de temporada mantienen 24 px de separación.

## Actualización 0.34.0

- Decisión: las tres equipaciones se muestran dentro del control visual del equipo, junto al nombre, y cada una sigue siendo seleccionable.

## Actualización 0.34.1

- Corrección: las tres camisetas quedan a la izquierda del nombre, sin círculos ni camiseta duplicada.

## Actualización 0.34.2

- Decisión: en la previa de cada partido de temporada el local empieza con equipación association y el visitante con icon; se pueden cambiar antes del partido.

## Actualización 0.34.3

- Decisión: en la previa del partido, el nombre del equipo reemplaza las etiquetas visibles de local/visitante; se muestra en negro, sobre blanco y con mayor tamaño.
