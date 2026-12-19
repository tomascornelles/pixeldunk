# Producto

## Descripción

PixelDunk es un juego de baloncesto en pixel art para móvil y escritorio. Partidos 3 contra 3 vistos desde arriba, con las canastas arriba y abajo de la pantalla. El jugador controla un equipo con toques; el portador avanza hacia la canasta y se detiene al tirar, mientras sus compañeros y los rivales se colocan solos.

## Público

Jugadores casuales que quieren partidas cortas (1 a 12 minutos por cuarto) desde el navegador o instalado en el móvil, sin registro ni descargas pesadas.

## Necesidades

- Entender el control en segundos: un toque pasa, un toque largo tira, un toque en defensa roba.
- Partidas cortas y configurables.
- Funcionar sin instalación nativa y sin conexión tras la primera visita.
- Interfaz con mínimo texto y máximo icono.

## Alcance por versión

| Versión | Contenido |
|---|---|
| 0.1.0 | Estructura, documentación, PWA, pantalla de inicio |
| 0.2.0 | Partido 3 contra 3 con pases, tiro, robo, marcador y pausa |
| 0.3.0 | Configuración de cuartos (2 o 4), duración (1, 2, 5, 12 min) y prórroga |
| 0.4.0 | Ajustes de dificultad de la IA y calibración táctil |
| 0.22.0 | Temporada por conferencia, guardado local, playoffs top 8 y final NBA |
| 0.26.0 | Previa con selección de camisetas para ambos equipos y localía explícita |
| 0.27.0 | Robos según posición, tapones y avisos flotantes de acciones defensivas |
| 0.28.0 | Intercepciones de pases y tiros en trayectoria |
| 0.28.1 | Corrección del deslizamiento en defensa |
| 0.28.2 | Tapones exclusivos al tiro; pases interceptados se registran como robos |
| 0.28.3 | El pase del salto inicial queda protegido de intercepciones |

Las versiones posteriores se decidirán tras probar la jugabilidad.

## Fuera de alcance por ahora

Faltas, reglas de 24 segundos, saques tras canasta, estadísticas, cuentas de usuario, multijugador en línea.

## Riesgos

- La IA puede resultar caótica con 6 jugadores moviéndose solos. Hay que prototipar el movimiento antes de añadir reglas.
- Toque corto y largo pueden confundirse en móvil. Probar en dispositivo real.

## Roadmap actualizado (0.3.0)

| Versión | Contenido |
|---|---|
| 0.3.0 | Corrección de la IA ofensiva, tiro según distancia, defensa por líneas de pase, nuevo aspecto de jugadores |
| 0.4.0 | Configuración de cuartos (1, 2, 5, 12 min), 2 o 4 cuartos, prórroga |
| 0.5.0 | Calibración de probabilidades y dificultad |

## Estado tras 0.4.0

Completadas 0.3.0 y 0.4.0 (cuartos, prórroga, triple). Pendiente: calibración de probabilidades y dificultad (0.5.0).

## Estado tras 0.10.0

Saque inicial con flecha y selección de equipo y equipación antes de cada partido. Al entrar en la configuración aparecen dos equipos NBA distintos elegidos al azar; se pueden cambiar desde una modal con una cuadrícula de camisetas icon y nombres. El portador avanza hacia la canasta y se detiene al tirar. La IA elige al compañero libre más cercano y evita devolver enseguida el balón al pasador.

## Estado tras 0.11.0

Al empezar a cargar un tiro, el portador se detiene y permanece quieto durante el lanzamiento. El marcador muestra los equipos, la puntuación, el reloj y el periodo en un panel estilo estadio.

## Estado tras 0.12.0

El partido se juega por turnos en una rejilla invisible de 5 × 8. El usuario desliza para mover una casilla, toca un compañero para pasar o mantiene para tirar. En defensa mueve al defensor más cercano y puede intentar robar desde una casilla adyacente. Si falla, el portador avanza y el defensor que lo intentó se queda quieto. Hay 5 s para decidir y 24 s reales por posesión; el marcador muestra ambos relojes.

## Estado tras 0.14.0

Los tiros fallados dejan el balón suelto cerca del aro, desviado según el ángulo del tiro. El usuario y la IA se turnan para acercar a su jugador más próximo; quien llega primero recoge el rebote. El reloj de posesión se pausa hasta que se recupera el balón.
