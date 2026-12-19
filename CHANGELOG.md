# Changelog

Formato basado en [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/). Versionado semántico.
## [0.34.4] - 2026-12-19

### Corregido
- Se actualizan las paletas de 76ers, Knicks, Warriors, Jazz, Thunder y Pistons.

## [0.34.3] - 2026-12-19

### Cambiado
- La previa muestra el nombre del equipo en negro y con mayor tamaño en lugar de la etiqueta local/visitante.

## [0.34.2] - 2026-12-19

### Cambiado
- Los partidos de temporada empiezan con asociación para el local e icon para el visitante; ambas camisetas siguen siendo editables antes del partido.

## [0.34.1] - 2026-12-19

### Corregido
- Las tres camisetas quedan a la izquierda del nombre, sin círculos ni camiseta duplicada.

## [0.34.0] - 2026-12-19

### Cambiado
- Las tres opciones de camiseta quedan dentro del control visual del equipo, junto a su nombre.

## [0.33.0] - 2026-12-19

### Cambiado
- La camiseta seleccionada aparece dentro del botón con el nombre del equipo.
- Se establece un espacio de 24 px entre secciones de la configuración de temporada.

## [0.32.0] - 2026-12-19

### Cambiado
- La cuadrícula para elegir equipo muestra camisetas de color.
- Las tres equipaciones aparecen, en tamaño reducido, junto al nombre del equipo; se quita la fila inferior.
- Se añade el título «Configuración de partidos».

## [0.31.0] - 2026-12-19

### Cambiado
- El botón «Jugar partido» queda junto al botón de inicio en la parte inferior del hub de temporada; se elimina el botón «+».
- El botón Atrás del navegador recorre las pantallas anteriores de la app y no cierra la aplicación.

## [0.30.0] - 2026-12-19

### Añadido
- Configuración de duración, cuartos y prórroga al crear una temporada; se conserva con el guardado.
- Camisetas visibles al elegir equipo y como iconos en la clasificación.
- Fondo azul basado en el logo de PixelDunk.

## [0.29.0] - 2026-12-19

### Corregido
- El resultado de los partidos de temporada se guarda con el marcador local/visitante correcto.
- Los equipos cambian de canasta y lado al comenzar cada cuarto.

### Añadido
- La partida de temporada en curso se guarda automáticamente y se puede reanudar tras cerrar la app.

## [0.28.3] - 2026-12-19

### Corregido
- El pase que resuelve el salto inicial no puede interceptarse; los robos aéreos se habilitan tras recibir el balón.

## [0.28.2] - 2026-12-19

### Corregido
- El tipo de vuelo separa los pases de los tiros; solo un tiro puede generar un tapón. Interceptar un pase se registra siempre como robo.

## [0.28.1] - 2026-12-19

### Corregido
- Las defensas conservan el desplazamiento del usuario tras la respuesta inmediata de la IA.
- El lienzo captura los gestos táctiles sin que el navegador los convierta en desplazamiento de página; se procesa también la liberación fuera del campo.

## [0.28.0] - 2026-12-19

### Añadido
- Los defensores pueden interceptar pases o tiros si ya ocupan la trayectoria o alcanzan una casilla de ella durante el vuelo.

## [0.27.0] - 2026-12-19

### Añadido
- Posibilidad de tapón cuando un defensor está junto al lanzador; el balón queda suelto para disputar el rebote.
- Avisos flotantes «¡Robo!» y «¡Tapón!» para las acciones defensivas.

### Cambiado
- En un intento de robo, atacante y defensor solo intercambian casillas si el defensor corta su avance; si no, el atacante progresa y el defensor queda atrás.

## [0.26.0] - 2026-12-19

### Añadido
- Pantalla previa al partido para revisar los equipos y elegir la camiseta de cada uno.
- Indicadores visibles de local y visitante, también en partidos de temporada.

## [0.25.0] - 2026-12-19

### Cambiado
- La pantalla inicial ofrece continuar la temporada guardada o empezar una nueva.

### Corregido
- La confirmación de reemplazo de temporada usa un modal accesible en lugar del diálogo nativo del navegador.

## [0.24.0] - 2026-12-19

### Cambiado
- El equipo de temporada se elige en una modal con cuadrícula de camisetas, como en el modo partido.
- En temporada, la localía sigue el calendario; la equipación elegida acompaña al equipo local o visitante.

## [0.23.0] - 2026-12-19

### Cambiado
- Los controles y acciones de la interfaz usan iconos SVG inline en lugar de glifos y emojis.

## [0.22.0] - 2026-12-19

### Añadido
- Elección inicial entre partido rápido y temporada.
- Temporada local con 10 partidos por equipo dentro de su conferencia, calendario simulado para el resto y guardado automático.
- Playoffs de eliminación directa para los 8 mejores de cada conferencia y final NBA.

## [0.21.0] - 2026-12-19

### Cambiado
- Reorganizada la configuración: equipaciones junto al nombre de cada equipo y prórroga como toggle junto a los cuartos.
- Actualizados los colores de las equipaciones de Indiana y Denver.

## [0.20.2] - 2026-12-18

### Corregido
- La respuesta inmediata de la IA ya no desplaza la formación defensiva tras una canasta; ambos equipos terminan centrados en el arco de triple opuesto.

## [0.20.1] - 2026-12-18

### Corregido
- Tras encestar, el equipo defensor se recoloca en el arco de triple del aro opuesto al de la canasta.

## [0.20.0] - 2026-12-18

### Cambiado
- Tras encestar, el equipo que pasa a defender ocupa la formación de la imagen: alas abiertas en los lados del arco y dorsal 2 en su centro.
- La configuración permite cambiar a un nuevo par aleatorio de equipos sin repetir el par actual.

## [0.19.0] - 2026-12-18

### Cambiado
- La barra de turno se amplía al ancho del campo y se muestra en su borde inferior.
- Las bandas blancas exteriores al campo usan también el color de acento del equipo local.

## [0.18.0] - 2026-12-18

### Cambiado
- Tras una canasta, la defensa se recoloca en transición: dorsal 2 al centro de la línea de triple; dorsales 1 y 3 una casilla más atrás a cada lado.
- El deslizamiento defensivo mueve al equipo en bloque; si choca con el portador, ambos intercambian casilla y el robo se resuelve con la probabilidad habitual.
- El exterior del campo usa el acento del equipo local.
- El tiempo de turno muestra una barra de progreso decreciente.

## [0.17.0] - 2026-12-18

### Cambiado
- Tras encestar, el equipo anotador se recoloca en tres posiciones de su zona defensiva.
- El desplazamiento de los jugadores termina con un rebote sutil.
- Jugadores y balón proyectan una sombra con su misma silueta, desplazada hacia abajo.

## [0.16.1] - 2026-12-18

### Corregido
- La versión mostrada ahora se toma de `package.json`, evitando que quede desactualizada respecto a la versión publicada.
- Se renueva la caché PWA para forzar la actualización de instalaciones existentes.

## [0.16.0] - 2026-12-18

### Cambiado
- Los avisos de actualización usan un modal accesible en lugar de `alert`.
- El icono de actualización gira mientras busca y se convierte en check cuando la app está al día.
- Los errores de comprobación se muestran en el mismo modal.

## [0.15.0] - 2026-12-18

### Cambiado
- En defensa, deslizar desplaza a los tres jugadores del equipo una casilla en la dirección indicada.
- Tras encestar, el equipo anotador se repliega a la mitad de su propio aro antes del saque de fondo.

## [0.14.0] - 2026-12-18

### Añadido
- Tras un tiro fallado, el balón queda suelto en una casilla libre cerca del aro y desviada según el ángulo del tiro.
- El usuario y la IA compiten por el rebote por turnos: cada lado mueve a su jugador más cercano una casilla hacia el balón; el primero en llegar lo recoge.
- El reloj de posesión se pausa mientras el balón está suelto y se reinicia al recogerlo.
- La barra de tiro se dibuja debajo del jugador en la mitad superior para evitar que la tape el marcador.

## [0.13.0] - 2026-12-18

### Añadido
- Transiciones animadas para cada movimiento de jugador (interpolación suave con pequeño salto entre casillas).
- Animación del balón en pases, tiros (arco parabólico, escala y sombra en la pista), robos, rebotes y saques de fondo.
- El anillo de posesión y la barra de tiro siguen la posición visual del jugador durante la transición.

## [0.12.1] - 2026-12-18

### Corregido
- Si falla un intento de robo, el portador rival avanza una casilla y el resto de jugadores se recoloca; el defensor que intentó robar se queda quieto.

## [0.12.0] - 2026-12-18

### Cambiado
- Gameplay por turnos sobre una rejilla invisible de 5 × 8: deslizar mueve una casilla, tocar a un compañero pasa y mantener tira.
- En defensa se mueve al defensor más cercano; tocar al portador desde una casilla adyacente intenta robar.
- Compañeros y defensores se recolocan tras las acciones; la IA responde por turnos.

### Añadido
- Reloj de decisión de 5 s y reloj de posesión de 24 s visibles en el marcador.
- Flecha del saque inicial con movimiento de rebote de lado a lado.

## [0.11.0] - 2026-12-18

### Añadido
- Marcador estilo estadio, con nombres de equipo, puntuación destacada, reloj central y periodo.

### Corregido
- El portador se detiene al empezar a cargar un tiro y permanece quieto durante el lanzamiento.

## [0.10.0] - 2026-12-18

### Añadido
- Selección de equipos en una modal con cuadrícula de camisetas y nombres.
- Dos equipos aleatorios y distintos al entrar en la configuración de partido.

### Corregido
- Las equipaciones de Los Angeles Lakers usan blanco, amarillo y morado.
- El portador avanza hacia la canasta y se detiene durante el tiro.
- Los jugadores llegan a sus posiciones sin sobrepasarlas ni temblar.
- Los pases favorecen al compañero libre más cercano y evitan devoluciones inmediatas de la IA.

## [0.9.2] - 2026-12-18

### Corregido
- Las equipaciones de Los Angeles Lakers ya usan su paleta morado, amarillo y negro.

## [0.9.1] - 2026-12-18

### Cambiado
- Camisetas generadas a partir de `tools/templates/player.svg`, la plantilla que has subido. Se rasterizan a PNG de 32 × 32 con `sharp`, que pasa a ser devDependency.
- Los PNG de camiseta de todos los equipos salen de la misma plantilla. Cambiar la plantilla y regenerar actualiza todos a la vez.

### Eliminado
- Los equipos de ejemplo "Rojos" y "Azules".
- Los valores por defecto del partido pasan a Los Angeles Lakers (tú) y Boston Celtics (rival).

## [0.9.0] - 2026-12-18

### Añadido
- Los 30 equipos de la NBA en `public/assets/teams/`, con su `team.json`, campo y tres equipaciones cada uno.
- Lista de equipos en `tools/teams.json`. Ahí se cambian nombres y colores, y `node tools/generate-team-assets.mjs` regenera los PNG.
- Los equipos se eligen en un desplegable, para que quepan los 32.

> Los colores son aproximados y no hay escudos ni logotipos. Los nombres son marcas registradas de la NBA.

## [0.8.0] - 2026-12-18

### Añadido
- Animación durante la pausa de saque de fondo: el sacador se queda en la línea de fondo, un compañero se sitúa cerca de él, otro en medio campo, y el equipo que defendió vuelve a su zona.
- Ayuda entre defensores: cada uno se desplaza hacia el portador para apoyar a su compañero.
- Separación entre defensores: no se bloquean ni ocupan el mismo sitio.

## [0.7.1] - 2026-12-18

### Corregido
- El jugador que controlas ya no avanza solo con el balón. Antes se acercaba al aro mientras decidías, lo que hacía que los tiros de fuera de la línea de triple salieran de dentro.
- Al empezar a tirar, el jugador se queda quieto.
- Tras canasta hay una pausa de 1 s con un "+2" o "+3" sobre el aro. Nadie se mueve ni decide durante esa pausa.
- Saque de fondo desde la línea de fondo, detrás del aro encajado. El sacador no se mueve hasta soltar el balón.
- Defensa por carriles: el 1 cubre por la izquierda, el 2 en el centro y el 3 por la derecha. Ya no se amontonan en el centro.

### Cambiado
- El botón de volver al inicio está dentro del menú de pausa. Ya no aparece en la barra superior.

## [0.7.0] - 2026-12-18

### Añadido
- Saque inicial con barra y flecha: la flecha va de izquierda a derecha en bucle. Un toque con la flecha en la zona verde central da el balón a tu equipo; si no, se lo queda el rival.
- Dos jugadores centrales (uno por equipo) rodean el balón al empezar.
- Selección previa de equipo y equipación para tu equipo y para el rival. Las equipaciones son association, icon o statement.
- Lista de equipos leída de `public/assets/teams/`. Cada equipo tiene un `team.json` con su nombre.
- Script `tools/build-team-index.mjs`, que se ejecuta antes de dev y de build y genera `index.json`.

### Cambiado
- La barra de tiro usa una flecha en forma de triángulo.
- Ya no hay equipo local fijo: eliges tu equipo y el rival.
- El campo que se muestra es el del equipo elegido por ti.


## [0.7.0] - 2026-12-18

### Añadido
- Saque inicial con barra y flecha: la flecha va de izquierda a derecha en bucle. Un toque con la flecha en la zona verde central da el balón a tu equipo; si no, se lo queda el rival.
- Dos jugadores centrales (uno por equipo) rodean el balón al empezar.
- Selección previa de equipo y equipación para tu equipo y para el rival. Las equipaciones son association, icon o statement.
- Lista de equipos leída de la carpeta `public/assets/teams/`. Cada equipo tiene un `team.json` con su nombre.
- Script `tools/build-team-index.mjs`, que se ejecuta antes de dev y de build y genera `index.json`.

### Cambiado
- La barra de tiro usa una flecha en forma de triángulo.
- Ya no se decide por equipo local fijo: tú eliges tu equipo y el rival.
- El campo que se muestra es el del equipo elegido por ti.

## [0.6.1] - 2026-12-18

### Añadido
- Logo del juego en la pantalla de inicio (`public/assets/logo.png`).
- Icono de la app: 512, 192 y 180 px para PWA e iOS, y 32 px para favicon.

### Cambiado
- Manifest y color de tema (#16284a) a juego con el icono.

## [0.6.0] - 2026-12-18

### Añadido
- Jugadores como camisetas (PNG) con su número, dibujado por el juego en el centro.
- El balón va en el centro de la camiseta del portador.
- Carpeta `public/assets/teams/` con un subdirectorio por equipo: `court.png`, `association.png`, `icon.png`, `statement.png`.
- El local juega con `association`. El visitante elige `icon` o `statement` en la configuración.
- Generador de placeholders: `tools/generate-team-assets.mjs`. El color exterior del campo se configura ahí.

### Eliminado
- Sprites antiguos del campo y de los jugadores (`court.svg`, `player-*.svg`).

## [0.5.1] - 2026-12-18

### Cambiado
- Rebote: el balón cae suelto y lo coge el primer jugador que llega a su alcance.
- Zona verde: 25 % bajo el aro, 0 % desde medio campo. Amarilla como margen fijo.

## [0.5.0] - 2026-12-18

### Añadido
- Tecla Esc para pausar, sprites SVG, línea de triple de referencia, saque inicial, saque de fondo y lucha por el rebote.

## [0.4.0] - 2026-12-18

### Añadido
- Configuración del partido (minutos, cuartos, prórroga), descanso entre cuartos, triple de 3 puntos, defensa en dos fases, robo de la IA.

## [0.3.0] - 2026-12-18

### Corregido
- El equipo visitante no atacaba.

## [0.2.0] - 2026-12-18

### Añadido
- Partido 3 contra 3 con controles táctiles, barra de tiro, marcador, reloj y pausa.

## [0.1.0] - 2026-12-18

### Añadido
- Estructura del proyecto, pantalla de inicio, PWA instalable y documentación inicial.
