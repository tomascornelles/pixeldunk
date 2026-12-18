import { SHOT, SHOT_CHANCE } from "../core/constants";
import { clamp } from "../core/geometry";

export type ShotZone = "green" | "yellow" | "red";

export interface Range {
  readonly from: number;
  readonly to: number;
}

export interface ZoneBands {
  readonly green: Range;
  readonly yellow: Range;
}

export interface ShotResult {
  readonly zone: ShotZone;
  readonly made: boolean;
}

/** Bandas de la barra según la distancia al aro. Verde se estrecha hacia medio campo. */
export function zoneBands(distanceToBasket: number): ZoneBands {
  const t = clamp((SHOT.farDistance - distanceToBasket) / (SHOT.farDistance - SHOT.nearDistance), 0, 1);
  const greenHalf = (SHOT.greenMaxWidth * t) / 2;
  const yellowHalf = greenHalf + SHOT.yellowExtra;
  const c = SHOT.centerCharge;
  return {
    green: { from: c - greenHalf, to: c + greenHalf },
    yellow: { from: c - yellowHalf, to: c + yellowHalf },
  };
}

function inRange(value: number, range: Range): boolean {
  return value >= range.from && value <= range.to;
}

export function zoneForCharge(charge: number, distanceToBasket: number): ShotZone {
  const bands = zoneBands(distanceToBasket);
  if (inRange(charge, bands.green)) return "green";
  if (inRange(charge, bands.yellow)) return "yellow";
  return "red";
}

export function resolveShot(charge: number, distanceToBasket: number, rng: () => number): ShotResult {
  const zone = zoneForCharge(charge, distanceToBasket);
  return { zone, made: rng() < SHOT_CHANCE[zone] };
}
