// Genera los PNG y el team.json de cada equipo listado en tools/teams.json.
// Camisetas: a partir de tools/templates/player.svg, en sus tres equipaciones.
// Campos: dibujados aquí mismo.
// Ejecutar: node tools/generate-team-assets.mjs
import { deflateSync } from "node:zlib";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = join(HERE, "..", "public", "assets", "teams");
const TEAMS = JSON.parse(readFileSync(join(HERE, "teams.json"), "utf8"));
const TEMPLATE = readFileSync(join(HERE, "templates", "player.svg"), "utf8");

/** Color exterior del campo. Configurable. */
const OUTER_COLOR = "#c48a50";
const WOOD = "#c8925a";
const WOOD_STRIPE = "#b87d45";
const INK = "#1f2937";
const WHITE = "#ffffff";
const BLACK = "#111827";

/** Colores de la plantilla que se sustituyen. */
const SLOT_WHITE = "rgb(255, 255, 255)";
const SLOT_TEAM = "rgb(207, 7, 66)";
const SLOT_BLACK = "rgb(0, 0, 0)";

/** Quita el bloque <style> (tipografías remotas) para que el rasterizado sea local. */
const STRIPPED = TEMPLATE.replace(/<style>[\s\S]*?<\/style>/, "");

/** Cada equipación define qué color va en cada ranura de la plantilla. */
const KITS = {
  association: (team, accent) => ({ body: WHITE, team, dark: accent ?? BLACK }),
  icon: (team, accent) => ({ body: team, team: accent ?? WHITE, dark: accent ? WHITE : BLACK }),
  statement: (team, accent) => ({ body: accent ?? BLACK, team, dark: WHITE }),
};

function kitSvg({ body, team, dark }) {
  return STRIPPED.split(SLOT_WHITE).join(body)
    .split(SLOT_TEAM).join(team)
    .split(SLOT_BLACK).join(dark);
}

const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}

function encodePng(w, h, px) {
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) {
    Buffer.from(px.buffer, y * w * 4, w * 4).copy(raw, y * (w * 4 + 1) + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

class Canvas {
  constructor(w, h) {
    this.w = w;
    this.h = h;
    this.px = new Uint8Array(w * h * 4);
  }
  put(x, y, c) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const i = (y * this.w + x) * 4;
    this.px[i] = c[0];
    this.px[i + 1] = c[1];
    this.px[i + 2] = c[2];
    this.px[i + 3] = 255;
  }
  rect(x, y, w, h, c) {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) this.put(i, j, c);
  }
  frame(x, y, w, h, t, c) {
    this.rect(x, y, w, t, c);
    this.rect(x, y + h - t, w, t, c);
    this.rect(x, y, t, h, c);
    this.rect(x + w - t, y, t, h, c);
  }
  ring(cx, cy, r, t, c) {
    for (let y = cy - r - t; y <= cy + r + t; y++) {
      for (let x = cx - r - t; x <= cx + r + t; x++) {
        const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
        if (d >= r - t / 2 && d <= r + t / 2) this.put(x, y, c);
      }
    }
  }
  png() {
    return encodePng(this.w, this.h, this.px);
  }
}

function drawCourt(linesHex) {
  const c = new Canvas(320, 480);
  const L = hex(linesHex);
  c.rect(0, 0, 320, 480, hex(OUTER_COLOR));
  c.rect(16, 16, 288, 448, hex(WOOD));
  for (let y = 48; y < 448; y += 32) c.rect(16, y, 288, 2, hex(WOOD_STRIPE));
  c.frame(16, 16, 288, 448, 3, L);
  c.rect(16, 238, 288, 3, L);
  c.ring(160, 240, 36, 3, L);
  c.frame(120, 16, 80, 80, 3, L);
  c.frame(120, 384, 80, 80, 3, L);
  c.rect(140, 18, 40, 4, hex(INK));
  c.rect(152, 28, 16, 3, L);
  c.rect(140, 458, 40, 4, hex(INK));
  c.rect(152, 449, 16, 3, L);
  return c.png();
}

for (const team of TEAMS) {
  const dir = join(OUT, team.id);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "team.json"), JSON.stringify({ name: team.name }, null, 2) + "\n");
  writeFileSync(join(dir, "court.png"), drawCourt(team.lines ?? team.color));
  for (const [kit, colors] of Object.entries(KITS)) {
    const png = await sharp(Buffer.from(kitSvg(colors(team.color, team.accent)))).resize(32, 32).png().toBuffer();
    writeFileSync(join(dir, `${kit}.png`), png);
  }
}
console.log(`[teams] generados ${TEAMS.length} equipos`);
