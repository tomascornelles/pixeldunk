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
  homeTeamId: "",
  awayTeamId: "",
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
      <button type="button" class="btn btn-ghost update-button" data-action="update" aria-label="Buscar actualización">
        <span class="update-icon" aria-hidden="true">⟳</span>
      </button>
      <p class="version">v${APP_VERSION}</p>
      <dialog class="status-dialog" aria-labelledby="status-title">
        <div class="status-mark" data-status-mark aria-hidden="true">⟳</div>
        <h2 id="status-title" data-status-title>Buscando actualización</h2>
        <p data-status-message role="status" aria-live="polite">Conectando…</p>
        <button type="button" class="btn btn-secondary status-close" data-action="close-status">Cerrar</button>
      </dialog>
    </section>`;

  root.querySelector<HTMLButtonElement>('[data-action="play"]')?.addEventListener("click", () => {
    showSetup(root, canvasHost, true);
  });

  const updateButton = root.querySelector<HTMLButtonElement>('[data-action="update"]');
  updateButton?.addEventListener("click", async () => {
    if (updateButton.disabled) return;
    updateButton.disabled = true;
    updateButton.dataset.state = "checking";
    updateButton.setAttribute("aria-label", "Buscando actualización");
    const dialog = root.querySelector<HTMLDialogElement>(".status-dialog");
    const mark = root.querySelector<HTMLElement>("[data-status-mark]");
    const title = root.querySelector<HTMLElement>("[data-status-title]");
    const message = root.querySelector<HTMLElement>("[data-status-message]");
    if (mark) mark.textContent = "⟳";
    if (title) title.textContent = "Buscando actualización";
    if (message) message.textContent = "Conectando…";
    dialog?.showModal();

    try {
      const found = await checkForUpdate();
      if (found) {
        if (title) title.textContent = "Actualización disponible";
        if (message) message.textContent = "Instalando la nueva versión…";
      } else {
        updateButton.dataset.state = "current";
        updateButton.setAttribute("aria-label", "Aplicación actualizada");
        if (mark) mark.textContent = "✓";
        if (title) title.textContent = "Todo actualizado";
        if (message) message.textContent = "Ya tienes la última versión.";
        updateButton.disabled = false;
      }
    } catch {
      updateButton.dataset.state = "error";
      updateButton.setAttribute("aria-label", "No se pudo buscar actualización");
      if (mark) mark.textContent = "!";
      if (title) title.textContent = "Sin conexión";
      if (message) message.textContent = "No se pudo comprobar si hay una versión nueva.";
      updateButton.disabled = false;
    }
  });
  root.querySelector<HTMLButtonElement>('[data-action="close-status"]')?.addEventListener("click", () => {
    root.querySelector<HTMLDialogElement>(".status-dialog")?.close();
  });
}

function showSetup(root: HTMLElement, canvasHost: HTMLElement, randomizeTeams = false): void {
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

  if (randomizeTeams) {
    const shuffled = [...teams];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    const samePair = shuffled.length > 2
      && ((shuffled[0].id === config.homeTeamId && shuffled[1].id === config.awayTeamId)
        || (shuffled[0].id === config.awayTeamId && shuffled[1].id === config.homeTeamId));
    if (samePair) [shuffled[1], shuffled[2]] = [shuffled[2], shuffled[1]];
    config = { ...config, homeTeamId: shuffled[0].id, awayTeamId: shuffled[1]?.id ?? shuffled[0].id };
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
      <button type="button" class="random-teams-button" data-action="random-teams" aria-label="Elegir otros dos equipos al azar">
        <span aria-hidden="true">🔀</span> Cambiar equipos al azar
      </button>
      <label class="option-row">
        <input type="checkbox" data-field="overtime" ${config.overtime ? "checked" : ""} />
        <span class="option-icon" aria-hidden="true">OT</span>
        <span class="sr-only">Prórroga si hay empate</span>
      </label>
      <div class="btn-row">
        <button type="button" class="btn btn-ghost" data-action="back" aria-label="Volver">⌂</button>
        <button type="button" class="btn" data-action="start" aria-label="Empezar partido">▶</button>
      </div>
      <dialog class="team-dialog" aria-labelledby="team-dialog-title">
        <div class="team-dialog-head">
          <h2 id="team-dialog-title">Elige un equipo</h2>
          <button type="button" class="btn btn-ghost team-dialog-close" data-action="close-team" aria-label="Cerrar">×</button>
        </div>
        <div class="team-grid">
          ${teams.map((team) => teamOption(team, config.homeTeamId, config.awayTeamId)).join("")}
        </div>
      </dialog>
    </section>`;

  root.onclick = (event: MouseEvent) => {
    const target = event.target as HTMLElement;
    const actionEl = target.closest<HTMLElement>("[data-action]");
    const action = actionEl?.dataset.action;
    if (action === "random-teams") {
      showSetup(root, canvasHost, true);
      return;
    }
    if (action === "choose-team") {
      const side = actionEl?.dataset.side ?? "home";
      const title = root.querySelector<HTMLElement>("#team-dialog-title");
      if (title) title.textContent = side === "home" ? "Elige tu equipo" : "Elige al rival";
      const dialog = root.querySelector<HTMLDialogElement>(".team-dialog");
      if (dialog) {
        dialog.dataset.side = side;
        dialog.showModal();
      }
      return;
    }
    if (action === "close-team") {
      root.querySelector<HTMLDialogElement>(".team-dialog")?.close();
      return;
    }
    if (action === "select-team") {
      const dialog = root.querySelector<HTMLDialogElement>(".team-dialog");
      const side = dialog?.dataset.side === "away" ? "away" : "home";
      selectTeam(side, actionEl?.dataset.value ?? "");
      dialog?.close();
      showSetup(root, canvasHost);
      return;
    }

    const optionEl = target.closest<HTMLElement>("button[data-option]");
    if (optionEl) {
      applyOption(optionEl.dataset.option ?? "", optionEl.dataset.value ?? "");
      showSetup(root, canvasHost);
      return;
    }
    if (action === "start") showGame(root, canvasHost);
    if (action === "back") showHome(root, canvasHost);
  };

  root.querySelector<HTMLInputElement>('[data-field="overtime"]')?.addEventListener("change", (event) => {
    config = { ...config, overtime: (event.target as HTMLInputElement).checked };
  });
}

/** Bloque de un lado del partido: acceso a la selección de equipo y equipación. */
function sideBlock(label: string, teamOption: string, kitOption: string, teamId: string, kit: Kit): string {
  const team = teams.find((candidate) => candidate.id === teamId) ?? teams[0];
  return `
    <div class="side" aria-label="${label}">
      <p class="side-label">${label}</p>
      <button type="button" class="team-picker" data-action="choose-team" data-side="${teamOption === "homeTeam" ? "home" : "away"}" aria-label="Cambiar equipo ${label.toLowerCase()}">
        <img src="assets/teams/${team.id}/icon.png" alt="" width="32" height="32" />
        <span>${team.name}</span>
        <span aria-hidden="true">⌄</span>
      </button>
      <div class="option-row" role="group" aria-label="Equipación">
        ${KITS.map((k) => kitChip(teamId, k, k === kit, kitOption)).join("")}
      </div>
    </div>`;
}

function teamOption(team: TeamInfo, homeId: string, awayId: string): string {
  const isSelected = team.id === homeId || team.id === awayId;
  return `
    <button type="button" class="team-option" data-action="select-team" data-value="${team.id}" aria-pressed="${isSelected}">
      <img src="assets/teams/${team.id}/icon.png" alt="" width="32" height="32" />
      <span>${team.name}</span>
    </button>`;
}

function selectTeam(side: "home" | "away", teamId: string): void {
  if (side === "home") {
    config = teamId === config.awayTeamId
      ? { ...config, homeTeamId: teamId, awayTeamId: config.homeTeamId }
      : { ...config, homeTeamId: teamId };
  } else {
    config = teamId === config.homeTeamId
      ? { ...config, awayTeamId: teamId, homeTeamId: config.awayTeamId }
      : { ...config, awayTeamId: teamId };
  }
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
  const homeTeam = teams.find((team) => team.id === config.homeTeamId);
  const homeName = homeTeam?.name ?? "Local";
  const awayName = teams.find((team) => team.id === config.awayTeamId)?.name ?? "Visitante";
  mountGame(
    root,
    canvasHost,
    config,
    { home: homeName, away: awayName, homeAccent: homeTeam?.accent ?? "#c48a50" },
    () => showHome(root, canvasHost),
  );
}
