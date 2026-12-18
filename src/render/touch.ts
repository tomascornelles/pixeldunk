import { RULES } from "../core/constants";
import type { Vec2 } from "../core/geometry";

export type GestureResult = { kind: "tap"; pos: Vec2 } | { kind: "shot"; charge: number };

/**
 * Clasifica un toque por duración. Toque corto = pase o robo.
 * Toque largo = tiro, con la barra oscilando de 0 a 1 mientras se mantiene.
 */
export class TouchGesture {
  private downAt: number | null = null;
  private downPos: Vec2 = { x: 0, y: 0 };

  down(now: number, pos: Vec2): void {
    this.downAt = now;
    this.downPos = pos;
  }

  /** Carga actual del tiro, o null si todavía es un toque corto. */
  chargeAt(now: number): number | null {
    if (this.downAt === null) return null;
    const elapsed = now - this.downAt - RULES.tapMaxMs;
    if (elapsed < 0) return null;
    return triangle(elapsed / RULES.chargeCycleMs);
  }

  up(now: number): GestureResult | null {
    if (this.downAt === null) return null;
    const held = now - this.downAt;
    const charge = this.chargeAt(now) ?? 0;
    const pos = this.downPos;
    this.downAt = null;
    return held < RULES.tapMaxMs ? { kind: "tap", pos } : { kind: "shot", charge };
  }
}

/** Onda triangular 0→1→0 sobre x (periodo 2). */
function triangle(x: number): number {
  const p = x % 2;
  return p <= 1 ? p : 2 - p;
}
