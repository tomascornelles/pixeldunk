/* PixelDunk — Entrada de usuario (Fase 1) */
/* Convierte teclado y ratón/táctil a Command[] del motor. */
/* No contiene lógica deportiva, sólo traducción de entrada. */

import { Command } from '@/engine/types';

/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
   Estado del teclado
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */
export interface KeyboardState {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
  shoot: boolean;
  pass: boolean;
  changePlayer: boolean;
  pause: boolean;
}

export function createKeyboardHandler(): {
  state: KeyboardState;
  dispose: () => void;
} {
  const state: KeyboardState = {
    up: false,
    down: false,
    left: false,
    right: false,
    shoot: false,
    pass: false,
    changePlayer: false,
    pause: false,
  };

  const onKeyDown = (e: KeyboardEvent) => {
    switch (e.key) {
      case 'w':
      case 'W':
      case 'ArrowUp':
        state.up = true;
        break;
      case 's':
      case 'S':
      case 'ArrowDown':
        state.down = true;
        break;
      case 'a':
      case 'A':
      case 'ArrowLeft':
        state.left = true;
        break;
      case 'd':
      case 'D':
      case 'ArrowRight':
        state.right = true;
        break;
      case ' ':
        state.shoot = true;
        break;
      case 'e':
      case 'E':
        state.pass = true;
        break;
      case 'q':
      case 'Q':
        state.changePlayer = true;
        break;
      case 'p':
      case 'P':
        state.pause = true;
        break;
      default:
        break;
    }
  };

  const onKeyUp = (e: KeyboardEvent) => {
    switch (e.key) {
      case 'w':
      case 'W':
      case 'ArrowUp':
        state.up = false;
        break;
      case 's':
      case 'S':
      case 'ArrowDown':
        state.down = false;
        break;
      case 'a':
      case 'A':
      case 'ArrowLeft':
        state.left = false;
        break;
      case 'd':
      case 'D':
      case 'ArrowRight':
        state.right = false;
        break;
      case ' ':
        state.shoot = false;
        break;
      case 'e':
      case 'E':
        state.pass = false;
        break;
      case 'q':
      case 'Q':
        state.changePlayer = false;
        break;
      case 'p':
      case 'P':
        state.pause = false;
        break;
      default:
        break;
    }
  };

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);

  return {
    state,
    dispose: () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    },
  };
}

/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
   Conversión de teclado a Command[]
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */
export function keyboardToCommands(
  keyboard: KeyboardState,
  playerId: string | null,
  passTargetId: string | null
): Command[] {
  const commands: Command[] = [];

  if (!playerId) return commands;

  /* Movimiento continuo (WASD / flechas) */
  let dx = 0;
  let dy = 0;
  if (keyboard.up) dy = -1;
  if (keyboard.down) dy = 1;
  if (keyboard.left) dx = -1;
  if (keyboard.right) dx = 1;

  if (dx !== 0 || dy !== 0) {
    const len = Math.sqrt(dx * dx + dy * dy);
    commands.push({
      type: 'MOVE',
      playerId,
      direction: { x: dx / len, y: dy / len },
      speed: 5,
    });
  }

  /* Disparo (espacio) — un solo comando por presión se maneja en el bucle */
  if (keyboard.shoot) {
    commands.push({ type: 'SHOOT', playerId });
  }

  /* Pase (E) — necesita targetId */
  if (keyboard.pass && passTargetId) {
    commands.push({ type: 'PASS', targetId: passTargetId });
  }

  /* Cambio de jugador (Q) */
  if (keyboard.changePlayer) {
    commands.push({ type: 'SELECT_PLAYER', playerId });
  }

  /* Pausa (P) */
  if (keyboard.pause) {
    commands.push({ type: 'PAUSE' });
  }

  return commands;
}

/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
   Objetivo táctil (para resolver dónde se tocó)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */
export type TouchTargetType = 'teammate' | 'opponentHoop' | 'court';

export interface TouchTarget {
  type: TouchTargetType;
  id?: string; /* playerId si es teammate */
  position: { x: number; y: number }; /* coordenadas de pantalla */
}

/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
   Resolver toque/tap: toca compañero = PASS, toca canasta rival = SHOOT,
   toca espacio de pista = MOVE hacia ese punto.
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */
export function resolveTouch(
  touchX: number,
  touchY: number,
  targets: TouchTarget[],
  controlledPlayerId: string | null,
  controlledPlayerScreenPos: { x: number; y: number } | null,
  touchRadius: number = 70
): Command[] | null {
  if (!controlledPlayerId || !controlledPlayerScreenPos) return null;

  /* 1. Buscar compañero más cercano dentro del radio táctil (PASS) */
  let closestTeammate: { id: string; dist: number } | null = null;
  for (const target of targets) {
    if (target.type !== 'teammate' || !target.id) continue;
    const dx = touchX - target.position.x;
    const dy = touchY - target.position.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    if (dist < touchRadius && (!closestTeammate || dist < closestTeammate.dist)) {
      closestTeammate = { id: target.id, dist };
    }
  }

  if (closestTeammate) {
    return [{ type: 'PASS', targetId: closestTeammate.id }];
  }

  /* 2. Buscar canasta rival (SHOOT) */
  for (const target of targets) {
    if (target.type !== 'opponentHoop') continue;
    const dx = touchX - target.position.x;
    const dy = touchY - target.position.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    if (dist < touchRadius * 1.4) {
      return [{ type: 'SHOOT', playerId: controlledPlayerId }];
    }
  }

  /* 3. Tocar espacio de pista = MOVE hacia ese punto */
  const dx = touchX - controlledPlayerScreenPos.x;
  const dy = touchY - controlledPlayerScreenPos.y;
  const dist = Math.sqrt(dx * dx + dy * dy);
  if (dist > 10) {
    /* Dirección normalizada del jugador hacia el toque */
    return [
      {
        type: 'MOVE',
        playerId: controlledPlayerId,
        direction: { x: dx / dist, y: dy / dist },
        speed: 5,
      },
    ];
  }

  return null;
}

/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
   Handler de puntero (ratón + tactil) para el canvas de Phaser
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */
export interface PointerHandler {
  dispose: () => void;
  onPointerDown: (pointer: Phaser.Input.Pointer) => void;
}

export function createPointerHandler(
  onCommand: (commands: Command[]) => void,
  resolver: (
    x: number,
    y: number
  ) => Command[] | null
): PointerHandler {
  const onPointerDown = (pointer: Phaser.Input.Pointer) => {
    const cmds = resolver(pointer.x, pointer.y);
    if (cmds) onCommand(cmds);
  };

  return {
    dispose: () => {
      /* Phaser limpia sus propios listeners al destruir la escena */
    },
    onPointerDown,
  };
}