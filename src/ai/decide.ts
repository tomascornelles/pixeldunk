/**
 * PixelDunk — IA de baloncesto: decisión de intenciones.
 *
 * Lee un MatchSnapshot inmutable e intenta generar Intent[] para los 9
 * jugadores no controlados por el usuario (4 compañeros + 5 rivales).
 * No escribe posiciones ni modifica física: solo emite intenciones.
 *
 * Comportamiento:
 *  - Ofensa (equipo con posesión): portador tira si está cerca del aro,
 *    pasa a compañero mejor situado, o se mueve hacia el aro.
 *    Los compañeros se espacian, cortan y uno puede poner pantalla.
 *  - Defensa (equipo rival con posesión): defender al atacante más cercano,
 *    intentar robo, tapar si se está cerca del tirador.
 *  - Balón suelto: todos persiguen el rebote.
 *
 * La dificultad modifica DECISIONES (frecuencia, precisión, agresividad),
 * no atributos. El rng se usa solo para decisiones plausibles (nunca
 * movimiento sin propósito).
 *
 * Responsable: agente `basketball-ai`.
 */

import type { MatchSnapshot, Intent, PlayerState, Difficulty } from '../engine/types';
import { getParams, shouldDecide } from './difficulty';

// ---------------------------------------------------------------------------
// Constantes de geometría estimada de la pista
//
// El MatchSnapshot no incluye CourtGeometry (se añadirá en Fase 2 con el
// agente gameplay). Usamos posiciones estimadas para calcular distancias
// relativas y dirección de ataque. Estas constantes deben coincidir con la
// geometría real cuando el motor esté integrado.
// ---------------------------------------------------------------------------

const COURT_WIDTH = 100;
const COURT_HEIGHT = 50;
const HOOP_Y = COURT_HEIGHT / 2;

/** Umbral de distancia (unidades lógicas) para considerar tiro cerca del aro. */
const SHOOT_DISTANCE_THRESHOLD = 25;
/** Umbral de distancia para considerar tapón (cerca del tirador). */
const BLOCK_DISTANCE_THRESHOLD = 15;

/**
 * Devuelve el aro que ataca un equipo (el aro rival, lado opuesto).
 */
function getAttackHoop(teamId: string): { x: number; y: number } {
  return teamId === 'home'
    ? { x: COURT_WIDTH, y: HOOP_Y } // Home ataca hacia el aro away (este)
    : { x: 0, y: HOOP_Y };          // Away ataca hacia el aro home (oeste)
}

// ---------------------------------------------------------------------------
// Utilidades de geometría y búsqueda
// ---------------------------------------------------------------------------

function distance(a: { x: number; y: number }, b: { x: number; y: number }): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function findPlayer(players: readonly PlayerState[], id: string): PlayerState | undefined {
  return players.find(p => p.id === id);
}

function nearestOpponent(
  player: PlayerState,
  allPlayers: readonly PlayerState[],
): PlayerState | undefined {
  let nearest: PlayerState | undefined;
  let minDist = Infinity;
  for (const opp of allPlayers) {
    if (opp.teamId === player.teamId || opp.id === player.id) continue;
    const d = distance(player.position, opp.position);
    if (d < minDist) {
      minDist = d;
      nearest = opp;
    }
  }
  return nearest;
}

// ---------------------------------------------------------------------------
// Función principal
// ---------------------------------------------------------------------------

export function decideIntents(
  snapshot: MatchSnapshot,
  difficulty: Difficulty,
  rng: () => number,
): Intent[] {
  const params = getParams(difficulty);

  // Porta de tiempo: easy decide menos seguido (reacción lenta).
  if (!shouldDecide(snapshot.sequence, difficulty)) {
    return [];
  }

  const controlledId = snapshot.controlledPlayerId;
  const ball = snapshot.ball;
  const allPlayers = snapshot.players;

  // Solo jugadores NO controlados por el usuario.
  const aiPlayers = allPlayers.filter(p => p.id !== controlledId && !p.isUserControlled);

  const intents: Intent[] = [];

  // Balón suelto: todos los jugadores persiguen el rebote.
  if (ball.state === 'loose' || ball.ownerId === null) {
    for (const player of aiPlayers) {
      intents.push({ type: 'REBOUND', playerId: player.id });
    }
    return intents;
  }

  const possessionTeamId = snapshot.possessionTeamId;
  const ballHandlerId = ball.ownerId;
  const ballHandler = ballHandlerId ? findPlayer(allPlayers, ballHandlerId) : undefined;

  for (const player of aiPlayers) {
    const isOnOffense = possessionTeamId !== null && player.teamId === possessionTeamId;

    if (isOnOffense) {
      // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
      // OFENSA: el equipo del jugador tiene el balón
      // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

      if (ballHandler && player.id === ballHandler.id) {
        // Portador del balón: decidir tirar, pasar o avanzar.
        const hoop = getAttackHoop(player.teamId);
        const distToHoop = distance(player.position, hoop);

        // ¿Tirar? Cerca del aro y con suficiente precisión.
        const shootProb =
          params.shootAccuracyFactor * (player.attributes.shooting / 100);
        const shouldShoot =
          distToHoop < SHOOT_DISTANCE_THRESHOLD && rng() < shootProb;

        if (shouldShoot) {
          intents.push({ type: 'SHOOT_AT', playerId: player.id, target: hoop });
        } else {
          // Buscar el mejor receptor de pase entre compañeros.
          let bestTarget: PlayerState | undefined;
          let bestScore = -Infinity;

          for (const teammate of allPlayers) {
            if (teammate.id === player.id || teammate.teamId !== player.teamId) continue;
            if (teammate.id === controlledId || teammate.isUserControlled) continue;

            const dToHoop = distance(teammate.position, hoop);
            const dToPasser = distance(teammate.position, player.position);
            // Mejor si está más cerca del aro y el pase es razonablemente corto.
            const score = -dToHoop + dToPasser * 0.3;
            if (score > bestScore) {
              bestScore = score;
              bestTarget = teammate;
            }
          }

          const passProb =
            params.passAccuracyFactor * (player.attributes.passing / 100);

          if (bestTarget && rng() < passProb) {
            intents.push({
              type: 'PASS_TO',
              passerId: player.id,
              targetId: bestTarget.id,
            });
          } else {
            // Penetrar hacia el aro.
            intents.push({ type: 'MOVE_TO', playerId: player.id, target: hoop });
          }
        }
      } else {
        // Compañero sin balón: espaciar, cortar o poner pantalla.
        const hoop = getAttackHoop(player.teamId);

        const screenProb = 0.25 * params.aggression;
        const cutProb = 0.35 * params.aggression;
        const r = rng();

        if (r < screenProb && ballHandler) {
          // Poner pantalla al portador del balón.
          intents.push({
            type: 'SCREEN',
            playerId: player.id,
            targetPlayerId: ballHandler.id,
          });
        } else if (r < screenProb + cutProb) {
          // Cortar hacia el aro.
          intents.push({ type: 'CUT', playerId: player.id, target: hoop });
        } else {
          // Espaciamiento: moverse hacia una posición de perímetro abierta.
          // Pequeño desplazamiento relativo para evitar aglomeraciones.
          const spacingTarget: { x: number; y: number } = {
            x: player.position.x + (rng() - 0.5) * 12,
            y: player.position.y + (rng() - 0.5) * 12,
          };
          intents.push({ type: 'MOVE_TO', playerId: player.id, target: spacingTarget });
        }
      }
    } else {
      // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
      // DEFENSA: el rival tiene el balón
      // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

      // Defender al atacante más cercano.
      const nearestOpp = nearestOpponent(player, allPlayers);
      if (nearestOpp) {
        intents.push({
          type: 'DEFEND',
          playerId: player.id,
          targetPlayerId: nearestOpp.id,
        });
      }

      // Intento de robo (STEAL) con probabilidad basada en dificultad y defensa.
      if (ballHandler) {
        const stealProb = params.stealChance * (player.attributes.defense / 100);
        if (rng() < stealProb) {
          intents.push({
            type: 'STEAL',
            playerId: player.id,
            targetPlayerId: ballHandler.id,
          });
        }
      }

      // Tapón (BLOCK) si el balón está en vuelo y estamos cerca del tirador.
      if (ball.state === 'shot' && ballHandler) {
        if (
          distance(player.position, ballHandler.position) < BLOCK_DISTANCE_THRESHOLD
        ) {
          const blockProb = params.blockChance * (player.attributes.defense / 100);
          if (rng() < blockProb) {
            intents.push({
              type: 'BLOCK',
              playerId: player.id,
              targetPlayerId: ballHandler.id,
            });
          }
        }
      }
    }
  }

  return intents;
}
