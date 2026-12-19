import Phaser from "phaser";
import { COURT, RULES, TIPOFF } from "../core/constants";
import { cellAt, isAdjacent, sign } from "../core/grid";
import { dist } from "../core/geometry";
import { passTo, resolveTipOff, startShot, stealBall } from "../game/actions";
import { continueToNextPeriod, createMatch, stepMatch } from "../game/match";
import type { MatchConfig, MatchState, Phase, Player, TeamId } from "../game/model";
import { attackBasket, holderTeam, nearestPlayer, playersOf } from "../game/queries";
import { zoneBands, type ZoneBands } from "../game/shot";
import { moveClosestPlayerTowardBall, moveFormation } from "../game/ai";
import { completeFailedSteal, completeUserAction, movePlayerOneCell, moveTeamOneCell } from "../game/turns";
import { SPRITES, courtKey, kitKey, preloadAssets } from "./assets";
import { drawReferenceLines } from "./court";
import { MatchAnimator } from "./motion";
import { drawChargeBar, drawRing } from "./sprites";
import { TouchGesture } from "./touch";

export interface MatchView {
  readonly homeScore: number;
  readonly awayScore: number;
  readonly clock: number;
  readonly shotClock: number;
  readonly decisionClock: number;
  readonly userHasBall: boolean;
  readonly ballInFlight: boolean;
  readonly looseBall: boolean;
  readonly period: number;
  readonly overtime: boolean;
  readonly phase: Phase;
}

export interface GameHooks {
  onFrame(view: MatchView, state: MatchState): void;
}

const TIPOFF_BANDS: ZoneBands = {
  green: { from: TIPOFF.from, to: TIPOFF.to },
  yellow: { from: TIPOFF.from, to: TIPOFF.to },
};

/** La flecha del saque rebota de un extremo al otro. */
const tipoffProgress = (now: number): number => {
  const phase = (now % TIPOFF.cycleMs) / TIPOFF.cycleMs;
  return phase <= 0.5 ? phase * 2 : (1 - phase) * 2;
};

function direction8(direction: { x: number; y: number }): readonly [number, number] {
  const x = Math.abs(direction.x);
  const y = Math.abs(direction.y);
  if (x > y * 2) return [sign(direction.x), 0];
  if (y > x * 2) return [0, sign(direction.y)];
  return [sign(direction.x), sign(direction.y)];
}

/** Escena de Phaser: dibuja campo, camisetas y balón, y traduce toques en acciones. */
export class GameScene extends Phaser.Scene {
  private state!: MatchState;
  private overlay!: Phaser.GameObjects.Graphics;
  private shirts = new Map<number, Phaser.GameObjects.Image>();
  private playerShadows = new Map<number, Phaser.GameObjects.Image>();
  private numbers = new Map<number, Phaser.GameObjects.Text>();
  private ballShadow!: Phaser.GameObjects.Image;
  private ballImage!: Phaser.GameObjects.Image;
  private readonly animator = new MatchAnimator();
  private readonly gesture = new TouchGesture();
  private paused = false;
  private lastHome = 0;
  private lastAway = 0;
  private lastTurnNumber = 0;
  private lastPeriod = 0;
  private lastPlayEventId = 0;

  constructor(
    private readonly config: MatchConfig,
    private readonly homeAccent: string,
    private readonly hooks: GameHooks,
    private readonly userTeam: TeamId = "home",
    private readonly initialState?: MatchState,
  ) {
    super({ key: "game" });
  }

  preload(): void {
    preloadAssets(this.load, [this.config.homeTeamId, this.config.awayTeamId]);
  }

  create(): void {
    this.add.image(0, 0, courtKey(this.config.homeTeamId)).setOrigin(0, 0);
    this.drawCourtAccent();
    drawReferenceLines(this.add.graphics());

    this.state = this.initialState ?? createMatch(this.config, this.userTeam);
    this.lastTurnNumber = this.state.turnNumber;
    this.lastPeriod = this.state.period;
    this.lastPlayEventId = 0;
    this.animator.snap(this.state);
    for (const p of this.state.players) this.createShirt(p);

    this.ballShadow = this.add.image(0, 0, SPRITES.ball.key)
      .setTintFill(0x101820)
      .setAlpha(0.45)
      .setDepth(4999);
    this.ballImage = this.add.image(0, 0, SPRITES.ball.key).setDepth(5000);
    this.overlay = this.add.graphics().setDepth(10000);

    this.input.on("pointerdown", (p: Phaser.Input.Pointer) => this.onPress(p));
    this.input.on("pointermove", (p: Phaser.Input.Pointer) => {
      if (p.isDown) this.gesture.move({ x: p.x, y: p.y });
    });
    this.input.on("pointerup", (p: Phaser.Input.Pointer) => this.onRelease(p));
    this.input.on("pointerupoutside", (p: Phaser.Input.Pointer) => this.onRelease(p));
  }

  private drawCourtAccent(): void {
    const g = this.add.graphics();
    const color = Phaser.Display.Color.HexStringToColor(this.homeAccent).color;
    g.fillStyle(color, 1);
    g.fillRect(0, 0, COURT.width, COURT.margin);
    g.fillRect(0, COURT.height - COURT.margin, COURT.width, COURT.margin);
    g.fillRect(0, COURT.margin, COURT.margin, COURT.height - COURT.margin * 2);
    g.fillRect(COURT.width - COURT.margin, COURT.margin, COURT.margin, COURT.height - COURT.margin * 2);
  }

  /** Camiseta del jugador con su número. Cada lado usa el equipo y la equipación elegidos. */
  private createShirt(p: Player): void {
    const isHome = p.team === "home";
    const teamId = isHome ? this.config.homeTeamId : this.config.awayTeamId;
    const kit = isHome ? this.config.homeKit : this.config.awayKit;
    const numberColor = kit === "association"
      ? teamId === "nba-los-angeles-lakers" ? "#552583" : "#1f2937"
      : "#ffffff";
    this.playerShadows.set(
      p.id,
      this.add.image(p.pos.x, p.pos.y + 5, kitKey(teamId, kit))
        .setTintFill(0x101820)
        .setAlpha(0.42),
    );
    this.shirts.set(p.id, this.add.image(p.pos.x, p.pos.y, kitKey(teamId, kit)));
    this.numbers.set(
      p.id,
      this.add.text(p.pos.x, p.pos.y, String(p.number), {
        fontFamily: '"Titan One", sans-serif',
        fontSize: "10px",
        color: numberColor,
      }).setOrigin(0.5, 0.5),
    );
  }

  update(_time: number, delta: number): void {
    const dt = delta / 1000;
    if (!this.paused) stepMatch(this.state, dt, Math.random);
    if (this.state.turnNumber !== this.lastTurnNumber) {
      this.gesture.cancel();
      this.lastTurnNumber = this.state.turnNumber;
    }
    if (this.state.period !== this.lastPeriod) {
      this.lastPeriod = this.state.period;
      this.animator.snap(this.state);
    } else if (!this.paused) {
      this.animator.update(this.state, Math.min(dt, 0.1));
    }
    this.celebrateScore();
    this.celebratePlayEvent();
    this.draw();
    this.hooks.onFrame({
      homeScore: this.state.score.home,
      awayScore: this.state.score.away,
      clock: this.state.clockSeconds,
      shotClock: this.state.shotClockSeconds,
      decisionClock: this.state.decisionSeconds,
      userHasBall: this.state.possessionTeam === this.state.userTeam,
      ballInFlight: this.state.ball.flight !== null,
      looseBall: this.state.ball.holder === null && this.state.ball.flight === null && this.state.phase === "playing",
      period: this.state.period,
      overtime: this.state.period > this.config.quarters,
      phase: this.state.phase,
    }, this.state);
  }

  setPaused(value: boolean): void {
    this.paused = value;
  }

  getState(): MatchState {
    return this.state;
  }

  restartMatch(): void {
    this.state = createMatch(this.config, this.userTeam);
    this.paused = false;
    this.lastPlayEventId = 0;
    this.lastHome = 0;
    this.lastAway = 0;
    this.lastTurnNumber = this.state.turnNumber;
    this.lastPeriod = this.state.period;
    this.animator.snap(this.state);
  }

  continuePeriod(): void {
    if (continueToNextPeriod(this.state)) {
      this.lastPeriod = this.state.period;
      this.animator.snap(this.state);
    }
  }

  /** En el saque inicial, el toque decide al instante según la posición de la flecha. */
  private onPress(p: Phaser.Input.Pointer): void {
    if (this.paused) return;
    if (this.state.phase === "tipoff") {
      resolveTipOff(this.state, tipoffProgress(this.time.now));
      return;
    }
    if (this.state.phase !== "playing") return;
    // No se aceptan nuevas acciones mientras el balón está en vuelo.
    if (this.state.ball.flight || this.state.decisionSeconds <= 0) return;
    this.gesture.down(this.time.now, { x: p.x, y: p.y });
  }

  /** Muestra +2 o +3 sobre el aro que ha encajado el tanto. Dura 1 s. */
  private celebrateScore(): void {
    const { home, away } = this.state.score;
    if (home > this.lastHome) this.popPoints("home", home - this.lastHome);
    if (away > this.lastAway) this.popPoints("away", away - this.lastAway);
    this.lastHome = home;
    this.lastAway = away;
  }

  private popPoints(team: "home" | "away", points: number): void {
    const basket = attackBasket(team, this.state.period);
    const y = basket.y < 240 ? basket.y + 30 : basket.y - 30;
    const label = this.add
      .text(basket.x, y, "+" + String(points), {
        fontFamily: '"Titan One", sans-serif',
        fontSize: "18px",
        color: "#ffe66d",
        stroke: "#1f2937",
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(20000);
    this.tweens.add({
      targets: label,
      y: y - 40,
      alpha: 0,
      duration: 1000,
      ease: "Sine.easeOut",
      onComplete: () => label.destroy(),
    });
  }

  /** Feedback breve de acciones defensivas, con tratamiento visual de marcador. */
  private celebratePlayEvent(): void {
    const event = this.state.playEvent;
    if (!event || event.id <= this.lastPlayEventId) return;
    this.lastPlayEventId = event.id;
    const label = event.kind === "steal" ? "¡ROBO!" : "¡TAPÓN!";
    const color = event.team === this.state.userTeam ? "#4ecdc4" : "#ff6b6b";
    const text = this.add.text(event.pos.x, event.pos.y - 16, label, {
      fontFamily: '"Titan One", sans-serif',
      fontSize: "16px",
      color,
      stroke: "#1f2937",
      strokeThickness: 4,
    }).setOrigin(0.5).setDepth(20000);
    this.tweens.add({
      targets: text,
      y: text.y - 28,
      alpha: 0,
      duration: 900,
      ease: "Sine.easeOut",
      onComplete: () => text.destroy(),
    });
  }

  private onRelease(pointer: Phaser.Input.Pointer): void {
    const result = this.gesture.up(this.time.now, { x: pointer.x, y: pointer.y });
    if (!result || this.paused || this.state.phase !== "playing") return;
    if (this.state.ball.flight) return;
    if (result.kind === "move") {
      this.handleMove(result.direction);
      return;
    }
    if (result.kind === "tap") {
      this.handleTap(result.pos);
      return;
    }
    if (holderTeam(this.state) === this.state.userTeam) {
      const shooterId = this.state.ball.holder;
      if (shooterId !== null && startShot(this.state, result.charge, Math.random)) {
        moveFormation(this.state, this.state.players[shooterId], new Set([shooterId]));
        completeUserAction(this.state, Math.random, shooterId);
      }
    }
  }

  private handleMove(direction: { x: number; y: number }): void {
    const holderId = this.state.ball.holder;
    if (holderId === null) {
      if (this.state.ball.flight) return;
      if (moveClosestPlayerTowardBall(this.state, this.state.userTeam)) {
        completeUserAction(this.state, Math.random, null);
      }
      return;
    }
    const holder = this.state.players[holderId];
    if (holder.team !== this.state.userTeam) {
      const [dc, dr] = direction8(direction);
      if (moveTeamOneCell(this.state, this.state.userTeam, dc, dr)) {
        completeUserAction(this.state, Math.random, null, true);
      }
      return;
    }
    const actor = holder.team === this.state.userTeam
      ? holder
      : nearestPlayer(playersOf(this.state, this.state.userTeam), holder.pos);
    if (!actor) return;
    const [dc, dr] = direction8(direction);
    if (!movePlayerOneCell(this.state, actor, dc, dr)) return;
    completeUserAction(this.state, Math.random, actor.id);
  }

  private handleTap(pos: { x: number; y: number }): void {
    const holderId = this.state.ball.holder;
    if (holderId === null) return;
    const holder = this.state.players[holderId];
    if (holder.team === this.state.userTeam) {
      const receiver = nearestPlayer(
        playersOf(this.state, holder.team).filter((player) =>
          player.id !== holder.id && dist(player.pos, pos) <= RULES.playerTapRadius,
        ),
        pos,
      );
      if (receiver && passTo(this.state, receiver.id)) {
        completeUserAction(this.state, Math.random, holder.id);
      }
    } else {
      if (dist(holder.pos, pos) > RULES.playerTapRadius) return;
      const defender = nearestPlayer(
        playersOf(this.state, this.state.userTeam).filter((player) =>
          isAdjacent(cellAt(player.pos), cellAt(holder.pos)),
        ),
        holder.pos,
      );
      if (defender) {
        const stolen = stealBall(this.state, Math.random);
        if (stolen) completeUserAction(this.state, Math.random, defender.id);
        else completeFailedSteal(this.state, defender.id);
      }
    }
  }

  private draw(): void {
    for (const p of this.state.players) {
      const visual = this.animator.player(p.id);
      const pos = visual?.pos ?? p.pos;
      const depth = visual?.groundPos.y ?? p.pos.y;
      this.playerShadows.get(p.id)?.setPosition(visual?.groundPos.x ?? p.pos.x, depth + 5)
        .setDepth(depth);
      this.shirts.get(p.id)?.setPosition(pos.x, pos.y).setDepth(depth + 1);
      this.numbers.get(p.id)?.setPosition(pos.x, pos.y).setDepth(depth + 1.5);
    }

    const ball = this.animator.ball();
    this.ballShadow
      .setPosition(ball.groundPos.x, ball.groundPos.y + 4)
      .setScale(ball.scale)
      .setDepth(ball.groundPos.y - 0.5);
    this.ballImage
      .setPosition(ball.pos.x, ball.pos.y)
      .setScale(ball.scale)
      .setDepth(ball.airborne ? 6000 : 5000);

    const g = this.overlay;
    g.clear();
    const holderId = this.state.ball.holder;
    const holder = holderId === null ? null : this.state.players[holderId];
    const holderPos = holder ? (this.animator.player(holder.id)?.pos ?? holder.pos) : null;
    if (holderPos) drawRing(g, holderPos);

    if (this.state.phase === "playing") {
      const progress = Math.max(0, Math.min(1, this.state.decisionSeconds / RULES.decisionSeconds));
      const y = COURT.height - 8;
      g.fillStyle(0x1f2937, 0.9);
      g.fillRect(0, y, COURT.width, 8);
      g.fillStyle(0xffe66d, 1);
      g.fillRect(0, y, COURT.width * progress, 8);
    }

    if (this.state.phase === "tipoff") {
      drawChargeBar(g, { x: 100, y: 190 }, tipoffProgress(this.time.now), TIPOFF_BANDS, 120);
      return;
    }
    const charge = this.gesture.chargeAt(this.time.now);
    if (charge !== null && this.state.phase === "playing" && holder && holderPos && holder.team === this.state.userTeam) {
      const bands = zoneBands(dist(holder.pos, attackBasket(holder.team, this.state.period)));
      const barX = Math.max(4, Math.min(COURT.width - 64, holderPos.x - 30));
      const barY = holderPos.y < COURT.height / 2 ? holderPos.y + 24 : holderPos.y - 34;
      drawChargeBar(g, { x: barX, y: barY }, charge, bands);
    }
  }
}
