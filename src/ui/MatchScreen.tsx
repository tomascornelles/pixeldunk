/* PixelDunk — Pantalla del partido (Fase 1) */
/* Integra Phaser (GameScene) + HUD (React) + bucle fijo 60 Hz con acumulador. */
/* step(state, 1/60, commands, intents). Los intents vienen de src/ai/decide.ts */
/* si existe; si no, array vacío. La UI lee snapshots; nunca implementa lógica */
/* deportiva en React. */

import { useEffect, useRef, useCallback } from 'react';
import Phaser from 'phaser';
import { GameScene } from '@/game/GameScene';
import { useMatchStore } from '@/state/useMatchStore';
import { HUD } from '@/ui/HUD';
import {
  createKeyboardHandler,
  keyboardToCommands,
  createPointerHandler,
  resolveTouch,
  type TouchTarget,
  type PointerHandler,
} from '@/game/input';
import {
  MatchSnapshot,
  Command,
  Intent,
  MatchConfig,
  PlayerState,
} from '@/engine/types';

/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
   Tipos del motor (contrato asumido; las implementaciones las aportan
   los agentes `gameplay` y `basketball-ai` en fases posteriores)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */
export interface MotorCreateMatch {
  (config: MatchConfig): { snapshot: MatchSnapshot; version: number };
}
export interface MotorStep {
  (
    state: { snapshot: MatchSnapshot; version: number },
    dt: number,
    commands: readonly Command[],
    intents: readonly Intent[]
  ): MatchSnapshot;
}
export interface DecideIntents {
  (
    snapshot: MatchSnapshot,
    difficulty: string,
    rng: () => number
  ): Intent[];
}

/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
   Intento dinámico de importar motor e IA (fallback silencioso si no existen)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */
async function loadEngine(): Promise<{
  createMatch: MotorCreateMatch | null;
  step: MotorStep | null;
  decideIntents: DecideIntents | null;
}> {
  let createMatch: MotorCreateMatch | null = null;
  let step: MotorStep | null = null;
  let decideIntents: DecideIntents | null = null;

  try {
    const mod = await import('@/engine/index');
    if (typeof mod.createMatch === 'function') createMatch = mod.createMatch;
    if (typeof mod.step === 'function') step = mod.step;
  } catch {
    /* Motor aún no implementado (agente `gameplay`) */
  }

  try {
    const mod = await import('@/ai/decide');
    if (typeof mod.decideIntents === 'function') decideIntents = mod.decideIntents;
  } catch {
    /* IA aún no implementada (agente `basketball-ai`) */
  }

  return { createMatch, step, decideIntents };
}

/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
   Configuración por defecto del partido
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */
const DEFAULT_CONFIG: MatchConfig = {
  homeTeamId: 'home',
  awayTeamId: 'away',
  courtId: 'default',
  quarterLengthSeconds: 600,
  difficulty: 'normal',
  seed: 42,
};

/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
   Snapshot de demostración (si el motor no está disponible)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */
function createDemoSnapshot(): MatchSnapshot {
  const players: PlayerState[] = [];
  const roles: Array<'PG' | 'SG' | 'SF' | 'PF' | 'C'> = [
    'PG', 'SG', 'SF', 'PF', 'C',
  ];
  const attrs = {
    shooting: 70, speed: 75, passing: 70, defense: 65, dunk: 60, rebound: 65,
  };

  for (let i = 0; i < 5; i++) {
    players.push({
      id: `home-${i + 1}`,
      teamId: 'home',
      number: i + 1,
      position: { x: 100 + i * 50, y: 250 + (i % 2) * 60 - 30 },
      velocity: { x: 0, y: 0 },
      facing: { x: 1, y: 0 },
      attributes: attrs,
      role: roles[i],
      animationState: 'idle',
      isUserControlled: i === 0,
    });
  }
  for (let i = 0; i < 5; i++) {
    players.push({
      id: `away-${i + 1}`,
      teamId: 'away',
      number: i + 1,
      position: { x: 840 - i * 50, y: 250 + (i % 2) * 60 - 30 },
      velocity: { x: 0, y: 0 },
      facing: { x: -1, y: 0 },
      attributes: attrs,
      role: roles[i],
      animationState: 'idle',
      isUserControlled: false,
    });
  }

  return {
    phase: 'playing',
    quarter: 1,
    clockSeconds: 600,
    score: { home: 0, away: 0 },
    possessionTeamId: 'home',
    players,
    ball: {
      position: { x: 470, y: 250 },
      height: 0,
      velocity: { x: 0, y: 0 },
      ownerId: 'home-1',
      state: 'held',
    },
    controlledPlayerId: 'home-1',
    statistics: {
      home: { points: 0, fieldGoalsMade: 0, fieldGoalsAttempted: 0, threePointersMade: 0, threePointersAttempted: 0, freeThrowsMade: 0, freeThrowsAttempted: 0, rebounds: 0, offensiveRebounds: 0, defensiveRebounds: 0, assists: 0, steals: 0, blocks: 0, turnovers: 0, personalFouls: 0 },
      away: { points: 0, fieldGoalsMade: 0, fieldGoalsAttempted: 0, threePointersMade: 0, threePointersAttempted: 0, freeThrowsMade: 0, freeThrowsAttempted: 0, rebounds: 0, offensiveRebounds: 0, defensiveRebounds: 0, assists: 0, steals: 0, blocks: 0, turnovers: 0, personalFouls: 0 },
    },
    events: [
      {
        id: 'evt-1',
        timestamp: 0,
        type: 'quarterStart',
        teamId: 'home',
        description: 'Inicio del partido',
      },
    ],
    sequence: 0,
  };
}

/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
   Componente principal
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */
export function MatchScreen(): JSX.Element {
  const canvasRef = useRef<HTMLDivElement>(null);
  const gameRef = useRef<Phaser.Game | null>(null);
  const sceneRef = useRef<GameScene | null>(null);
  const rafRef = useRef<number | null>(null);
  const keyboardRef = useRef<ReturnType<typeof createKeyboardHandler> | null>(
    null
  );
  const pointerHandlerRef = useRef<
    ReturnType<typeof createPointerHandler> | null
  >(null);

  const simStateRef = useRef<{
    snapshot: MatchSnapshot;
    version: number;
  } | null>(null);
  const accumulatorRef = useRef(0);
  const lastTimeRef = useRef(0);
  let gameSceneInitData;
  const engineRef = useRef<{
    createMatch: MotorCreateMatch | null;
    step: MotorStep | null;
    decideIntents: DecideIntents | null;
  } | null>(null);
  const commandsRef = useRef<Command[]>([]);
  const justPressedRef = useRef<Set<string>>(new Set());

  const DT = 1 / 60;
  const MAX_STEPS = 5;

  /* ━ Inicializar motor e IA ━ */
  useEffect(() => {
    loadEngine().then((engine) => {
      engineRef.current = engine;
      startMatch(engine);
    });
  }, []);

  const startMatch = useCallback(
    (engine: {
      createMatch: MotorCreateMatch | null;
      step: MotorStep | null;
      decideIntents: DecideIntents | null;
    }) => {
      let snapshot: MatchSnapshot;

      if (engine.createMatch) {
        const state = engine.createMatch(DEFAULT_CONFIG);
        snapshot = state.snapshot;
        simStateRef.current = { snapshot, version: state.version };
      } else {
        snapshot = createDemoSnapshot();
        simStateRef.current = { snapshot, version: 0 };
      }

      useMatchStore.setState({ snapshot });

      /* Pasar datos a GameScene antes de crear el juego Phaser */
      gameSceneInitData = { initialSnapshot: snapshot };

      /* Inicializar Phaser */
      if (!gameRef.current && canvasRef.current) {
        const game = new Phaser.Game({
          type: Phaser.AUTO,
          parent: canvasRef.current,
          width: '100%',
          height: '100%',
          backgroundColor: '#0f172a',
          scene: GameScene,
        });
        gameRef.current = game;
        sceneRef.current = game.scene
          .getScene('GameScene') as unknown as GameScene;
      }

      /* Inicializar input de teclado */
      keyboardRef.current = createKeyboardHandler();

      /* Inicializar input de puntero */
      pointerHandlerRef.current = createPointerHandler(
        (cmds: Command[]) => {
          cmds.forEach((cmd: Command) => {
            commandsRef.current.push(cmd);
          });
        },
        (x: number, y: number) => {
          const scene = sceneRef.current;
          if (!scene || !simStateRef.current) return null;
          const targets: TouchTarget[] = scene.getTouchTargets();
          const controlledPos = scene.getControlledPlayerScreenPos();
          return resolveTouch(
            x,
            y,
            targets,
            simStateRef.current.snapshot.controlledPlayerId ?? null,
            controlledPos
          );
        }
      );

      /* Registrar puntero en la escena de Phaser */
      const scene = sceneRef.current;
      if (scene && pointerHandlerRef.current) {
        scene.input.on(
          'pointerdown',
          (pointer: Phaser.Input.Pointer) => {
            const cmds = pointerHandlerRef.current!.onPointerDown(pointer);
            if (cmds) {
              cmds.forEach((cmd) => {
                commandsRef.current.push(cmd);
              });
            }
          }
        );
      }

      /* Teclado: capturar eventos de presión (edge-triggered) */
      const onKeyDown = (e: KeyboardEvent) => {
        if (e.key !== 'F5') {
          justPressedRef.current.add(e.key.toLowerCase());
        }
      };
      window.addEventListener('keydown', onKeyDown);

      /* Iniciar bucle de simulación */
      lastTimeRef.current = performance.now();
      if (rafRef.current === null) {
        rafRef.current = requestAnimationFrame(loop);
      }
    },
    []
  );

  /* ━ Bucle fijo 60 Hz con acumulador ━ */
  const loop = useCallback(
    (currentTime: number) => {
      const frameTime = currentTime / 1000;
      const deltaTime = frameTime - lastTimeRef.current;
      lastTimeRef.current = frameTime;

      accumulatorRef.current += deltaTime;

      /* Teclado: comandos continuos (movimiento) */
      const kb = keyboardRef.current;
      const sim = simStateRef.current;
      if (kb && sim) {
        const controlledId = sim.snapshot.controlledPlayerId;
        if (controlledId) {
          const moveCmds = keyboardToCommands(
            kb.state,
            controlledId,
            null
          );
          moveCmds.forEach((cmd) => {
            commandsRef.current.push(cmd);
          });
        }

        /* Comandos edge-triggered (una sola vez por presión) */
        const justPressed = justPressedRef.current;
        if (justPressed.has('space')) {
          if (controlledId) {
            commandsRef.current.push({ type: 'SHOOT', playerId: controlledId });
          }
          justPressed.delete('space');
        }
        if (justPressed.has('e')) {
          if (controlledId) {
            const teammate = sim.snapshot.players.find(
              (p) =>
                p.teamId === sim.snapshot.possessionTeamId &&
                p.id !== controlledId
            );
            if (teammate) {
              commandsRef.current.push({ type: 'PASS', targetId: teammate.id });
            }
          }
          justPressed.delete('e');
        }
        if (justPressed.has('q')) {
          if (controlledId) {
            commandsRef.current.push({ type: 'SELECT_PLAYER', playerId: controlledId });
          }
          justPressed.delete('q');
        }
        if (justPressed.has('p')) {
          commandsRef.current.push({ type: 'PAUSE' });
          justPressed.delete('p');
        }
      }

      /* Pasos de simulación (máximo 5 por frame) */
      let steps = 0;
      while (
        accumulatorRef.current >= DT &&
        steps < MAX_STEPS &&
        simStateRef.current
      ) {
        const commands = [...commandsRef.current];
        commandsRef.current = [];

        const intents: Intent[] = [];
        if (
          engineRef.current?.step &&
          engineRef.current?.decideIntents &&
          simStateRef.current
        ) {
          try {
            const aiIntents = engineRef.current.decideIntents(
              simStateRef.current.snapshot,
              'normal',
              Math.random
            );
            intents.push(...aiIntents);
          } catch {
            /* IA falló, continuar sin intents */
          }
        }

        if (engineRef.current?.step && simStateRef.current) {
          const nextSnapshot = engineRef.current.step(
            simStateRef.current,
            DT,
            commands,
            intents
          );
          simStateRef.current = {
            snapshot: nextSnapshot,
            version: simStateRef.current.version + 1,
          };
          useMatchStore.setState({ snapshot: nextSnapshot });
          sceneRef.current?.setSnapshot(nextSnapshot);
        } else {
          useMatchStore.setState({ snapshot: simStateRef.current.snapshot });
          sceneRef.current?.setSnapshot(simStateRef.current.snapshot);
        }

        accumulatorRef.current -= DT;
        steps++;
      }

      rafRef.current = requestAnimationFrame(loop);
    },
    [] /* eslint-disable-line react-hooks/exhaustive-deps */
  );

  /* ━ Acciones contextuales del HUD ━ */
  const handlePass = useCallback(
    (targetId: string) => {
      commandsRef.current.push({ type: 'PASS', targetId });
    },
    []
  );

  const handleShoot = useCallback(
    (playerId: string) => {
      commandsRef.current.push({ type: 'SHOOT', playerId });
    },
    []
  );

  const handlePause = useCallback(() => {
    commandsRef.current.push({ type: 'PAUSE' });
    useMatchStore.setState((s) => ({ isPaused: !s.isPaused }));
  }, []);

  const handleChangePlayer = useCallback(() => {
    commandsRef.current.push({ type: 'SELECT_PLAYER', playerId: '' });
  }, []);

  /* ━ Reiniciar partido (F5 o botón Actualizar) ━ */
  const resetMatch = useCallback(async () => {
    if (window.confirm('¿Reiniciar el partido actual? Se perderá el estado actual y cargará uno nuevo.')) {
      // Cancelar el loop de animación actual
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }

      // Cargar motor e IA
      const engine = await loadEngine();
      engineRef.current = engine;

      // Reiniciar partida
      startMatch(engine);
    }
  }, []);

  const handleRefresh = useCallback(() => {
    void resetMatch();
  }, [resetMatch]);

  /* F5 reinicia el partido en lugar de recargar la página */
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'F5') {
        e.preventDefault();
        void resetMatch();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [resetMatch]);

  /* ━ Limpiar al desmontar ━ */
  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
      }
      keyboardRef.current?.dispose();
      if (gameRef.current) {
        gameRef.current.destroy(true);
      }
    };
  }, []);

  /* ━ Render ━ */
  return (
    <div className="match-container">
      <div ref={canvasRef} id="game-canvas" />
      <HUD
        onPause={handlePause}
        onChangePlayer={handleChangePlayer}
        onPass={handlePass}
        onShoot={handleShoot}
        onRefresh={handleRefresh}
      />
      {/* Botón de actualización forzada (F5 también reinicia) */}
      <button
        onClick={resetMatch}
        className="refresh-button"
        aria-label="Actualizar / reiniciar partido (F5)"
      >
        Actualizar
      </button>
    </div>
  );
}
