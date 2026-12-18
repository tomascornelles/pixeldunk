import { clamp, dist, lerp, type Vec2 } from "../core/geometry";
import type { BallFlight, MatchState } from "../game/model";

/** Duraciones y parámetros visuales para interpolar jugadores y balón. */
export const MOTION = {
  playerMoveSeconds: 0.2,
  playerHopHeight: 3,
  playerOvershoot: 1,
  ballTransferSeconds: 0.16,
  ballTransferArc: 10,
  passArcHeight: 10,
  shotArcHeight: 42,
  passScaleBoost: 0.25,
  shotScaleBoost: 0.55,
} as const;

export interface PlayerVisual {
  readonly groundPos: Vec2;
  readonly pos: Vec2;
}

export interface BallVisual {
  readonly groundPos: Vec2;
  readonly pos: Vec2;
  readonly height: number;
  readonly scale: number;
  readonly airborne: boolean;
}

interface PlayerMotion {
  from: Vec2;
  to: Vec2;
  groundPos: Vec2;
  pos: Vec2;
  lift: number;
  elapsed: number;
  duration: number;
}

interface BallTransfer {
  from: Vec2;
  startHeight: number;
  elapsed: number;
  duration: number;
}

const easeOutBounce = (t: number): number => {
  const c1 = MOTION.playerOvershoot;
  const c3 = c1 + 1;
  return 1 + c3 * (t - 1) ** 3 + c1 * (t - 1) ** 2;
};
const easeOutCubic = (t: number): number => 1 - (1 - t) ** 3;
const easeOutQuad = (t: number): number => 1 - (1 - t) ** 2;
const parabola = (t: number): number => 4 * t * (1 - t);
const lerpNumber = (a: number, b: number, t: number): number => a + (b - a) * t;

/** Interpola posiciones visuales a partir del estado lógico del partido (sin modificarlo). */
export class MatchAnimator {
  private readonly players = new Map<number, PlayerMotion>();
  private activeFlight: BallFlight | null = null;
  private ballFlightFrom: Vec2 = { x: 0, y: 0 };
  private lastHolderId: number | null = null;
  private ballTransfer: BallTransfer | null = null;
  private ballState: BallVisual = {
    groundPos: { x: 0, y: 0 },
    pos: { x: 0, y: 0 },
    height: 0,
    scale: 1,
    airborne: false,
  };

  /** Coloca todas las posiciones visuales en el instante exacto del estado lógico. */
  snap(state: MatchState): void {
    this.players.clear();
    for (const p of state.players) {
      this.players.set(p.id, {
        from: { ...p.pos },
        to: { ...p.pos },
        groundPos: { ...p.pos },
        pos: { ...p.pos },
        lift: 0,
        elapsed: 0,
        duration: 0,
      });
    }
    this.activeFlight = state.ball.flight;
    this.ballFlightFrom = { ...state.ball.pos };
    this.lastHolderId = state.ball.holder;
    this.ballTransfer = null;
    this.ballState = {
      groundPos: { ...state.ball.pos },
      pos: { ...state.ball.pos },
      height: 0,
      scale: 1,
      airborne: false,
    };
  }

  /** Avanza la interpolación de jugadores y balón con el delta en segundos. */
  update(state: MatchState, dt: number): void {
    this.updatePlayers(state, dt);
    this.updateBall(state, dt);
  }

  player(id: number): PlayerVisual | undefined {
    const motion = this.players.get(id);
    return motion ? { groundPos: motion.groundPos, pos: motion.pos } : undefined;
  }

  ball(): BallVisual {
    return this.ballState;
  }

  private updatePlayers(state: MatchState, dt: number): void {
    for (const p of state.players) {
      let motion = this.players.get(p.id);
      if (!motion) {
        motion = {
          from: { ...p.pos },
          to: { ...p.pos },
          groundPos: { ...p.pos },
          pos: { ...p.pos },
          lift: 0,
          elapsed: 0,
          duration: 0,
        };
        this.players.set(p.id, motion);
        continue;
      }

      if (dist(motion.to, p.pos) > 0.5) {
        motion.from = { ...motion.groundPos };
        motion.to = { ...p.pos };
        motion.elapsed = 0;
        motion.duration = MOTION.playerMoveSeconds;
      }

      if (motion.duration > 0) {
        motion.elapsed = Math.min(motion.duration, motion.elapsed + dt);
        const t = motion.elapsed / motion.duration;
        motion.groundPos = lerp(motion.from, motion.to, easeOutBounce(t));
        motion.lift = t < 1 ? Math.sin(Math.PI * t) * MOTION.playerHopHeight : 0;
        motion.pos = { x: motion.groundPos.x, y: motion.groundPos.y - motion.lift };
        if (t >= 1) {
          motion.duration = 0;
          motion.lift = 0;
          motion.groundPos = { ...motion.to };
          motion.pos = { ...motion.to };
        }
      }
    }
  }

  private updateBall(state: MatchState, dt: number): void {
    const flight = state.ball.flight;
    if (flight) {
      this.updateBallFlight(flight);
      return;
    }
    const missedShot = this.activeFlight?.kind === "shot" && !this.activeFlight.made
      ? this.activeFlight
      : null;
    this.activeFlight = null;

    const holderId = state.ball.holder;
    if (holderId !== null) {
      const holder = this.players.get(holderId);
      const fallback = state.players[holderId].pos;
      const targetGround = holder ? holder.groundPos : fallback;
      const targetLift = holder ? holder.lift : 0;
      const targetPos = holder ? holder.pos : fallback;

      if (holderId !== this.lastHolderId) {
        const gap = dist(this.ballState.groundPos, targetGround);
        if (gap > 1 || this.ballState.height > 1) {
          this.ballTransfer = {
            from: { ...this.ballState.groundPos },
            startHeight: this.ballState.height,
            elapsed: 0,
            duration: MOTION.ballTransferSeconds,
          };
        } else {
          this.ballTransfer = null;
        }
        this.lastHolderId = holderId;
      }

      if (this.ballTransfer) {
        this.updateBallTransfer(this.ballTransfer, targetGround, targetLift, dt);
        return;
      }

      this.ballState = {
        groundPos: { ...targetGround },
        pos: { ...targetPos },
        height: targetLift,
        scale: 1,
        airborne: false,
      };
      return;
    }

    this.lastHolderId = null;
    if (missedShot) {
      this.ballTransfer = {
        from: { ...missedShot.target },
        startHeight: 0,
        elapsed: 0,
        duration: MOTION.ballTransferSeconds,
      };
    }
    if (this.ballTransfer) {
      this.updateBallTransfer(this.ballTransfer, state.ball.pos, 0, dt);
      return;
    }
    this.ballState = {
      groundPos: { ...state.ball.pos },
      pos: { ...state.ball.pos },
      height: 0,
      scale: 1,
      airborne: false,
    };
  }

  private updateBallFlight(flight: BallFlight): void {
    if (flight !== this.activeFlight) {
      this.activeFlight = flight;
      this.ballFlightFrom = { ...this.ballState.groundPos };
      this.ballTransfer = null;
      this.lastHolderId = null;
    }

    const rawT = clamp(flight.elapsed / flight.duration, 0, 1);
    const receiver = flight.targetPlayer !== null ? this.players.get(flight.targetPlayer) : undefined;
    const endGround = receiver ? receiver.groundPos : flight.target;
    const endLift = receiver ? receiver.lift : 0;
    const isShot = flight.kind === "shot";
    const horizontalT = isShot ? rawT : easeOutQuad(rawT);
    const groundPos = lerp(this.ballFlightFrom, endGround, horizontalT);
    const arc = parabola(rawT);
    const height = lerpNumber(0, endLift, rawT) + arc * (isShot ? MOTION.shotArcHeight : MOTION.passArcHeight);
    const scale = 1 + arc * (isShot ? MOTION.shotScaleBoost : MOTION.passScaleBoost);

    this.ballState = {
      groundPos,
      pos: { x: groundPos.x, y: groundPos.y - height },
      height,
      scale,
      airborne: true,
    };
  }

  private updateBallTransfer(
    transfer: BallTransfer,
    targetGround: Vec2,
    targetLift: number,
    dt: number,
  ): void {
    transfer.elapsed = Math.min(transfer.duration, transfer.elapsed + dt);
    const t = transfer.elapsed / transfer.duration;
    const eased = easeOutCubic(t);
    const groundPos = lerp(transfer.from, targetGround, eased);
    const arc = parabola(t) * MOTION.ballTransferArc;
    const height = lerpNumber(transfer.startHeight, targetLift, eased) + arc;
    const scale = 1 + parabola(t) * 0.15;

    this.ballState = {
      groundPos,
      pos: { x: groundPos.x, y: groundPos.y - height },
      height,
      scale,
      airborne: t < 1,
    };
    if (t >= 1) this.ballTransfer = null;
  }
}
