import Phaser from "phaser";
import { formatClock } from "../core/format";
import type { MatchConfig } from "../game/model";
import { GameScene, type MatchView } from "../render/GameScene";

/** Monta el partido: escena de Phaser y controles HTML encima. Devuelve la función de limpieza. */
export function mountGame(
  root: HTMLElement,
  canvasHost: HTMLElement,
  config: MatchConfig,
  teamNames: { readonly home: string; readonly away: string },
  onExit: () => void,
): () => void {
  root.innerHTML = `
    <header class="hud">
      <div class="stadium-board" role="status" aria-label="Marcador">
        <div class="board-team board-home">
          <span class="board-team-name" title="${teamNames.home}">${teamNames.home}</span>
          <span class="home-score board-score" data-field="home">0</span>
        </div>
        <div class="board-clock">
          <span class="clock" data-field="clock">0:00</span>
          <span class="period" data-field="period">P1</span>
        </div>
        <div class="board-team board-away">
          <span class="board-team-name" title="${teamNames.away}">${teamNames.away}</span>
          <span class="away-score board-score" data-field="away">0</span>
        </div>
      </div>
      <button type="button" class="btn btn-secondary" data-action="pause" aria-label="Pausa">❚❚</button>
    </header>
    <div class="overlay" data-field="pause" hidden>
      <div class="btn-row">
        <button type="button" class="btn" data-action="resume" aria-label="Reanudar">▶</button>
        <button type="button" class="btn btn-ghost" data-action="exit" aria-label="Salir al inicio">⌂</button>
      </div>
    </div>
    <div class="overlay" data-field="break" hidden>
      <p class="score-line" data-field="break-score">0 – 0</p>
      <button type="button" class="btn" data-action="next" aria-label="Siguiente cuarto">▶</button>
    </div>
    <div class="overlay" data-field="end" hidden>
      <p class="score-line" data-field="end-score">0 – 0</p>
      <div class="btn-row">
        <button type="button" class="btn" data-action="replay" aria-label="Repetir">↻</button>
        <button type="button" class="btn btn-ghost" data-action="exit" aria-label="Salir al inicio">⌂</button>
      </div>
    </div>`;

  const field = (name: string) => root.querySelector<HTMLElement>(`[data-field="${name}"]`)!;
  const pauseOverlay = field("pause");
  const breakOverlay = field("break");
  const endOverlay = field("end");

  const scene = new GameScene(config, { onFrame: (view: MatchView) => render(view) });

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: canvasHost,
    width: 320,
    height: 480,
    backgroundColor: "#c48a50",
    render: { pixelArt: true, antialias: false },
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    scene,
  });

  function render(view: MatchView): void {
    field("home").textContent = String(view.homeScore);
    field("away").textContent = String(view.awayScore);
    field("clock").textContent = formatClock(view.clock);
    field("period").textContent = view.overtime ? "OT" : `P${view.period}`;
    const score = `${view.homeScore} – ${view.awayScore}`;
    field("break-score").textContent = score;
    field("end-score").textContent = score;
    breakOverlay.hidden = view.phase !== "break";
    endOverlay.hidden = view.phase !== "finished";
  }

  function togglePause(): void {
    const pausing = pauseOverlay.hidden;
    scene.setPaused(pausing);
    pauseOverlay.hidden = !pausing;
  }

  const onClick = (event: Event) => {
    const action = (event.target as HTMLElement).closest<HTMLElement>("[data-action]")?.dataset.action;
    if (action === "pause" || action === "resume") togglePause();
    else if (action === "next") scene.continuePeriod();
    else if (action === "replay") {
      scene.restartMatch();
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

  root.addEventListener("click", onClick);
  window.addEventListener("keydown", onKey);

  function cleanup(): void {
    root.removeEventListener("click", onClick);
    window.removeEventListener("keydown", onKey);
    game.destroy(true);
    root.innerHTML = "";
  }

  return cleanup;
}
