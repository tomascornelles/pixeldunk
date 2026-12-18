import { APP_VERSION } from "../core/version";
import { DEFAULT_MATCH, MATCH_OPTIONS } from "../core/constants";
import { checkForUpdate } from "../pwa/register";
import { KITS, loadTeamIndex, type Kit, type TeamInfo } from "../render/assets";
import type { MatchConfig } from "../game/model";
import { mountGame } from "./game-screen";

let teams: TeamInfo[] = [];
let config: MatchConfig = {
  quarterSeconds: DEFAULT_MATCH.quarterMinutes * 60,
  quarters: DEFAULT_MATCH.quarters,
  overtime: DEFAULT_MATCH.overtime,
  homeTeamId: "nba-los-angeles-lakers",
  awayTeamId: "nba-boston-celtics",
  homeKit: "association",
  awayKit: "icon",
};

/** Raíz de la interfaz: inicio, configuración y partido. */
export async function mountApp(root: HTMLElement, canvasHost: HTMLElement): Promise<void> {
  teams = await loadTeamIndex().catch(() => []);
  showHome(root, canvasHost);
}

function showHome(root: HTMLElement, canvasHost: HTMLElement): void {
  root.onclick = null;
  root.innerHTML = `
    <section class="home" aria-labelledby="title">
      <img class="logo" src="assets/logo.png" alt="" width="160" height="160" />
      <h1 id="title">PixelDunk</h1>
      <button type="button" class="btn" data-action="play" aria-label="Jugar">▶</button>
      <button type="button" class="btn btn-ghost" data-action="update" aria-label="Buscar actualización">⟳</button>
      <p class="version">v${APP_VERSION}</p>
    </section>`;

  root.querySelector<HTMLButtonElement>('[data-action="play"]')?.addEventListener("click", () => {
    showSetup(root, canvasHost);
  });

  root.querySelector<HTMLButtonElement>('[data-action="update"]')?.addEventListener("click", async () => {
    const found = await checkForUpdate().catch(() => false);
    if (!found) alert("✓");
  });
}

function showSetup(root: HTMLElement, canvasHost: HTMLElement): void {
  if (teams.length === 0) {
    root.innerHTML = `
      <section class="setup">
        <p class="empty">⚠</p>
        <button type="button" class="btn btn-ghost" data-action="back" aria-label="Volver">⌂</button>
      </section>`;
    root.onclick = (event: MouseEvent) => {
      if ((event.target as HTMLElement).closest('[data-action="back"]')) showHome(root, canvasHost);
    };
    return;
  }

  const minutes = config.quarterSeconds / 60;
  root.innerHTML = `
    <section class="setup" aria-label="Configuración del partido">
      <div class="option-row" role="group" aria-label="Minutos por cuarto">
        <span class="option-icon" aria-hidden="true">⏱</span>
        ${MATCH_OPTIONS.quarterMinutes.map((m) => chip(m, m === minutes, "minutes")).join("")}
      </div>
      <div class="option-row" role="group" aria-label="Número de cuartos">
        <span class="option-icon" aria-hidden="true">🏀</span>
        ${MATCH_OPTIONS.quarterCounts.map((q) => chip(q, q === config.quarters, "quarters")).join("")}
      </div>
      ${sideBlock("Tú", "homeTeam", "homeKit", config.homeTeamId, config.homeKit)}
      ${sideBlock("Rival", "awayTeam", "awayKit", config.awayTeamId, config.awayKit)}
      <label class="option-row">
        <input type="checkbox" data-field="overtime" ${config.overtime ? "checked" : ""} />
        <span class="option-icon" aria-hidden="true">OT</span>
        <span class="sr-only">Prórroga si hay empate</span>
      </label>
      <div class="btn-row">
        <button type="button" class="btn btn-ghost" data-action="back" aria-label="Volver">⌂</button>
        <button type="button" class="btn" data-action="start" aria-label="Empezar partido">▶</button>
      </div>
    </section>`;

  root.onclick = (event: MouseEvent) => {
    const target = event.target as HTMLElement;
    const optionEl = target.closest<HTMLElement>("button[data-option]");
    if (optionEl) {
      applyOption(optionEl.dataset.option ?? "", optionEl.dataset.value ?? "");
      showSetup(root, canvasHost);
      return;
    }
    const action = target.closest<HTMLElement>("[data-action]")?.dataset.action;
    if (action === "start") showGame(root, canvasHost);
    if (action === "back") showHome(root, canvasHost);
  };

  root.querySelectorAll<HTMLSelectElement>("select[data-option]").forEach((select) => {
    select.addEventListener("change", () => {
      applyOption(select.dataset.option ?? "", select.value);
      showSetup(root, canvasHost);
    });
  });

  root.querySelector<HTMLInputElement>('[data-field="overtime"]')?.addEventListener("change", (event) => {
    config = { ...config, overtime: (event.target as HTMLInputElement).checked };
  });
}

/** Bloque de un lado del partido: equipo (desplegable) y equipación. */
function sideBlock(label: string, teamOption: string, kitOption: string, teamId: string, kit: Kit): string {
  const options = teams
    .map((t) => `<option value="${t.id}" ${t.id === teamId ? "selected" : ""}>${t.name}</option>`)
    .join("");
  return `
    <div class="side" aria-label="${label}">
      <p class="side-label">${label}</p>
      <select class="team-select" data-option="${teamOption}" aria-label="Equipo ${label.toLowerCase()}">${options}</select>
      <div class="option-row" role="group" aria-label="Equipación">
        ${KITS.map((k) => kitChip(teamId, k, k === kit, kitOption)).join("")}
      </div>
    </div>`;
}

function applyOption(option: string, value: string): void {
  if (option === "minutes") config = { ...config, quarterSeconds: Number(value) * 60 };
  if (option === "quarters") config = { ...config, quarters: Number(value) };
  if (option === "homeTeam") config = { ...config, homeTeamId: value };
  if (option === "awayTeam") config = { ...config, awayTeamId: value };
  if (option === "homeKit") config = { ...config, homeKit: value as Kit };
  if (option === "awayKit") config = { ...config, awayKit: value as Kit };
}

function chip(value: number, selected: boolean, option: string): string {
  return `<button type="button" class="chip" data-option="${option}" data-value="${value}" aria-pressed="${selected}">${value}</button>`;
}

function kitChip(teamId: string, kit: Kit, selected: boolean, option: string): string {
  return `<button type="button" class="chip kit-chip" data-option="${option}" data-value="${kit}" aria-pressed="${selected}" aria-label="Equipación ${kit}"><img src="assets/teams/${teamId}/${kit}.png" alt="" width="24" height="32" /></button>`;
}

function showGame(root: HTMLElement, canvasHost: HTMLElement): void {
  root.onclick = null;
  mountGame(root, canvasHost, config, () => showHome(root, canvasHost));
}
