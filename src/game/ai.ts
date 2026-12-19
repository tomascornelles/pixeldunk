import { AI, RULES } from "../core/constants";
import { GRID, cellAt, cellCenter, cellDistance, sign, stepCell, type Cell } from "../core/grid";
import { clamp } from "../core/geometry";
import { startShot, passTo } from "./actions";
import { recordPlayEvent, type MatchState, type Player, type TeamId } from "./model";
import { attackBasket, opponentOf, playersOf } from "./queries";

const DIRECTIONS = [
  [-1, -1], [0, -1], [1, -1],
  [-1, 0],              [1, 0],
  [-1, 1],  [0, 1], [1, 1],
] as const;

const LANE_COLUMNS = [1, 2, 3];

/** Un movimiento táctico equivale siempre a una casilla, diagonal incluida. */
export function movePlayerOneCell(state: MatchState, player: Player, dc: number, dr: number): boolean {
  if (Math.abs(dc) > 1 || Math.abs(dr) > 1 || (dc === 0 && dr === 0)) return false;
  const next = stepCell(cellAt(player.pos), dc, dr);
  if (!next || isOccupied(state, next, player.id)) return false;
  player.pos = cellCenter(next);
  if (state.ball.holder === player.id) state.ball.pos = { ...player.pos };
  return true;
}

/** En defensa, desplaza al equipo y resuelve el choque con el portador como intento de robo. */
export function moveTeamOneCell(
  state: MatchState,
  team: Player["team"],
  dc: number,
  dr: number,
  rng: () => number = Math.random,
): boolean {
  if (Math.abs(dc) > 1 || Math.abs(dr) > 1 || (dc === 0 && dr === 0)) return false;
  const teamPlayers = playersOf(state, team);
  const holder = state.ball.holder === null ? null : state.players[state.ball.holder];
  if (!holder || holder.team === team || state.ball.flight) return false;

  const intendedMoves = teamPlayers.flatMap((player) => {
    const cell = stepCell(cellAt(player.pos), dc, dr);
    return cell ? [{ player, from: cellAt(player.pos), cell }] : [];
  });
  const holderCell = cellAt(holder.pos);
  const collision = intendedMoves.find(({ cell }) =>
    cell.col === holderCell.col && cell.row === holderCell.row,
  );
  const collisionOnPath = collision !== undefined && isNextAttackCell(state, holder, collision.from);
  const planned = intendedMoves.filter(({ player, cell }) => {
    if (state.players.some((other) => other.team !== team && other.id !== holder.id
      && cellAt(other.pos).col === cell.col && cellAt(other.pos).row === cell.row)) return false;
    if (collision && player.id === collision.player.id && !collisionOnPath) return false;
    return !collision || player.id === collision.player.id
      || cell.col !== collision.from.col || cell.row !== collision.from.row;
  });

  // A move into a teammate's cell is valid only when that teammate also moves.
  let changed = true;
  while (changed) {
    changed = false;
    for (const move of [...planned]) {
      const blocksMove = teamPlayers.some((other) =>
        other.id !== move.player.id
        && cellAt(other.pos).col === move.cell.col
        && cellAt(other.pos).row === move.cell.row
        && !planned.some((candidate) => candidate.player.id === other.id),
      );
      if (blocksMove) {
        planned.splice(planned.indexOf(move), 1);
        changed = true;
      }
    }
  }
  if (planned.length === 0 && !(collision && !collisionOnPath)) return false;

  for (const { player, cell } of planned) player.pos = cellCenter(cell);

  const winningSteal = collisionOnPath && collision !== undefined && planned.some((move) => move.player.id === collision.player.id)
    && rng() < RULES.stealChance;
  if (collisionOnPath && collision && planned.some((move) => move.player.id === collision.player.id)) {
    // Intercambian casillas solo si el defensor corta el avance hacia canasta.
    holder.pos = cellCenter(collision.from);
    state.ball.pos = { ...(winningSteal ? collision.player.pos : holder.pos) };
    if (winningSteal) {
      state.ball.holder = collision.player.id;
      state.ball.lastPasser = null;
      state.possessionTeam = team;
      state.shotClockSeconds = RULES.possessionSeconds;
      recordPlayEvent(state, "steal", team, collision.player.pos);
    }
  } else if (collision && !collisionOnPath) {
    // El atacante continúa si el defensor no estaba delante; el defensor se queda atrás.
    moveOneStepToward(state, holder, cellAt(attackBasket(holder.team, state.period)));
  }
  return true;
}

/**
 * Respuesta de un turno de la IA:
 * - con balón propio, avanza, pasa bajo presión o tira cerca del aro;
 * - defendiendo, intenta robar si está adyacente y recoloca las líneas de pase.
 */
export function resolveAiTurn(
  state: MatchState,
  rng: () => number,
  userActorId: number | null = null,
  preserveDefense = false,
): void {
  const holderId = state.ball.holder;
  if (state.ball.flight || state.phase !== "playing") return;
  if (holderId === null) {
    moveClosestPlayerTowardBall(state, opponentOf(state.userTeam));
    return;
  }
  const holder = state.players[holderId];

  if (holder.team === state.userTeam) {
    if (trySteal(state, holder, rng)) {
      const newHolder = state.players[state.ball.holder!];
      moveFormation(state, newHolder, new Set([userActorId, newHolder.id]));
      return;
    }
    moveFormation(state, holder, new Set([userActorId, holder.id]));
    return;
  }

  const holderCell = cellAt(holder.pos);
  const hoopCell = cellAt(attackBasket(holder.team, state.period));
  const defenders = playersOf(state, opponentOf(holder.team));
  const nearestDefender = nearestByCell(defenders, holderCell);
  const pressured = nearestDefender !== undefined
    && cellDistance(cellAt(nearestDefender.pos), holderCell) <= 1;
  const openMate = findOpenTeammate(state, holder);
  const closeToHoop = cellDistance(holderCell, hoopCell) <= 3;
  const moveDirection = directionTowardHoop(holderCell, hoopCell);
  const canAdvance = canMoveInto(state, holder, moveDirection[0], moveDirection[1]);

  let receiverId: number | null = null;
  if (closeToHoop && (!pressured || rng() < 0.55)) {
    startShot(state, clamp(AI.skillCenter + (rng() - 0.5) * AI.skillSpread, 0, 1), rng);
  } else if (openMate && ((pressured && rng() < 0.7) || !canAdvance)) {
    receiverId = openMate.id;
    passTo(state, openMate.id);
  } else if (!movePlayerOneCell(state, holder, moveDirection[0], moveDirection[1]) && openMate) {
    receiverId = openMate.id;
    passTo(state, openMate.id);
  }

  moveFormation(state, holder, new Set([userActorId, holder.id, receiverId]), preserveDefense);
}

/** Mueve al jugador propio más cercano una casilla hacia el balón suelto y lo recoge al llegar. */
export function moveClosestPlayerTowardBall(state: MatchState, team: TeamId): boolean {
  if (state.ball.holder !== null || state.ball.flight || state.phase !== "playing") return false;
  const player = nearestByCell(playersOf(state, team), cellAt(state.ball.pos));
  if (!player) return false;

  const target = cellAt(state.ball.pos);
  if (cellDistance(cellAt(player.pos), target) === 0) {
    collectLooseBall(state, player);
    return true;
  }

  if (!moveOneStepToward(state, player, target)) return false;
  if (cellDistance(cellAt(player.pos), target) === 0) collectLooseBall(state, player);
  return true;
}

function collectLooseBall(state: MatchState, player: Player): void {
  state.ball.holder = player.id;
  state.ball.pos = { ...player.pos };
  state.ball.lastPasser = null;
  setPossession(state, player.team);
  state.decisionSeconds = RULES.decisionSeconds;
}

/** Si falla un robo, la ofensiva avanza una casilla y el resto acompaña, salvo el defensor que falló. */
export function resolveFailedSteal(state: MatchState, defenderId: number): void {
  const holderId = state.ball.holder;
  if (holderId === null || state.ball.flight) return;
  const holder = state.players[holderId];
  if (holder.team === state.userTeam) return;
  const defender = state.players[defenderId];
  const oldHolderPos = { ...holder.pos };
  if (isNextAttackCell(state, holder, cellAt(defender.pos))) {
    holder.pos = { ...defender.pos };
    defender.pos = oldHolderPos;
    state.ball.pos = { ...holder.pos };
  } else {
    moveOneStepToward(state, holder, cellAt(attackBasket(holder.team, state.period)));
  }
  moveFormation(state, holder, new Set([defenderId, holder.id]));
}

/** Los compañeros ocupan carriles y los defensores se compactan hacia balón y receptores. */
export function moveFormation(
  state: MatchState,
  holder: Player,
  excludedIds: ReadonlySet<number | null>,
  preserveDefense = false,
): void {
  const holderCell = cellAt(holder.pos);
  const offense = playersOf(state, holder.team);
  const defense = playersOf(state, opponentOf(holder.team));
  const hoop = cellAt(attackBasket(holder.team, state.period));
  const forward = sign(hoop.row - holderCell.row);

  for (const mate of offense) {
    if (mate.id === holder.id || excludedIds.has(mate.id)) continue;
    const side = mate.number < holder.number ? -1 : 1;
    const depth = Math.abs(mate.number - holder.number) > 1 ? 2 : 1;
    const target = {
      col: clamp(holderCell.col + side, 0, GRID.columns - 1),
      row: clamp(holderCell.row + forward * depth, 0, GRID.rows - 1),
    };
    moveOneStepToward(state, mate, target);
  }

  if (preserveDefense) return;
  const closest = nearestByCell(defense, holderCell);
  for (const defender of defense) {
    if (excludedIds.has(defender.id)) continue;
    const defenderCell = cellAt(defender.pos);
    let target: Cell;
    if (defender.id === closest?.id) {
      const dc = sign(defenderCell.col - holderCell.col) || (defender.number === 1 ? -1 : 1);
      const dr = sign(defenderCell.row - holderCell.row);
      target = {
        col: clamp(holderCell.col + dc, 0, GRID.columns - 1),
        row: clamp(holderCell.row + dr, 0, GRID.rows - 1),
      };
    } else {
      const ownHoop = cellAt(attackBasket(defender.team, state.period));
      const towardHoop = sign(ownHoop.row - holderCell.row);
      const lane = LANE_COLUMNS[defender.number - 1] ?? 2;
      const shift = clamp(holderCell.col - 2, -1, 1);
      target = {
        col: clamp(lane + shift, 0, GRID.columns - 1),
        row: clamp(holderCell.row + towardHoop, 0, GRID.rows - 1),
      };
    }
    moveOneStepToward(state, defender, target);
  }
}

function findOpenTeammate(state: MatchState, holder: Player): Player | undefined {
  const defenders = playersOf(state, opponentOf(holder.team));
  const open = playersOf(state, holder.team)
    .filter((player) => player.id !== holder.id && player.id !== state.ball.lastPasser)
    .filter((player) => defenders.every((defender) =>
      cellDistance(cellAt(defender.pos), cellAt(player.pos)) > 1,
    ));
  return nearestByCell(open, cellAt(holder.pos));
}

function trySteal(state: MatchState, holder: Player, rng: () => number): boolean {
  const defenders = playersOf(state, opponentOf(holder.team));
  const nearest = nearestByCell(defenders, cellAt(holder.pos));
  if (!nearest || cellDistance(cellAt(nearest.pos), cellAt(holder.pos)) > 1) return false;
  if (rng() >= RULES.stealChance) return false;
  state.ball.holder = nearest.id;
  state.ball.lastPasser = null;
  state.ball.pos = { ...nearest.pos };
  setPossession(state, nearest.team);
  recordPlayEvent(state, "steal", nearest.team, nearest.pos);
  return true;
}

function setPossession(state: MatchState, team: TeamId): void {
  if (state.possessionTeam === team) return;
  state.possessionTeam = team;
  state.shotClockSeconds = RULES.possessionSeconds;
}

function nearestByCell(players: readonly Player[], cell: Cell): Player | undefined {
  return [...players].sort(
    (a, b) => cellDistance(cellAt(a.pos), cell) - cellDistance(cellAt(b.pos), cell),
  )[0];
}

function directionTowardHoop(from: Cell, to: Cell): readonly [number, number] {
  return [sign(to.col - from.col), sign(to.row - from.row)];
}

function isNextAttackCell(state: MatchState, holder: Player, candidate: Cell): boolean {
  const from = cellAt(holder.pos);
  const [dc, dr] = directionTowardHoop(from, cellAt(attackBasket(holder.team, state.period)));
  const next = stepCell(from, dc, dr);
  return next !== null && next.col === candidate.col && next.row === candidate.row;
}

function canMoveInto(state: MatchState, player: Player, dc: number, dr: number): boolean {
  if (dc === 0 && dr === 0) return false;
  const next = stepCell(cellAt(player.pos), dc, dr);
  return next !== null && !isOccupied(state, next, player.id);
}

function moveOneStepToward(state: MatchState, player: Player, target: Cell): boolean {
  const from = cellAt(player.pos);
  const before = cellDistance(from, target);
  const options = DIRECTIONS
    .flatMap(([dc, dr]) => {
      const cell = stepCell(from, dc, dr);
      return cell && !isOccupied(state, cell, player.id) ? [{ dc, dr, cell }] : [];
    })
    .sort((a, b) => cellDistance(a.cell, target) - cellDistance(b.cell, target));
  const best = options[0];
  if (!best || cellDistance(best.cell, target) >= before) return false;
  return movePlayerOneCell(state, player, best.dc, best.dr);
}

function isOccupied(state: MatchState, cell: Cell, exceptId: number): boolean {
  return state.players.some((player) =>
    player.id !== exceptId
    && cellAt(player.pos).col === cell.col
    && cellAt(player.pos).row === cell.row,
  );
}
