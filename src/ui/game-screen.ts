import Phaser from "phaser";
import { RULES } from "../core/constants";
import { formatClock } from "../core/format";
import type { MatchConfig, MatchState, TeamId } from "../game/model";
import { GameScene, type MatchView } from "../render/GameScene";
import { icon } from "./icons";

/** Monta el partido: escena de Phaser y controles HTML encima. Devuelve la función de limpieza. */
export function mountGame(
  root: HTMLElement,
  canvasHost: HTMLElement,
  config: MatchConfig,
  teamNames: { readonly home: string; readonly away: string; readonly homeAccent: string },
  onExit: () => void,
  onFinished?: (score: { home: number; away: number }) => void,
  userTeam: TeamId = "home",
  initialState?: MatchState,
  onStateChange?: (state: MatchState) => void,
): () => void {
  root.onclick = null;
  root.innerHTML = `
    <header class="hud">
      <div class="stadium-board" role="status" aria-label="Marcador">
        <div class="board-team board-home">
          <span class="board-team-name" title="${teamNames.home}">${teamNames.home}</span>
          <span class="home-score board-score" data-field="home">0</span>
        </div>
        <div class="board-clock">
          <span class="clock" data-field="clock">0:00</span>
          <div class="board-timers">
            <span class="period" data-field="period">P1</span>
            <span class="board-countdown" aria-label="Reloj de posesión">
              <small>POSESIÓN</small><b data-field="shot-clock">24</b>
            </span>
            <span class="board-countdown" aria-label="Tiempo para decidir">
              <small>TURNO</small><b data-field="decision-clock">5</b>
              <span class="sr-only" data-field="turn-progress" role="progressbar"
                aria-label="Tiempo de turno" aria-valuemin="0" aria-valuemax="${RULES.decisionSeconds}"
                aria-valuenow="${RULES.decisionSeconds}">Tiempo restante</span>
            </span>
          </div>
        </div>
        <div class="board-team board-away">
          <span class="board-team-name" title="${teamNames.away}">${teamNames.away}</span>
          <span class="away-score board-score" data-field="away">0</span>
        </div>
      </div>
      <button type="button" class="btn btn-secondary" data-action="pause" aria-label="Pausa">${icon("pause", 24)}</button>
    </header>
    <p class="controls-hint" data-field="controls-hint" aria-live="polite"></p>
    <div class="overlay" data-field="pause" hidden>
      <div class="btn-row">
        <button type="button" class="btn" data-action="resume" aria-label="Reanudar">${icon("play", 24)}</button>
        <button type="button" class="btn btn-ghost" data-action="exit" aria-label="Salir al inicio">${icon("home", 24)}</button>
      </div>
    </div>
    <div class="overlay" data-field="break" hidden>
      <p class="score-line" data-field="break-score">0 – 0</p>
      <button type="button" class="btn" data-action="next" aria-label="Siguiente cuarto">${icon("play", 24)}</button>
    </div>
    <div class="overlay" data-field="end" hidden>
      <p class="score-line" data-field="end-score">0 – 0</p>
      <div class="btn-row">
        <button type="button" class="btn" data-action="replay" aria-label="Repetir" ${onFinished ? "hidden" : ""}>${icon("refresh", 24)}</button>
        <button type="button" class="btn btn-ghost" data-action="exit" aria-label="Salir al inicio">${icon("home", 24)}</button>
      </div>
    </div>`;

  const field = (name: string) => root.querySelector<HTMLElement>(`[data-field="${name}"]`)!;
  const pauseOverlay = field("pause");
  const breakOverlay = field("break");
  const endOverlay = field("end");
  const setText = (name: string, value: string) => {
    const element = field(name);
    if (element.textContent !== value) element.textContent = value;
  };
  let reportedFinished = false;
  let cleanedUp = false;

  let lastSave = 0;
  const scene = new GameScene(config, teamNames.homeAccent, {
    onFrame: (view: MatchView, state: MatchState) => {
      render(view);
      if (state.phase !== "finished" && performance.now() - lastSave > 1000) {
        lastSave = performance.now();
        onStateChange?.(state);
      }
    },
  }, userTeam, initialState);
  const previousCanvasBackground = canvasHost.style.backgroundColor;
  canvasHost.style.backgroundColor = teamNames.homeAccent;

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: canvasHost,
    width: 320,
    height: 480,
    backgroundColor: teamNames.homeAccent,
    render: { pixelArt: true, antialias: false },
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    scene,
  });

  function render(view: MatchView): void {
    setText("home", String(view.homeScore));
    setText("away", String(view.awayScore));
    setText("clock", formatClock(view.clock));
    setText("period", view.overtime ? "OT" : `P${view.period}`);
    setText("shot-clock", String(Math.ceil(view.shotClock)));
    setText("decision-clock", String(Math.ceil(view.decisionClock)));
    const turnProgress = field("turn-progress");
    const secondsLeft = Math.ceil(view.decisionClock);
    if (turnProgress.getAttribute("aria-valuenow") !== String(secondsLeft)) {
      turnProgress.setAttribute("aria-valuenow", String(secondsLeft));
    }
    const hint = field("controls-hint");
    const hintText = view.phase === "tipoff"
      ? "Toca dentro de la zona"
      : view.ballInFlight
        ? "Balón en vuelo"
      : view.looseBall
        ? "Desliza: corre al rebote"
      : view.userHasBall
        ? "Desliza 1 casilla · Toca compañero: pase · Mantén: tiro"
        : "Desliza: mueve defensa/roba · Toca rival adyacente: robo";
    if (hint.textContent !== hintText) hint.textContent = hintText;
    hint.hidden = view.phase === "break" || view.phase === "finished";
    const score = `${view.homeScore} – ${view.awayScore}`;
    setText("break-score", score);
    setText("end-score", score);
    breakOverlay.hidden = view.phase !== "break";
    endOverlay.hidden = view.phase !== "finished";
    if (view.phase === "finished" && !reportedFinished) {
      reportedFinished = true;
      onFinished?.({ home: view.homeScore, away: view.awayScore });
    }
  }

  function togglePause(): void {
    const pausing = pauseOverlay.hidden;
    scene.setPaused(pausing);
    if (pausing && scene.getState().phase !== "finished") onStateChange?.(scene.getState());
    pauseOverlay.hidden = !pausing;
  }

  const onClick = (event: Event) => {
    const action = (event.target as HTMLElement).closest<HTMLElement>("[data-action]")?.dataset.action;
    if (action === "pause" || action === "resume") togglePause();
    else if (action === "next") scene.continuePeriod();
    else if (action === "replay") {
      scene.restartMatch();
      reportedFinished = false;
      endOverlay.hidden = true;
    } else if (action === "exit") {
      cleanup();
      onExit();
    }
  };

  const onKey = (event: KeyboardEvent) => {
    if (event.key !== "Escape" || !endOverlay.hidden) return;
    togglePause();
  };
  const onVisibilityChange = () => {
    if (document.visibilityState === "hidden" && scene.getState().phase !== "finished") onStateChange?.(scene.getState());
  };
  const onPageHide = () => {
    if (scene.getState().phase !== "finished") onStateChange?.(scene.getState());
  };

  root.addEventListener("click", onClick);
  window.addEventListener("keydown", onKey);
  document.addEventListener("visibilitychange", onVisibilityChange);
  window.addEventListener("pagehide", onPageHide);

  function cleanup(): void {
    if (cleanedUp) return;
    cleanedUp = true;
    root.removeEventListener("click", onClick);
    window.removeEventListener("keydown", onKey);
    document.removeEventListener("visibilitychange", onVisibilityChange);
    window.removeEventListener("pagehide", onPageHide);
    if (scene.getState().phase !== "finished") onStateChange?.(scene.getState());
    game.destroy(true);
    canvasHost.style.backgroundColor = previousCanvasBackground;
    root.innerHTML = "";
  }

  return cleanup;
}
