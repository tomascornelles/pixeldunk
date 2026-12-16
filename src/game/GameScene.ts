/* PixelDunk — Escena Phaser del partido (Fase 1) */
/* Pista por capas, 10 sprites con dorsales, balón + sombra según altura, */
/* cámara que sigue balón/acción, interpolación suave. */
/* Renderiza snapshots del motor; nunca implementa lógica deportiva. */

import Phaser from 'phaser';
import {
  CourtGeometry,
  MatchSnapshot,
  PlayerState,
  Vec2,
} from '@/engine/types';
import {
  COLORS,
  DEFAULT_COURT,
  SCALE,
  toScreenX,
  toScreenY,
  toScreenVec,
  drawCourt,
  createPlayerTexture,
  createBallTexture,
  updateBallSprite,
  drawSelectionIndicator,
  TEAM_KITS,
} from './render';

/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
   Datos de entrada de la escena (proporcionados por MatchScreen)
   Se rellena mediante la variable de módulo sceneInitData antes de crear el juego.
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */
export interface GameSceneData {
  court?: CourtGeometry;
  initialSnapshot?: MatchSnapshot;
  homeKit?: { jersey: number; shorts: number; skin: number };
  awayKit?: { jersey: number; shorts: number; skin: number };
}

/* Variable de módulo para pasar datos a la escena antes de que Phaser la inicie */
export let sceneInitData: GameSceneData | null = null;

/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
   Estado interno del renderizador (solo visual)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */
interface PlayerSprite {
  id: string;
  sprite: Phaser.GameObjects.Sprite;
  target: Vec2;
  current: Vec2;
}

export class GameScene extends Phaser.Scene {
  private courtGraphics!: Phaser.GameObjects.Graphics;
  private selectionGraphics!: Phaser.GameObjects.Graphics;

  private players = new Map<string, PlayerSprite>();
  private playerTextures = new Map<string, string>();

  private ballSprite!: Phaser.GameObjects.Sprite;
  private ballShadow!: Phaser.GameObjects.Sprite;

  private court: CourtGeometry;
  private currentSnapshot: MatchSnapshot | null = null;
  private targetSnapshot: MatchSnapshot | null = null;
  private alpha = 0; /* factor de interpolación 0..1 */

  private controlledPlayerId: string | null = null;
  private teammateIds: string[] = [];
  private opponentHoopScreenPos: { x: number; y: number } = { x: 0, y: 0 };

  private camLerp = 0.15; /* suavizado de cámara */

  constructor() {
    super({ key: 'GameScene' });
    this.court = DEFAULT_COURT;
  }

  init(_data: GameSceneData): void {
    const data = sceneInitData;
    if (data) {
      sceneInitData = null; /* consumir una sola vez */
      if (data.court) this.court = data.court;
      if (data.initialSnapshot) {
        this.createPlayersFromSnapshot(data.initialSnapshot);
        this.controlledPlayerId = data.initialSnapshot.controlledPlayerId ?? null;
      }
    } else {
      this.createDemoPlayers();
    }
  }

  create(): void {
    /* ━ Fondo ━ */
    this.cameras.main.setBackgroundColor(COLORS.black);

    /* ━ Pista por capas ━ */
    this.courtGraphics = this.add.graphics();
    drawCourt(this.courtGraphics, this.court);

    /* ━ Indicador de selección (jugador controlado) ━ */
    this.selectionGraphics = this.add.graphics();
    this.selectionGraphics.setDepth(100);

    /* ━ Balón + sombra ━ */
    createBallTexture(this, 'ball');
    this.ballSprite = this.add.sprite(0, 0, 'ball').setDepth(50);
    this.ballShadow = this.add.sprite(0, 0, 'ball').setDepth(49);
    this.ballShadow.setTint(0x000000);
    this.ballShadow.setAlpha(0.4);

    /* ━ Cámara ━ */
    this.cameras.main.setBounds(
      0,
      0,
      this.court.bounds.max.x * SCALE,
      this.court.bounds.max.y * SCALE
    );

    /* ━ Posición del aro rival (para input táctil) ━ */
    this.opponentHoopScreenPos = {
      x: toScreenX(this.court.bounds.min.x + this.court.hoop.radius * 2 + 10),
      y: toScreenY(this.court.hoop.position.y),
    };

    /* ━ Input: teclado y puntero ━ */
    this.setupInput();
  }

  /* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
     Crear sprites de jugadores a partir de un snapshot real
   ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */
  private createPlayersFromSnapshot(snapshot: MatchSnapshot): void {
    snapshot.players.forEach((player) => this.addPlayerSprite(player));
    this.teammateIds = snapshot.players
      .filter((p) => p.teamId === snapshot.possessionTeamId)
      .map((p) => p.id);
  }

  /* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
     Jugadores de demostración (si no hay motor aún)
   ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */
  private createDemoPlayers(): void {
    const formations: Array<{
      id: string;
      teamId: string;
      number: number;
      x: number;
      y: number;
      role: 'PG' | 'SG' | 'SF' | 'PF' | 'C';
    }> = [
      { id: 'home-1', teamId: 'home', number: 1, x: 100, y: 250, role: 'PG' },
      { id: 'home-2', teamId: 'home', number: 2, x: 150, y: 200, role: 'SG' },
      { id: 'home-3', teamId: 'home', number: 3, x: 150, y: 300, role: 'SF' },
      { id: 'home-4', teamId: 'home', number: 4, x: 200, y: 180, role: 'PF' },
      { id: 'home-5', teamId: 'home', number: 5, x: 200, y: 320, role: 'C' },
      { id: 'away-1', teamId: 'away', number: 1, x: 840, y: 250, role: 'PG' },
      { id: 'away-2', teamId: 'away', number: 2, x: 790, y: 200, role: 'SG' },
      { id: 'away-3', teamId: 'away', number: 3, x: 790, y: 300, role: 'SF' },
      { id: 'away-4', teamId: 'away', number: 4, x: 740, y: 180, role: 'PF' },
      { id: 'away-5', teamId: 'away', number: 5, x: 740, y: 320, role: 'C' },
    ];

    formations.forEach((p) => {
      const kit = p.teamId === 'home' ? TEAM_KITS.home : TEAM_KITS.away;
      const textureKey = `player-${p.id}`;
      createPlayerTexture(this, textureKey, {
        number: p.number,
        jerseyColor: kit.jersey,
        shortsColor: kit.shorts,
        skinColor: kit.skin,
        controlled: p.id === 'home-1',
      });
      const sprite = this.add
        .sprite(toScreenX(p.x), toScreenY(p.y), textureKey)
        .setDepth(60);
      this.players.set(p.id, {
        id: p.id,
        sprite,
        target: { x: p.x, y: p.y },
        current: { x: p.x, y: p.y },
      });
      this.playerTextures.set(p.id, textureKey);
    });

    this.controlledPlayerId = 'home-1';
    this.teammateIds = formations.filter((p) => p.teamId === 'home').map((p) => p.id);
  }

  /* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
     Añadir un sprite de jugador individual
   ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */
  private addPlayerSprite(player: PlayerState): void {
    const kit = player.teamId === 'home' ? TEAM_KITS.home : TEAM_KITS.away;
    const textureKey = `player-${player.id}`;
    createPlayerTexture(this, textureKey, {
      number: player.number,
      jerseyColor: kit.jersey,
      shortsColor: kit.shorts,
      skinColor: kit.skin,
      controlled: player.isUserControlled,
    });

    const screen = toScreenVec(player.position);
    const sprite = this.add.sprite(screen.x, screen.y, textureKey).setDepth(60);

    this.players.set(player.id, {
      id: player.id,
      sprite,
      target: { ...player.position },
      current: { ...player.position },
    });
    this.playerTextures.set(player.id, textureKey);

    if (player.isUserControlled) {
      this.controlledPlayerId = player.id;
    }
  }

  /* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
     Establecer el snapshot objetivo (llamado por MatchScreen cada paso)
   ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */
  setSnapshot(snapshot: MatchSnapshot): void {
    this.targetSnapshot = snapshot;

    /* Actualizar IDs de posesión y compañero */
    if (snapshot.possessionTeamId) {
      this.teammateIds = snapshot.players
        .filter((p) => p.teamId === snapshot.possessionTeamId)
        .map((p) => p.id);
    }
    this.controlledPlayerId = snapshot.controlledPlayerId ?? null;

    /* Actualizar sprites existentes o crear nuevos */
    snapshot.players.forEach((player) => {
      const existing = this.players.get(player.id);
      if (existing) {
        existing.target = { ...player.position };
        /* Actualizar textura si cambia el estado de controlado */
        const isControlled = player.isUserControlled;
        const kit =
          player.teamId === 'home' ? TEAM_KITS.home : TEAM_KITS.away;
        const textureKey = `player-${player.id}`;
        if (!this.playerTextures.has(player.id) || isControlled) {
          createPlayerTexture(this, textureKey, {
            number: player.number,
            jerseyColor: kit.jersey,
            shortsColor: kit.shorts,
            skinColor: kit.skin,
            controlled: isControlled,
          });
          existing.sprite.setTexture(textureKey);
          this.playerTextures.set(player.id, textureKey);
        }
      } else {
        this.addPlayerSprite(player);
      }
    });

    /* Actualizar balón */
    if (snapshot.ball) {
      const screen = toScreenVec(snapshot.ball.position);
      this.ballSprite.setPosition(screen.x, screen.y);
      this.ballShadow.setPosition(screen.x, screen.y + 6);
    }
  }

  /* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
     Bucle de render: interpola y mueve cámara
   ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */
  update(_time: number, delta: number): void {
    const dt = delta / 1000;

    /* Avanzar factor de interpolación hacia el target */
    if (this.targetSnapshot && this.alpha < 1) {
      this.alpha = Math.min(1, this.alpha + dt * 10);
    }
    if (!this.targetSnapshot && this.alpha > 0) {
      this.alpha = Math.max(0, this.alpha - dt * 10);
    }

    /* ━ Interpolar jugadores ━ */
    this.players.forEach((playerSprite) => {
      const snapshotPlayer = this.targetSnapshot?.players.find(
        (p) => p.id === playerSprite.id
      );
      if (snapshotPlayer) {
        playerSprite.target = { ...snapshotPlayer.position };
      }

      /* Interpolación suave */
      playerSprite.current.x +=
        (playerSprite.target.x - playerSprite.current.x) * 0.25;
      playerSprite.current.y +=
        (playerSprite.target.y - playerSprite.current.y) * 0.25;

      const screen = toScreenVec(playerSprite.current);
      playerSprite.sprite.setPosition(screen.x, screen.y);

      /* Rotar según dirección de movimiento (facing) */
      const snapP = this.targetSnapshot?.players.find((p) => p.id === playerSprite.id);
      if (snapP) {
        const { x: fx, y: fy } = snapP.facing;
        if (Math.abs(fx) > 0.01 || Math.abs(fy) > 0.01) {
          const angle = Math.atan2(fy, fx);
          playerSprite.sprite.setRotation(angle);
        }
      }
    });

    /* ━ Balón y sombra ━ */
    if (this.targetSnapshot) {
      const ball = this.targetSnapshot.ball;
      updateBallSprite(this.ballSprite, this.ballShadow, {
        position: ball.position,
        height: ball.height,
      });
    }

    /* ━ Cámara: seguir balón o jugador controlado ━ */
    const cam = this.cameras.main;
    let targetX = this.court.bounds.max.x * SCALE / 2;
    let targetY = this.court.bounds.max.y * SCALE / 2;

    if (this.targetSnapshot) {
      const controlled = this.targetSnapshot.players.find(
        (p) => p.id === this.controlledPlayerId
      );
      const focus = controlled || this.targetSnapshot.ball;
      if (focus) {
        const pos = focus.position;
        targetX = toScreenX(pos.x);
        targetY = toScreenY(pos.y);
      }
    }

    if (cam) {
      cam.scrollX += (targetX - cam.scrollX - cam.width / 2) * this.camLerp;
      cam.scrollY += (targetY - cam.scrollY - cam.height / 2) * this.camLerp;
    }

    /* ━ Indicador de selección ━ */
    const controlledSnap = this.targetSnapshot?.players.find(
      (p) => p.id === this.controlledPlayerId
    );
    if (controlledSnap) {
      const pos = toScreenVec(controlledSnap.position);
      drawSelectionIndicator(this.selectionGraphics, pos.x, pos.y);
    } else {
      this.selectionGraphics.clear();
    }
  }

  /* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
     Input: teclado + puntero (delega en input.ts)
   ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */
  private setupInput(): void {
    /* Teclado (estados leídos por MatchScreen vía rAF) */
    this.input.keyboard.on('keydown', () => {
      /* Los eventos de presión se manejan en MatchScreen */
    });

    /* Puntero / táctil — notifica a MatchScreen vía evento */
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      this.events.emit('pointerdown', pointer.x, pointer.y);
    });
  }

  /* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
     Exponer datos para input táctil (usado por MatchScreen)
   ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */
  getTouchTargets(): Array<{
    type: 'teammate' | 'opponentHoop';
    id?: string;
    position: { x: number; y: number };
  }> {
    const targets: Array<{
      type: 'teammate' | 'opponentHoop';
      id?: string;
      position: { x: number; y: number };
    }> = [];

    if (this.targetSnapshot) {
      this.targetSnapshot.players.forEach((p) => {
        if (this.teammateIds.includes(p.id)) {
          const pos = toScreenVec(p.position);
          targets.push({ type: 'teammate', id: p.id, position: pos });
        }
      });
    }

    targets.push({
      type: 'opponentHoop',
      position: this.opponentHoopScreenPos,
    });

    return targets;
  }

  getControlledPlayerScreenPos(): { x: number; y: number } | null {
    const p = this.players.get(this.controlledPlayerId || '');
    if (!p) return null;
    return { x: p.current.x * SCALE, y: p.current.y * SCALE };
  }

  getCurrentSnapshot(): MatchSnapshot | null {
    return this.currentSnapshot;
  }

  setCurrentSnapshot(snapshot: MatchSnapshot | null): void {
    this.currentSnapshot = snapshot;
  }
}