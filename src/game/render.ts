/* PixelDunk — Utilidades de render procedural (Fase 1) */
/* Colores, dibujo de pista y sprites pixel art sin assets externos. */
/* Todo generado en código con Phaser.Graphics / texturas dinámicas. */

import Phaser from 'phaser';
import { CourtGeometry, Vec2 } from '@/engine/types';

/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
   Paleta de colores (tokens de diseño, 16-bit 90s)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */
export const COLORS = {
  turquoise: 0x4ecdc4, /* acento dominante */
  coral: 0xff6b6b, /* acciones, alertas, visitante */
  gold: 0xffd93d, /* marcador destacado */
  cream: 0xf8f4e8, /* fondo, líneas */
  skyblue: 0x87ceeb, /* superficies secundarias */
  black: 0x0f172a, /* fondo de juego */
  white: 0xffffff,
  courtWood: 0x8b4513, /* suelo de madera */
  courtOuter: 0x2c3e50, /* exterior de la pista */
  ballOrange: 0xff8c00, /* balón */
  skin: 0xffe0b2, /* tono de piel */
} as const;

/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
   Geometría por defecto de la pista (unidades lógicas del motor)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */
export const DEFAULT_COURT: CourtGeometry = {
  bounds: { min: { x: 0, y: 0 }, max: { x: 940, y: 500 } },
  hoop: {
    position: { x: 920, y: 250 },
    height: 300,
    radius: 12,
  },
  threePointLine: {
    center: { x: 920, y: 250 },
    radius: 237,
    startAngle: -Math.PI / 2,
    endAngle: Math.PI / 2,
    straightDistance: 140,
  },
  centerCircle: { center: { x: 470, y: 250 }, radius: 60 },
  centerLine: { start: { x: 470, y: 0 }, end: { x: 470, y: 500 } },
  paint: {
    local: { min: { x: 850, y: 140 }, max: { x: 940, y: 360 } },
    visitor: { min: { x: 0, y: 140 }, max: { x: 90, y: 360 } },
  },
  restrictedArea: {
    local: { center: { x: 920, y: 250 }, radius: 40 },
    visitor: { center: { x: 20, y: 250 }, radius: 40 },
  },
};

/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
   Escala: 1 unidad lógica del motor = 4 píxeles de pantalla
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */
export const SCALE = 4;

export function toScreenX(x: number): number {
  return x * SCALE;
}
export function toScreenY(y: number): number {
  return y * SCALE;
}
export function toScreenVec(v: Vec2): Vec2 {
  return { x: v.x * SCALE, y: v.y * SCALE };
}

/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
   Dibujo de la pista por capas (procedural, sin assets externos)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */
export function drawCourt(
  graphics: Phaser.GameObjects.Graphics,
  court: CourtGeometry = DEFAULT_COURT
): void {
  const { min, max } = court.bounds;
  const w = (max.x - min.x) * SCALE;
  const h = (max.y - min.y) * SCALE;
  const ox = min.x * SCALE;
  const oy = min.y * SCALE;

  /* Capa 1: exterior (azul cielo oscuro) */
  graphics.fillStyle(COLORS.courtOuter, 1);
  graphics.fillRect(ox, oy, w, h);

  /* Capa 2: suelo de madera */
  graphics.fillStyle(COLORS.courtWood, 1);
  graphics.fillRect(ox + 40, oy + 40, w - 80, h - 80);

  /* Capa 3: zonas pintadas (crema semitransparente) */
  graphics.fillStyle(COLORS.cream, 0.3);
  graphics.fillRect(
    court.paint.local.min.x * SCALE,
    court.paint.local.min.y * SCALE,
    (court.paint.local.max.x - court.paint.local.min.x) * SCALE,
    (court.paint.local.max.y - court.paint.local.min.y) * SCALE
  );
  graphics.fillRect(
    court.paint.visitor.min.x * SCALE,
    court.paint.visitor.min.y * SCALE,
    (court.paint.visitor.max.x - court.paint.visitor.min.x) * SCALE,
    (court.paint.visitor.max.y - court.paint.visitor.min.y) * SCALE
  );

  /* Capa 4: líneas de la pista (crema) */
  graphics.lineStyle(5, COLORS.cream, 1);

  /* Límites exteriores de la pista */
  graphics.strokeRect(ox + 40, oy + 40, w - 80, h - 80);

  /* Línea central */
  graphics.lineBetween(
    court.centerLine.start.x * SCALE,
    court.centerLine.start.y * SCALE,
    court.centerLine.end.x * SCALE,
    court.centerLine.end.y * SCALE
  );

  /* Círculo central */
  graphics.strokeCircle(
    court.centerCircle.center.x * SCALE,
    court.centerCircle.center.y * SCALE,
    court.centerCircle.radius * SCALE
  );

  /* Arco de 3 puntos (lado local) */
  graphics.beginPath();
  graphics.arc(
    court.threePointLine.center.x * SCALE,
    court.threePointLine.center.y * SCALE,
    court.threePointLine.radius * SCALE,
    court.threePointLine.startAngle,
    court.threePointLine.endAngle,
    false
  );
  graphics.strokePath();

  /* Aros (canastas) — coral */
  graphics.lineStyle(7, COLORS.coral, 1);
  graphics.strokeCircle(
    court.hoop.position.x * SCALE,
    court.hoop.position.y * SCALE,
    court.hoop.radius * SCALE
  );
  graphics.strokeCircle(
    court.bounds.min.x + court.hoop.radius * 2 + 10,
    court.hoop.position.y * SCALE,
    court.hoop.radius * SCALE
  );
}

/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
   Sprites procedurales pixel art (jugadores, balón, sombra)
   Todo dibujado con Graphics y convertido a textura dinámica.
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */

export interface PlayerSpriteConfig {
  number: number;
  jerseyColor: number;
  shortsColor: number;
  skinColor?: number;
  controlled?: boolean;
}

/* Genera una textura pixel art de un jugador (32×64 px, grid 4×4 px) */
export function createPlayerTexture(
  scene: Phaser.Scene,
  key: string,
  config: PlayerSpriteConfig
): void {
  const g = scene.make.graphics({ x: 0, y: 0 });
  const { number, jerseyColor, shortsColor, skinColor = COLORS.skin, controlled = false } = config;
  const w = 32;
  const h = 64;
  const cx = w / 2;
  const px = 4; /* tamaño de píxel del estilo 16-bit */

  /* Cabeza */
  g.fillStyle(skinColor, 1);
  g.fillRect(cx - 8, 8, 16, 12);
  /* Cabello */
  g.fillStyle(COLORS.black, 1);
  g.fillRect(cx - 8, 8, 16, 4);

  /* Cuerpo (camiseta) */
  g.fillStyle(jerseyColor, 1);
  g.fillRect(cx - 12, 20, 24, 24);

  /* Número en la camiseta */
  const numColor =
    jerseyColor < 0x444444 ? COLORS.cream : COLORS.black;
  drawPixelNumber(g, cx - 6, 24, number, px, numColor);

  /* Pantalón */
  g.fillStyle(shortsColor, 1);
  g.fillRect(cx - 10, 44, 20, 14);

  /* Piernas */
  g.fillStyle(skinColor, 1);
  g.fillRect(cx - 8, 58, 8, 6);
  g.fillRect(cx, 58, 8, 6);

  /* Bordes del jugador (estilo pixel art, sin radius) */
  g.lineStyle(2, COLORS.black, 1);
  g.strokeRect(cx - 12, 20, 24, 24);
  g.strokeRect(cx - 10, 44, 20, 14);

  /* Indicador de jugador controlado (borde turquesa brillante) */
  if (controlled) {
    g.lineStyle(3, COLORS.turquoise, 1);
    g.strokeRect(0, 0, w, h);
  }

  g.generateTexture(key, w, h);
}

/* Dibuja un número de un dígito en matriz pixel 5×3 simplificada */
function drawPixelNumber(
  g: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  n: number,
  px: number,
  color: number
): void {
  g.fillStyle(color, 1);
  const digits: Record<number, number[][]> = {
    0: [
      [1, 1, 1],
      [1, 0, 1],
      [1, 0, 1],
      [1, 1, 1],
    ],
    1: [
      [0, 1, 0],
      [0, 1, 0],
      [0, 1, 0],
      [0, 1, 0],
    ],
    2: [
      [1, 1, 1],
      [0, 0, 1],
      [1, 1, 1],
      [1, 0, 0],
    ],
    3: [
      [1, 1, 1],
      [0, 0, 1],
      [1, 1, 1],
      [0, 0, 1],
    ],
    4: [
      [1, 0, 1],
      [1, 0, 1],
      [1, 1, 1],
      [0, 0, 1],
    ],
    5: [
      [1, 1, 1],
      [1, 0, 0],
      [1, 1, 1],
      [0, 0, 1],
    ],
    6: [
      [1, 1, 1],
      [1, 0, 0],
      [1, 1, 1],
      [1, 0, 1],
    ],
    7: [
      [1, 1, 1],
      [0, 0, 1],
      [0, 1, 0],
      [0, 1, 0],
    ],
    8: [
      [1, 1, 1],
      [1, 0, 1],
      [1, 1, 1],
      [1, 0, 1],
    ],
    9: [
      [1, 1, 1],
      [1, 0, 1],
      [1, 1, 1],
      [0, 0, 1],
    ],
  };
  const grid = digits[n] || digits[0];
  for (let row = 0; row < grid.length; row++) {
    for (let col = 0; col < grid[row].length; col++) {
      if (grid[row][col]) {
        g.fillRect(x + col * px, y + row * px, px, px);
      }
    }
  }
}

/* Crea textura del balón con sombra integrada */
export function createBallTexture(scene: Phaser.Scene, key: string): void {
  const g = scene.make.graphics({ x: 0, y: 0 });
  const r = 12;
  const cx = r;
  const cy = r + 4; /* espacio para la sombra debajo */

  /* Sombra elíptica proyectada en el suelo */
  g.fillStyle(0x000000, 0.4);
  g.fillEllipse(cx, cy + 6, r * 1.6, 5);

  /* Balón (naranja) */
  g.fillStyle(COLORS.ballOrange, 1);
  g.fillCircle(cx, cy, r);

  /* Líneas del balón (negro) */
  g.lineStyle(3, COLORS.black, 1);
  g.strokeCircle(cx, cy, r);
  g.lineBetween(cx - r, cy, cx + r, cy);
  g.lineBetween(cx, cy - r, cx, cy + r);

  /* Brillo */
  g.fillStyle(COLORS.white, 0.6);
  g.fillCircle(cx - 4, cy - 4, 4);

  g.generateTexture(key, r * 2, r * 2 + 12);
}

/* Actualiza un sprite de balón y su sombra según altura */
export function updateBallSprite(
  ball: Phaser.GameObjects.Sprite,
  shadow: Phaser.GameObjects.Sprite,
  ballState: { position: Vec2; height: number }
): void {
  const screen = toScreenVec(ballState.position);
  const lift = Math.min(ballState.height / 100, 1) * 40; /* elevación máxima 40 px */

  ball.setPosition(screen.x, screen.y - lift);
  ball.setScale(1 + lift / 200);

  const shadowScale = 1 + ballState.height / 200;
  shadow.setPosition(screen.x, screen.y + 6);
  shadow.setScale(shadowScale);
  shadow.setAlpha(0.35 + ballState.height / 500);
}

/* Dibuja indicador de selección sobre el jugador controlado */
export function drawSelectionIndicator(
  graphics: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  radius: number = 18
): void {
  graphics.clear();
  graphics.lineStyle(3, COLORS.turquoise, 1);
  graphics.strokeCircle(x, y, radius);
  graphics.fillStyle(COLORS.turquoise, 0.2);
  graphics.fillCircle(x, y, radius);
}

/* Colores de equipación por defecto para los dos equipos */
export const TEAM_KITS = {
  home: { jersey: 0x1e3a8a, shorts: 0xffffff, skin: COLORS.skin }, /* azul oscuro */
  away: { jersey: 0xbe123c, shorts: 0x000000, skin: COLORS.skin }, /* coral oscuro */
} as const;