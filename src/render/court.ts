import Phaser from "phaser";
import { BASKETS, COURT, THREE_POINT_RADIUS } from "../core/constants";
import { COLORS } from "./palette";

const { height: H, margin: M } = COURT;

/** Líneas de referencia dibujadas encima del sprite del campo. Ahora solo la línea de triple. */
export function drawReferenceLines(g: Phaser.GameObjects.Graphics): void {
  drawThreePointLine(g, BASKETS.top, M);
  drawThreePointLine(g, BASKETS.bottom, H - M);
}

/** Arco de triple centrado en el aro, terminando en la línea de fondo. */
function drawThreePointLine(g: Phaser.GameObjects.Graphics, basket: { x: number; y: number }, baselineY: number): void {
  const R = THREE_POINT_RADIUS;
  const a = Math.asin(Math.abs(basket.y - baselineY) / R);
  const top = basket.y < H / 2;
  const start = top ? -a : Math.PI - a;
  const end = top ? Math.PI + a : 2 * Math.PI + a;
  const steps = 48;

  g.lineStyle(2, COLORS.line, 0.9);
  g.beginPath();
  for (let i = 0; i <= steps; i++) {
    const theta = start + ((end - start) * i) / steps;
    const x = basket.x + R * Math.cos(theta);
    const y = basket.y + R * Math.sin(theta);
    if (i === 0) g.moveTo(x, y);
    else g.lineTo(x, y);
  }
  g.strokePath();
}
