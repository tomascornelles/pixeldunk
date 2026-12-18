import { RULES } from "../core/constants";
import type { Vec2 } from "../core/geometry";

export type GestureResult =
  | { kind: "tap"; pos: Vec2 }
  | { kind: "move"; direction: Vec2 }
  | { kind: "shot"; charge: number };

/**
 * Toque corto = pase o robo; deslizar = movimiento; toque largo = tiro.
 */
export class TouchGesture {
  private downAt: number | null = null;
  private downPos: Vec2 = { x: 0, y: 0 };
  private currentPos: Vec2 = { x: 0, y: 0 };

  down(now: number, pos: Vec2): void {
    this.downAt = now;
    this.downPos = pos;
    this.currentPos = pos;
  }

  move(pos: Vec2): void {
    this.currentPos = pos;
  }

  /** Carga actual del tiro, o null si todavía es un toque corto. */
  chargeAt(now: number): number | null {
    if (this.downAt === null) return null;
    if (distance(this.downPos, this.currentPos) >= RULES.movementThreshold) return null;
    const elapsed = now - this.downAt - RULES.tapMaxMs;
    if (elapsed < 0) return null;
    return triangle(elapsed / RULES.chargeCycleMs);
  }

  up(now: number, pos: Vec2): GestureResult | null {
    if (this.downAt === null) return null;
    this.currentPos = pos;
    const held = now - this.downAt;
    const charge = this.chargeAt(now) ?? 0;
    const delta = { x: pos.x - this.downPos.x, y: pos.y - this.downPos.y };
    this.downAt = null;
    if (distance(this.downPos, pos) >= RULES.movementThreshold) return { kind: "move", direction: delta };
    if (held >= RULES.tapMaxMs) return { kind: "shot", charge };
    return { kind: "tap", pos: this.downPos };
  }

  cancel(): void {
    this.downAt = null;
  }
}

/** Onda triangular 0→1→0 sobre x (periodo 2). */
function triangle(x: number): number {
  const p = x % 2;
  return p <= 1 ? p : 2 - p;
}

function distance(a: Vec2, b: Vec2): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}
