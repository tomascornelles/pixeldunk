/**
 * PixelDunk — Pruebas del motor de simulación (simulation.test.ts).
 *
 * Verifica: creación del partido, inmutabilidad, movimiento, pase, tiro,
 * puntuación 2/3, cronómetro/cuartos, determinismo por semilla y rebotes.
 */

import {
  createMatch,
  step,
  type MatchState,
  type MatchSnapshot,
  type Command,
  type PlayerState,
} from './simulation';

const config = {
  homeTeamId: 'home',
  awayTeamId: 'away',
  courtId: 'court-1',
  quarterLengthSeconds: 2,
  difficulty: 'normal' as const,
  seed: 7,
};

function advance(
  state: MatchState,
  dt: number,
  commands: Command[] = [],
): MatchState {
  const snap = step(state, dt, commands, []);
  return { snapshot: snap, version: state.version + 1 };
}

function controlledPlayer(players: readonly PlayerState[]): PlayerState {
  return players.find((p) => p.isUserControlled)!;
}

describe('createMatch', () => {
  it('genera 10 jugadores, 5 por equipo, uno controlado y balón en posesión local', () => {
    const state = createMatch(config);
    const { players, ball, controlledPlayerId, phase, clockSeconds, quarter } =
      state.snapshot;

    expect(players).toHaveLength(10);
    expect(players.filter((p) => p.teamId === 'home')).toHaveLength(5);
    expect(players.filter((p) => p.teamId === 'away')).toHaveLength(5);
    expect(players.filter((p) => p.isUserControlled)).toHaveLength(1);
    expect(controlledPlayerId).toBe(players[0].id);
    expect(ball.state).toBe('held');
    expect(ball.ownerId).toBe(controlledPlayerId);
    expect(phase).toBe('tipoff');
    expect(quarter).toBe(1);
    expect(clockSeconds).toBe(2);
    expect(state.snapshot.possessionTeamId).toBe('home');
  });
});

describe('step inmutabilidad', () => {
  it('no muta el estado de entrada', () => {
    const state = createMatch(config);
    const before = JSON.parse(JSON.stringify(state));
    const snap = step(state, 1 / 60, [], []);

    expect(state).toEqual(before);
    expect(state.snapshot).not.toBe(snap);
    expect(state.snapshot.players).not.toBe(snap.players);
    expect(state.snapshot.ball).not.toBe(snap.ball);
  });
});

describe('movimiento (MOVE)', () => {
  it('mueve al jugador controlado dentro de los límites de la pista', () => {
    let state = createMatch(config);
    const p = controlledPlayer(state.snapshot.players);
    const startX = p.position.x;

    state = advance(state, 1 / 60, [
      { type: 'MOVE', playerId: p.id, direction: { x: 1, y: 0 } },
    ]);
    const moved = state.snapshot.players.find((x) => x.id === p.id)!;
    expect(moved.position.x).toBeGreaterThan(startX);
    expect(moved.position.x).toBeLessThanOrEqual(280);
    expect(moved.position.y).toBeGreaterThanOrEqual(0);
    expect(moved.position.y).toBeLessThanOrEqual(150);

    state = advance(state, 5, [
      { type: 'MOVE', playerId: p.id, direction: { x: -1, y: 0 } },
    ]);
    const clamped = state.snapshot.players.find((x) => x.id === p.id)!;
    expect(clamped.position.x).toBeGreaterThanOrEqual(0);
    expect(clamped.position.x).toBeLessThanOrEqual(280);
    expect(clamped.position.y).toBeGreaterThanOrEqual(0);
    expect(clamped.position.y).toBeLessThanOrEqual(150);
  });
});

describe('pase (PASS)', () => {
  it('cambia el poseedor del balón al compañero tras suficientes pasos', () => {
    let state = createMatch(config);
    const players = state.snapshot.players;
    const passer = controlledPlayer(players);
    const receiver = players.find(
      (p) => p.teamId === passer.teamId && p.id !== passer.id,
    )!;

    state = advance(state, 1 / 60, [{ type: 'PASS', targetId: receiver.id }]);
    expect(state.snapshot.ball.state).toBe('pass');

    let st = state;
    let completed = false;
    for (let i = 0; i < 60; i++) {
      st = advance(st, 1 / 60, []);
      if (st.snapshot.ball.state === 'held' && st.snapshot.ball.ownerId === receiver.id) {
        completed = true;
        break;
      }
    }
    expect(completed).toBe(true);
    expect(st.snapshot.possessionTeamId).toBe(passer.teamId);
  });
});

describe('tiro y puntuación (SHOOT)', () => {
  it('desde cerca suma 2 puntos (acierto asegurado por tiro cercano)', () => {
    let state = createMatch(config);
    const p = controlledPlayer(state.snapshot.players);

    const players = state.snapshot.players;
    const updated = players.map((x) =>
      x.id === p.id ? { ...x, position: { x: 270, y: 75 } } : x,
    );
    const repoState: MatchState = {
      snapshot: {
        ...state.snapshot,
        players: updated,
        ball: {
          ...state.snapshot.ball,
          ownerId: p.id,
          state: 'held',
          position: { x: 280, y: 75 },
        },
      },
      version: state.version,
    };

    let st = repoState;
    let snap = st.snapshot;
    let scored = false;
    let points = 0;
    for (let i = 0; i < 60; i++) {
      if (i === 0) {
        st = advance(st, 1 / 60, [{ type: 'SHOOT', playerId: p.id }]);
      } else {
        st = advance(st, 1 / 60, []);
      }
      snap = st.snapshot;
      const scoreEvent = snap.events.find((e) => e.type === 'score');
      if (scoreEvent) {
        scored = true;
        points = scoreEvent.points ?? 0;
        break;
      }
    }
    expect(scored).toBe(true);
    expect(points).toBe(2);
    expect(snap.score.home).toBe(2);
  });

  it('desde lejos puede sumar 3 puntos (semilla que asegura acierto)', () => {
    let state = createMatch({ ...config, seed: 42 });
    const p = controlledPlayer(state.snapshot.players);

    const players = state.snapshot.players;
    const updated = players.map((x) =>
      x.id === p.id ? { ...x, position: { x: 140, y: 75 } } : x,
    );
    const repoState: MatchState = {
      snapshot: {
        ...state.snapshot,
        players: updated,
        ball: {
          ...state.snapshot.ball,
          ownerId: p.id,
          state: 'held',
          position: { x: 140, y: 75 },
        },
      },
      version: state.version,
    };

    let st = repoState;
    let snap = st.snapshot;
    let scored = false;
    let points = 0;
    for (let i = 0; i < 80; i++) {
      if (i === 0) {
        st = advance(st, 1 / 60, [{ type: 'SHOOT', playerId: p.id }]);
      } else {
        st = advance(st, 1 / 60, []);
      }
      snap = st.snapshot;
      const scoreEvent = snap.events.find((e) => e.type === 'score');
      if (scoreEvent) {
        scored = true;
        points = scoreEvent.points ?? 0;
        break;
      }
    }
    expect(scored).toBe(true);
    expect(points).toBe(3);
  });
});

describe('cronómetro y cuartos', () => {
  it('el reloj avanza y el partido llega a final tras 4 cuartos', () => {
    let state = createMatch({ ...config, quarterLengthSeconds: 2, seed: 1 });
    let snap = state.snapshot;
    let phase = snap.phase;
    let steps = 0;
    const maxSteps = 3000;

    while (phase !== 'final' && steps < maxSteps) {
      const st = advance(state, 1 / 60, []);
      snap = st.snapshot;
      state = st;
      phase = snap.phase;
      steps++;
    }

    expect(phase).toBe('final');
    expect(snap.quarter).toBeGreaterThanOrEqual(4);
  });
});

describe('determinismo', () => {
  it('misma semilla y mismos comandos producen el mismo marcador final', () => {
    const runMatch = (seed: number) => {
      let state = createMatch({ ...config, seed });
      let snap = state.snapshot;
      let phase = snap.phase;
      let steps = 0;
      while (phase !== 'final' && steps < 4000) {
        const st = advance(state, 1 / 60, []);
        snap = st.snapshot;
        state = st;
        phase = snap.phase;
        steps++;
      }
      return { home: snap.score.home, away: snap.score.away };
    };

    expect(runMatch(11)).toEqual(runMatch(11));
  });
});

describe('rebote', () => {
  it('cuando el balón queda suelto, un jugador lo captura y la posesión cambia de forma coherente', () => {
    let state = createMatch(config);
    const p = controlledPlayer(state.snapshot.players);

    const players = state.snapshot.players;
    const updated = players.map((x) =>
      x.id === p.id ? { ...x, position: { x: 140, y: 75 } } : x,
    );
    let repoState: MatchState = {
      snapshot: {
        ...state.snapshot,
        players: updated,
        ball: {
          ...state.snapshot.ball,
          ownerId: p.id,
          state: 'held',
          position: { x: 140, y: 75 },
        },
      },
      version: state.version,
    };

    repoState = advance(repoState, 1 / 60, [{ type: 'SHOOT', playerId: p.id }]);
    let snap = repoState.snapshot;
    let loose = false;
    for (let i = 0; i < 60; i++) {
      repoState = advance(repoState, 1 / 60, []);
      snap = repoState.snapshot;
      if (snap.ball.state === 'loose') {
        loose = true;
        break;
      }
    }
    expect(loose).toBe(true);

    let captured = false;
    let possessor: string | null = null;
    for (let i = 0; i < 200; i++) {
      repoState = advance(repoState, 1 / 60, []);
      snap = repoState.snapshot;
      if (snap.ball.state === 'held') {
        captured = true;
        possessor = snap.ball.ownerId;
        break;
      }
    }
    expect(captured).toBe(true);
    expect(possessor).not.toBeNull();
    expect(snap.possessionTeamId).not.toBeNull();
    const capturer = snap.players.find((x) => x.id === possessor);
    expect(capturer?.teamId).toBe(snap.possessionTeamId);
  });
});
