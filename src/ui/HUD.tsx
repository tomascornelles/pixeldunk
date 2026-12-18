/* PixelDunk — HUD del partido (Fase 1) */
/* React component: marcador, reloj, cuarto, posesión, jugador controlado, */
/* acciones contextuales. Legible en móvil. Lee snapshots de Zustand. */

import { useMatchStore } from '@/state/useMatchStore';
import { VERSION_LABEL } from '@/version';

interface HUDProps {
  onPause: () => void;
  onChangePlayer: () => void;
  onPass: (targetId: string) => void;
  onShoot: (playerId: string) => void;
  onRefresh: () => void;
}

export function HUD({
  onPause,
  onChangePlayer,
  onPass,
  onShoot,
  onRefresh,
}: HUDProps): JSX.Element {
  const snapshot = useMatchStore((s) => s.snapshot);
  const isPaused = useMatchStore((s) => s.isPaused);
  const controlledPlayerId = useMatchStore((s) => s.snapshot?.controlledPlayerId ?? null);

  if (!snapshot) {
    return (
      <div className="hud">
        <div className="hud-top">
          <div className="scoreboard">
            <div className="score-team">
              <span className="score-name">HOME</span>
              <span className="score-value">--</span>
            </div>
            <div className="score-team">
              <span className="score-name">AWAY</span>
              <span className="score-value">--</span>
            </div>
          </div>
          <div className="clock">--:--</div>
        </div>
        <div className="hud-mid">
          <span className="quarter-badge">CUARTO --</span>
          <span className="possession-badge">POSSESSION: --</span>
        </div>
        <div className="hud-bottom">
          <span className="controlled-player">Jugador: --</span>
          <div className="contextual-actions">
            <button className="touch-btn action" disabled onClick={onPause}>
              PAUSA
            </button>
          </div>
        </div>
      </div>
    );
  }

  const { score, quarter, clockSeconds, possessionTeamId, players, events } = snapshot;
  const controlledPlayer = players.find((p) => p.id === controlledPlayerId);
  const possessionTeam = possessionTeamId === 'home' ? 'HOME' : possessionTeamId === 'away' ? 'AWAY' : '--';

  /* Formatear el reloj MM:SS */
  const minutes = Math.floor(clockSeconds / 60);
  const seconds = Math.floor(clockSeconds % 60);
  const clockText = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;

  const canShoot = controlledPlayer ? snapshot.ball.ownerId === controlledPlayerId : false;
  const canPass = controlledPlayer ? snapshot.ball.ownerId === controlledPlayerId : false;

  return (
    <div className="hud">
      <div className="hud-top">
        <div className="scoreboard">
          <div className="score-team">
            <span className="score-name">HOME</span>
            <span className="score-value">{score.home}</span>
          </div>
          <div className="score-team">
            <span className="score-name">AWAY</span>
            <span className="score-value">{score.away}</span>
          </div>
        </div>
        <div className="clock">{clockText}</div>
      </div>

      <div className="hud-mid">
        <span className="quarter-badge">CUARTO {quarter}</span>
        <span className="possession-badge">POSSESSION: {possessionTeam}</span>
      </div>

      <div className="hud-bottom">
        <span className="controlled-player">
          {controlledPlayer ? `#${controlledPlayer.number}` : '--'}
        </span>
        <div className="contextual-actions">
          {canShoot && (
            <button
              className="touch-btn action"
              onClick={() => onShoot(controlledPlayerId!)}
              disabled={isPaused}
            >
              TIRAR
            </button>
          )}
          {canPass && (
            <button
              className="touch-btn action"
              onClick={() => onPass('nearest-teammate')}
              disabled={isPaused}
            >
              PASE
            </button>
          )}
          <button
            className="touch-btn change-player"
            onClick={onChangePlayer}
            disabled={isPaused}
          >
            CAMBIAR
          </button>
          <button
            className="touch-btn refresh"
            onClick={onRefresh}
            aria-label="Actualizar / reiniciar partido"
          >
            ACTUALizar
          </button>
          <button
            className="touch-btn pause"
            onClick={onPause}
          >
            {isPaused ? 'REANUDAR' : 'PAUSA'}
          </button>
        </div>
      </div>

      {/* Versión visible en pantalla */}
      <div
        style={{
          position: 'absolute',
          bottom: 8,
          right: 8,
          fontFamily: 'Courier New, monospace',
          fontSize: '10px',
          color: 'rgba(248, 244, 232, 0.4)',
          pointerEvents: 'none',
        }}
      >
        {VERSION_LABEL}
      </div>
    </div>
  );
}
