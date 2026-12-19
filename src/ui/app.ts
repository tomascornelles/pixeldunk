import { APP_VERSION } from "../core/version";
import { DEFAULT_MATCH, MATCH_OPTIONS } from "../core/constants";
import { checkForUpdate } from "../pwa/register";
import { KITS, loadTeamIndex, type Kit, type TeamInfo } from "../render/assets";
import type { MatchConfig } from "../game/model";
import {
  advanceSeason,
  createSeason,
  loadSeason,
  recordSeasonGame,
  saveSeason,
  seasonRecord,
  SEASON_TEAMS,
  standings,
  type SeasonGame,
  type SeasonState,
} from "../game/season";
import { mountGame } from "./game-screen";
import { icon } from "./icons";

let teams: TeamInfo[] = [];
let season: SeasonState | null = loadSeason();
let activeSeasonGame: SeasonGame | null = null;
type ScreenRender = () => void;
const screenHistory: ScreenRender[] = [];
let currentScreen: ScreenRender | null = null;
let currentScreenCleanup: (() => void) | null = null;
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
  screenHistory.length = 0;
  currentScreenCleanup = null;
  currentScreen = () => showHome(root, canvasHost);
  history.replaceState({ pixelDunk: true, root: true }, "");
  history.pushState({ pixelDunk: true, root: true }, "");
  window.addEventListener("popstate", () => {
    if (screenHistory.length === 0) {
      history.pushState({ pixelDunk: true, root: true }, "");
      return;
    }
    currentScreenCleanup?.();
    currentScreenCleanup = null;
    currentScreen = screenHistory.pop() ?? null;
    currentScreen?.();
  });
  showHome(root, canvasHost);
}

function navigateTo(render: ScreenRender, replaceCurrent = false): void {
  if (replaceCurrent) {
    currentScreenCleanup?.();
    currentScreenCleanup = null;
    history.replaceState({ pixelDunk: true }, "");
  } else {
    if (currentScreen) screenHistory.push(currentScreen);
    history.pushState({ pixelDunk: true }, "");
  }
  currentScreen = render;
  render();
}

function navigateBack(): void {
  if (screenHistory.length > 0) history.back();
  else history.pushState({ pixelDunk: true, root: true }, "");
}

function showHome(root: HTMLElement, canvasHost: HTMLElement): void {
  root.onclick = null;
  root.innerHTML = `
    <section class="home" aria-labelledby="title">
      <img class="logo" src="assets/logo.png" alt="" width="160" height="160" />
      <h1 id="title">PixelDunk</h1>
      <div class="home-actions">
        <button type="button" class="mode-button" data-action="play">${icon("ball", 26)} <span>Partido</span></button>
        ${season
          ? `<button type="button" class="mode-button" data-action="continue-season">${icon("play", 24)} <span>Continuar temporada</span></button>
             <button type="button" class="mode-button" data-action="new-season">${icon("trophy", 24)} <span>Nueva temporada</span></button>`
          : `<button type="button" class="mode-button" data-action="new-season">${icon("trophy", 24)} <span>Temporada</span></button>`}
      </div>
      <button type="button" class="btn btn-ghost update-button" data-action="update" aria-label="Buscar actualización">
        <span class="update-icon">${icon("refresh", 26)}</span>
      </button>
      <p class="version">v${APP_VERSION}</p>
      <dialog class="status-dialog" aria-labelledby="status-title">
        <div class="status-mark" data-status-mark>${icon("refresh", 36)}</div>
        <h2 id="status-title" data-status-title>Buscando actualización</h2>
        <p data-status-message role="status" aria-live="polite">Conectando…</p>
        <button type="button" class="btn btn-secondary status-close" data-action="close-status">Cerrar</button>
      </dialog>
    </section>`;

  root.querySelector<HTMLButtonElement>('[data-action="play"]')?.addEventListener("click", () => navigateTo(() => showSetup(root, canvasHost, true)));
  root.querySelector<HTMLButtonElement>('[data-action="continue-season"]')?.addEventListener("click", () => navigateTo(() => showSeasonHub(root, canvasHost)));
  root.querySelector<HTMLButtonElement>('[data-action="new-season"]')?.addEventListener("click", () => navigateTo(() => showSeasonSetup(root, canvasHost)));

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
     if (mark) mark.innerHTML = icon("refresh", 36);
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
         if (mark) mark.innerHTML = icon("check", 36);
        if (title) title.textContent = "Todo actualizado";
        if (message) message.textContent = "Ya tienes la última versión.";
        updateButton.disabled = false;
      }
    } catch {
      updateButton.dataset.state = "error";
      updateButton.setAttribute("aria-label", "No se pudo buscar actualización");
       if (mark) mark.innerHTML = icon("alert", 36);
      if (title) title.textContent = "Sin conexión";
      if (message) message.textContent = "No se pudo comprobar si hay una versión nueva.";
      updateButton.disabled = false;
    }
  });
  root.querySelector<HTMLButtonElement>('[data-action="close-status"]')?.addEventListener("click", () => {
    root.querySelector<HTMLDialogElement>(".status-dialog")?.close();
  });
}

function showSeasonSetup(root: HTMLElement, canvasHost: HTMLElement): void {
  if (season?.matchSettings) config = { ...config, ...season.matchSettings };
  let selectedTeamId = season?.teamId ?? teams[0]?.id ?? "";
  let selectedKit: Kit = season?.kit ?? "association";
  const minutes = config.quarterSeconds / 60;
  root.innerHTML = `
    <section class="setup season-setup" aria-label="Nueva temporada">
      <h2 class="season-title">Nueva temporada</h2>
      <p class="season-team-label">Elige tu equipo</p>
      <div class="season-team-row">
        <div class="team-picker season-team-picker">
          <button type="button" class="season-team-name-button" data-action="choose-season-team" aria-label="Cambiar equipo">
            <img class="season-team-featured-shirt" src="assets/teams/${selectedTeamId}/${selectedKit}.png" alt="" width="32" height="38" />
            <span data-season-team-name>${teams.find((team) => team.id === selectedTeamId)?.name ?? "Elige un equipo"}</span>
          </button>
          <div class="season-kit-options" role="group" aria-label="Equipación">
            ${KITS.map((kit) => kitChip(selectedTeamId, kit, kit === selectedKit, "season-kit")).join("")}
          </div>
        </div>
      </div>
      <div class="season-match-settings" aria-label="Configuración de partidos">
        <h3 class="season-match-title">Configuración de partidos</h3>
        <div class="option-row" role="group" aria-label="Minutos por cuarto">
          <span class="option-icon">${icon("timer", 24)}</span>
          ${MATCH_OPTIONS.quarterMinutes.map((m) => chip(m, m === minutes, "minutes")).join("")}
        </div>
        <div class="quarter-settings">
          <div class="option-row" role="group" aria-label="Número de cuartos">
            <span class="option-icon">${icon("ball", 24)}</span>
            ${MATCH_OPTIONS.quarterCounts.map((q) => chip(q, q === config.quarters, "quarters")).join("")}
          </div>
          <label class="overtime-toggle">
            <input type="checkbox" data-field="overtime" ${config.overtime ? "checked" : ""} role="switch" aria-label="Prórroga si hay empate" />
            <span aria-hidden="true">OT</span>
          </label>
        </div>
      </div>
      <p class="season-summary">10 partidos de conferencia · Top 8 a playoffs</p>
      <div class="btn-row">
        <button type="button" class="btn btn-ghost" data-action="back" aria-label="Inicio">${icon("home", 26)}</button>
        <button type="button" class="btn" data-action="start-season" aria-label="Empezar temporada">${icon("play", 26)}</button>
      </div>
      <dialog class="team-dialog" aria-labelledby="season-team-dialog-title">
        <div class="team-dialog-head">
          <h2 id="season-team-dialog-title">Elige tu equipo</h2>
          <button type="button" class="btn btn-ghost team-dialog-close" data-action="close-season-team" aria-label="Cerrar">×</button>
        </div>
        <div class="team-grid">
          ${teams.map((team) => `
            <button type="button" class="team-option" data-action="select-season-team" data-value="${team.id}" aria-pressed="${team.id === selectedTeamId}">
              <img src="assets/teams/${team.id}/icon.png" alt="" width="42" height="52" />
              <span>${team.name}</span>
            </button>`).join("")}
        </div>
      </dialog>
      <dialog class="confirm-dialog" aria-labelledby="replace-season-title" aria-describedby="replace-season-message">
        <h2 id="replace-season-title">¿Empezar otra temporada?</h2>
        <p id="replace-season-message">Se borrará el progreso de la temporada actual.</p>
        <div class="btn-row">
          <button type="button" class="btn btn-ghost" data-action="cancel-new-season">Cancelar</button>
          <button type="button" class="btn btn-secondary" data-action="confirm-new-season">Empezar</button>
        </div>
      </dialog>
    </section>`;
  const startSeason = () => {
    season = createSeason(selectedTeamId, selectedKit, {
      quarterSeconds: config.quarterSeconds,
      quarters: config.quarters,
      overtime: config.overtime,
    });
    activeSeasonGame = advanceSeason(season);
    saveSeason(season);
    navigateTo(() => showSeasonHub(root, canvasHost));
  };
  root.onclick = (event: MouseEvent) => {
    const target = event.target as HTMLElement;
    if (target.closest('[data-action="choose-season-team"]')) {
      root.querySelector<HTMLDialogElement>(".team-dialog")?.showModal();
      return;
    }
    if (target.closest('[data-action="close-season-team"]')) {
      root.querySelector<HTMLDialogElement>(".team-dialog")?.close();
      return;
    }
    const teamOption = target.closest<HTMLElement>('[data-action="select-season-team"]');
    if (teamOption) {
      selectedTeamId = teamOption.dataset.value ?? selectedTeamId;
      const selectedTeam = teams.find((team) => team.id === selectedTeamId);
      const name = root.querySelector<HTMLElement>("[data-season-team-name]");
      if (name) name.textContent = selectedTeam?.name ?? "";
       const teamShirt = root.querySelector<HTMLImageElement>(".season-team-featured-shirt");
       if (teamShirt) teamShirt.src = `assets/teams/${selectedTeamId}/${selectedKit}.png`;
      root.querySelectorAll<HTMLElement>('[data-action="select-season-team"]').forEach((button) => {
        button.setAttribute("aria-pressed", String(button === teamOption));
      });
      root.querySelectorAll<HTMLImageElement>('[data-option="season-kit"] img').forEach((image, index) => {
        image.src = `assets/teams/${selectedTeamId}/${KITS[index]}.png`;
      });
      root.querySelector<HTMLDialogElement>(".team-dialog")?.close();
      return;
    }
    const kit = target.closest<HTMLElement>('[data-option="season-kit"]');
    if (kit) {
      selectedKit = (kit.dataset.value ?? "association") as Kit;
       const teamShirt = root.querySelector<HTMLImageElement>(".season-team-featured-shirt");
      if (teamShirt) teamShirt.src = `assets/teams/${selectedTeamId}/${selectedKit}.png`;
      root.querySelectorAll<HTMLElement>('[data-option="season-kit"]').forEach((button) => {
        button.setAttribute("aria-pressed", String(button === kit));
      });
    } else if (target.closest('button[data-option]')) {
      const optionButton = target.closest<HTMLElement>("button[data-option]")!;
      applyOption(optionButton.dataset.option ?? "", optionButton.dataset.value ?? "");
      root.querySelectorAll<HTMLElement>("button[data-option]").forEach((button) => {
        button.setAttribute("aria-pressed", String(button === optionButton));
      });
    } else if (target.closest('[data-action="start-season"]')) {
      if (season) root.querySelector<HTMLDialogElement>(".confirm-dialog")?.showModal();
      else startSeason();
    } else if (target.closest('[data-action="cancel-new-season"]')) {
      root.querySelector<HTMLDialogElement>(".confirm-dialog")?.close();
    } else if (target.closest('[data-action="confirm-new-season"]')) {
      root.querySelector<HTMLDialogElement>(".confirm-dialog")?.close();
      startSeason();
    } else if (target.closest('[data-action="back"]')) {
      navigateBack();
    }
  };
  root.onchange = (event: Event) => {
    if ((event.target as HTMLElement).matches('[data-field="overtime"]')) {
      config = { ...config, overtime: (event.target as HTMLInputElement).checked };
    }
  };
}

function showSeasonHub(root: HTMLElement, canvasHost: HTMLElement): void {
  if (!season) {
    showSeasonSetup(root, canvasHost);
    return;
  }
  const team = teams.find((candidate) => candidate.id === season!.teamId) ?? teams[0];
  const conference = SEASON_TEAMS.find((candidate) => candidate.id === season!.teamId)?.conference ?? "Este";
  const record = seasonRecord(season);
  activeSeasonGame ??= advanceSeason(season);
  saveSeason(season);
  const isHomeGame = activeSeasonGame?.home === season.teamId;
  const opponentId = activeSeasonGame
    ? isHomeGame ? activeSeasonGame.away : activeSeasonGame.home
    : "";
  const opponent = teams.find((candidate) => candidate.id === opponentId);
  const phaseLabel = season.phase === "regular" ? "Temporada regular"
    : season.phase === "playoffs" ? "Playoffs del " + conference
    : season.phase === "finals" ? "Final NBA"
    : "Temporada terminada";
  root.innerHTML = `
    <section class="setup season-hub" aria-label="Temporada">
      <div class="season-heading">
        <img src="assets/teams/${team.id}/icon.png" alt="" width="42" height="42" />
        <div><h2 class="season-title">${team.name}</h2><p>${phaseLabel} · ${conference}</p></div>
      </div>
      <p class="season-record">${record.wins}<small> V</small> · ${record.losses}<small> D</small></p>
      ${activeSeasonGame ? `<p class="season-next">Siguiente: <strong>${opponent?.name ?? "Rival"}</strong><span class="game-location">${isHomeGame ? "Local" : "Visitante"}</span></p>` : `<p class="season-next">${season.phase === "complete" ? "¡Temporada completada!" : "Preparando siguiente fase…"}</p>`}
      <p class="season-summary">${record.played} / 10 partidos de fase regular</p>
      <section class="season-standings" aria-label="Clasificación ${conference}">
        <h3>Conferencia ${conference}</h3>
        ${standings(season, conference).map((entry, index) => {
          const item = teams.find((candidate) => candidate.id === entry.teamId);
          return `<div class="standing-row ${entry.teamId === season!.teamId ? "is-user" : ""}"><span>${index + 1}.</span><img src="assets/teams/${entry.teamId}/icon.png" alt="" width="28" height="32" /><span>${item?.name ?? entry.teamId}</span><b>${entry.wins}–${entry.losses}</b></div>`;
        }).join("")}
      </section>
      <div class="btn-row">
        <button type="button" class="btn btn-ghost" data-action="back" aria-label="Inicio">${icon("home", 26)}</button>
        <button type="button" class="btn btn-secondary season-continue" data-action="season-game" ${activeSeasonGame ? "" : "disabled"}>
          ${season.phase === "complete" ? "Temporada terminada" : season.activeMatch ? "Continuar partido" : season.phase === "regular" ? "Jugar partido" : "Jugar siguiente"}
        </button>
      </div>
    </section>`;
  root.onclick = (event: MouseEvent) => {
    const action = (event.target as HTMLElement).closest<HTMLElement>("[data-action]")?.dataset.action;
    if (action === "back") navigateTo(() => showHome(root, canvasHost));
    else if (action === "season-game" && activeSeasonGame) navigateTo(() => showSeasonGame(root, canvasHost, activeSeasonGame!));
  };
}

function showSeasonGame(root: HTMLElement, canvasHost: HTMLElement, game: SeasonGame): void {
  if (!season) return;
  const homeTeam = teams.find((team) => team.id === game.home)!;
  const awayTeam = teams.find((team) => team.id === game.away)!;
  const userIsHome = game.home === season.teamId;
  const matchConfig: MatchConfig = {
    ...config,
    ...season.matchSettings,
    homeTeamId: game.home,
    awayTeamId: game.away,
    homeKit: userIsHome ? season.kit : "icon",
    awayKit: userIsHome ? "icon" : season.kit,
  };
  const teamNames = { home: homeTeam.name, away: awayTeam.name, homeAccent: homeTeam.accent };
  showMatchup(
    root,
    matchConfig,
    teamNames,
    (selectedConfig) => {
      if (season) {
        season.kit = userIsHome ? selectedConfig.homeKit : selectedConfig.awayKit;
        saveSeason(season);
      }
      navigateTo(() => {
        currentScreenCleanup = mountGame(
          root,
          canvasHost,
          selectedConfig,
          teamNames,
          navigateBack,
          (score) => {
            if (!season) return;
            recordSeasonGame(season, game.id, score.home, score.away);
            season.activeMatch = undefined;
            activeSeasonGame = advanceSeason(season);
            saveSeason(season);
          },
          userIsHome ? "home" : "away",
          season?.activeMatch,
          (state) => {
            if (!season) return;
            season.activeMatch = state;
            saveSeason(season);
          },
        );
      }, true);
    },
    userIsHome ? "home" : "away",
    navigateBack,
  );
}

function showGame(root: HTMLElement, canvasHost: HTMLElement, matchConfig: MatchConfig = config): void {
  const homeTeam = teams.find((team) => team.id === matchConfig.homeTeamId);
  const awayTeam = teams.find((team) => team.id === matchConfig.awayTeamId);
  currentScreenCleanup = mountGame(
    root,
    canvasHost,
    matchConfig,
    { home: homeTeam?.name ?? "Local", away: awayTeam?.name ?? "Visitante", homeAccent: homeTeam?.accent ?? "#c48a50" },
    navigateBack,
  );
}

function showSetup(root: HTMLElement, canvasHost: HTMLElement, randomizeTeams = false): void {
  if (teams.length === 0) {
    root.innerHTML = `
      <section class="setup">
        <p class="empty">⚠</p>
         <button type="button" class="btn btn-ghost" data-action="back" aria-label="Volver">${icon("home", 26)}</button>
      </section>`;
    root.onclick = (event: MouseEvent) => {
      if ((event.target as HTMLElement).closest('[data-action="back"]')) navigateBack();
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
        <span class="option-icon">${icon("timer", 24)}</span>
        ${MATCH_OPTIONS.quarterMinutes.map((m) => chip(m, m === minutes, "minutes")).join("")}
      </div>
      <div class="quarter-settings">
      <div class="option-row" role="group" aria-label="Número de cuartos">
        <span class="option-icon">${icon("ball", 24)}</span>
        ${MATCH_OPTIONS.quarterCounts.map((q) => chip(q, q === config.quarters, "quarters")).join("")}
      </div>
      <label class="overtime-toggle">
        <input type="checkbox" data-field="overtime" ${config.overtime ? "checked" : ""} role="switch" aria-label="Prórroga si hay empate" />
        <span aria-hidden="true">OT</span>
      </label>
      </div>
      ${sideBlock("Tú · Local", "homeTeam", "homeKit", config.homeTeamId, config.homeKit)}
      ${sideBlock("Rival · Visitante", "awayTeam", "awayKit", config.awayTeamId, config.awayKit)}
      <button type="button" class="random-teams-button" data-action="random-teams" aria-label="Elegir otros dos equipos al azar">
        ${icon("shuffle", 18)} Cambiar equipos al azar
      </button>
      <div class="btn-row">
        <button type="button" class="btn btn-ghost" data-action="back" aria-label="Volver">${icon("home", 26)}</button>
        <button type="button" class="btn" data-action="start" aria-label="Elegir equipaciones">${icon("play", 26)}</button>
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
    if (action === "start") {
      const home = teams.find((team) => team.id === config.homeTeamId);
      const away = teams.find((team) => team.id === config.awayTeamId);
      navigateTo(() => showMatchup(
        root,
        config,
        { home: home?.name ?? "Local", away: away?.name ?? "Visitante", homeAccent: home?.accent ?? "#c48a50" },
        (matchConfig) => {
          config = matchConfig;
          navigateTo(() => showGame(root, canvasHost, matchConfig), true);
        },
        "home",
        navigateBack,
      ));
    }
    if (action === "back") navigateBack();
  };

  root.querySelector<HTMLInputElement>('[data-field="overtime"]')?.addEventListener("change", (event) => {
    config = { ...config, overtime: (event.target as HTMLInputElement).checked };
  });
}

function showMatchup(
  root: HTMLElement,
  initialConfig: MatchConfig,
  names: { readonly home: string; readonly away: string; readonly homeAccent: string },
  onStart: (matchConfig: MatchConfig) => void,
  userTeam: "home" | "away",
  onBack: () => void,
): void {
  const render = (matchConfig: MatchConfig) => {
    root.innerHTML = `
      <section class="setup matchup-screen" aria-label="Equipaciones del partido">
        <h2 class="season-title">Antes del partido</h2>
        <div class="matchup-teams">
          ${matchupTeam("home", "Local", names.home, matchConfig.homeTeamId, matchConfig.homeKit, userTeam === "home")}
          ${matchupTeam("away", "Visitante", names.away, matchConfig.awayTeamId, matchConfig.awayKit, userTeam === "away")}
        </div>
        <div class="btn-row">
          <button type="button" class="btn btn-ghost" data-action="matchup-back" aria-label="Volver a la configuración">${icon("home", 26)}</button>
          <button type="button" class="btn" data-action="matchup-start" aria-label="Empezar partido">${icon("play", 26)}</button>
        </div>
      </section>`;
    root.onclick = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      const kitButton = target.closest<HTMLButtonElement>('button[data-match-kit]');
      if (kitButton) {
        const side = kitButton.dataset.side === "away" ? "away" : "home";
        const kit = (kitButton.dataset.matchKit ?? "association") as Kit;
        render(side === "home" ? { ...matchConfig, homeKit: kit } : { ...matchConfig, awayKit: kit });
      } else if (target.closest('[data-action="matchup-start"]')) {
        onStart(matchConfig);
      } else if (target.closest('[data-action="matchup-back"]')) {
        onBack();
      }
    };
  };
  render(initialConfig);
}

function matchupTeam(side: "home" | "away", location: "Local" | "Visitante", name: string, teamId: string, kit: Kit, isUser: boolean): string {
  return `
    <article class="matchup-team">
      <p class="matchup-location">${location}${isUser ? " · Tú" : ""}</p>
      <h3>${name}</h3>
      <img class="matchup-shirt" src="assets/teams/${teamId}/${kit}.png" alt="Camiseta ${kit} de ${name}" width="64" height="64" />
      <div class="option-row matchup-kit-row" role="group" aria-label="Camiseta de ${name}">
        ${KITS.map((option) => `
          <button type="button" class="chip kit-chip" data-match-kit="${option}" data-side="${side}"
            aria-pressed="${option === kit}" aria-label="Camiseta ${option}">
            <img src="assets/teams/${teamId}/${option}.png" alt="" width="24" height="32" />
          </button>`).join("")}
      </div>
    </article>`;
}

/** Bloque de un lado del partido: acceso a la selección de equipo y equipación. */
function sideBlock(label: string, teamOption: string, kitOption: string, teamId: string, kit: Kit): string {
  const team = teams.find((candidate) => candidate.id === teamId) ?? teams[0];
  return `
    <div class="side" aria-label="${label}">
      <p class="side-label">${label}</p>
       <div class="team-controls">
       <button type="button" class="team-picker" data-action="choose-team" data-side="${teamOption === "homeTeam" ? "home" : "away"}" aria-label="Cambiar equipo ${label.toLowerCase()}">
         <span>${team.name}</span>
       </button>
       <div class="option-row kit-options" role="group" aria-label="Equipación">
         ${KITS.map((k) => kitChip(teamId, k, k === kit, kitOption)).join("")}
       </div>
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

