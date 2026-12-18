// Lee public/assets/teams/<id>/team.json de cada carpeta y genera public/assets/teams/index.json.
// Se ejecuta antes de dev y build. Para añadir un equipo: crea su carpeta con team.json y los 4 PNG.
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const DIR = join(dirname(fileURLToPath(import.meta.url)), "..", "public", "assets", "teams");
const PALETTE = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), "teams.json"), "utf8"));
const paletteById = new Map(PALETTE.map((team) => [team.id, team]));
const KIT_FILES = ["court.png", "association.png", "icon.png", "statement.png"];

const teams = readdirSync(DIR)
  .filter((name) => statSync(join(DIR, name)).isDirectory())
  .flatMap((id) => {
    const meta = join(DIR, id, "team.json");
    if (!existsSync(meta)) {
      console.warn(`[teams] ${id}: falta team.json, se omite`);
      return [];
    }
    for (const file of KIT_FILES) {
      if (!existsSync(join(DIR, id, file))) console.warn(`[teams] ${id}: falta ${file}`);
    }
    const metadata = JSON.parse(readFileSync(meta, "utf8"));
    const palette = paletteById.get(id);
    return [{
      id,
      name: String(metadata.name),
      accent: String(metadata.accent ?? palette?.accent ?? palette?.color ?? "#c48a50"),
    }];
  })
  .sort((a, b) => a.name.localeCompare(b.name, "es"));

writeFileSync(join(DIR, "index.json"), JSON.stringify(teams, null, 2) + "\n");
console.log(`[teams] ${teams.length} equipos: ${teams.map((t) => t.name).join(", ")}`);
