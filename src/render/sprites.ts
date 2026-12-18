import Phaser from "phaser";
import type { Vec2 } from "../core/geometry";
import type { ZoneBands } from "../game/shot";
import { COLORS } from "./palette";

/** Anillo que marca al jugador con el balón. */
export function drawRing(g: Phaser.GameObjects.Graphics, pos: Vec2): void {
  g.lineStyle(2, COLORS.accent, 1);
  g.strokeCircle(pos.x, pos.y, 18);
}

/** Sombra proyectada sobre la pista cuando el balón está en el aire. */
export function drawBallShadow(
  g: Phaser.GameObjects.Graphics,
  groundPos: Vec2,
  height: number,
): void {
  const ratio = Math.min(1, height / 45);
  const radiusX = 5 + ratio * 2;
  const radiusY = 2.5 + ratio;
  const alpha = Math.max(0.08, 0.28 - ratio * 0.14);
  g.fillStyle(COLORS.ink, alpha);
  g.fillEllipse(groundPos.x, groundPos.y + 2, radiusX * 2, radiusY * 2);
}

/**
 * Barra con zonas y una flecha que marca la posición actual (0..1).
 * La flecha apunta hacia abajo, sobre la barra.
 */
export function drawChargeBar(
  g: Phaser.GameObjects.Graphics,
  origin: Vec2,
  progress: number,
  bands: ZoneBands,
  width = 60,
): void {
  const height = 8;
  const xOf = (v: number): number => origin.x + Math.min(1, Math.max(0, v)) * width;

  g.fillStyle(COLORS.zoneRed, 1);
  g.fillRect(origin.x, origin.y, width, height);
  g.fillStyle(COLORS.zoneYellow, 1);
  g.fillRect(xOf(bands.yellow.from), origin.y, xOf(bands.yellow.to) - xOf(bands.yellow.from), height);
  g.fillStyle(COLORS.zoneGreen, 1);
  g.fillRect(xOf(bands.green.from), origin.y, xOf(bands.green.to) - xOf(bands.green.from), height);
  g.lineStyle(1, COLORS.ink, 1);
  g.strokeRect(origin.x, origin.y, width, height);

  const x = xOf(progress);
  g.fillStyle(COLORS.marker, 1);
  g.fillTriangle(x - 5, origin.y - 9, x + 5, origin.y - 9, x, origin.y - 1);
}
