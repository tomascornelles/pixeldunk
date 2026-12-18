import type Phaser from "phaser";
import { KITS, type Kit } from "../game/model";

export { KITS, type Kit };

export interface TeamInfo {
  readonly id: string;
  readonly name: string;
  readonly accent: string;
}

export const SPRITES = {
  ball: { key: "ball", path: "assets/sprites/ball.svg" },
} as const;

export const courtKey = (teamId: string): string => `${teamId}-court`;
export const kitKey = (teamId: string, kit: Kit): string => `${teamId}-${kit}`;
export const kitPath = (teamId: string, kit: Kit): string => `assets/teams/${teamId}/${kit}.png`;

/** Lista de equipos generada por tools/build-team-index.mjs. */
export async function loadTeamIndex(): Promise<TeamInfo[]> {
  const response = await fetch("assets/teams/index.json");
  if (!response.ok) throw new Error("No se pudo leer la lista de equipos");
  return (await response.json()) as TeamInfo[];
}

/** Carga el balón y, para cada equipo indicado, su campo y sus equipaciones. */
export function preloadAssets(loader: Phaser.Loader.LoaderPlugin, teamIds: readonly string[]): void {
  loader.svg(SPRITES.ball.key, SPRITES.ball.path);
  for (const teamId of new Set(teamIds)) {
    loader.image(courtKey(teamId), `assets/teams/${teamId}/court.png`);
    for (const kit of KITS) loader.image(kitKey(teamId, kit), kitPath(teamId, kit));
  }
}
