import { COURT } from "./constants";
import type { Vec2 } from "./geometry";

/** Rejilla lógica invisible: 5 columnas × 8 filas sobre el campo de 320 × 480. */
export const GRID = {
  columns: 5,
  rows: 8,
  cellWidth: COURT.width / 5,
  cellHeight: COURT.height / 8,
} as const;

export interface Cell {
  readonly col: number;
  readonly row: number;
}

export function cellAt(pos: Vec2): Cell {
  return {
    col: clamp(Math.floor(pos.x / GRID.cellWidth), 0, GRID.columns - 1),
    row: clamp(Math.floor(pos.y / GRID.cellHeight), 0, GRID.rows - 1),
  };
}

export function cellCenter(cell: Cell): Vec2 {
  return {
    x: (cell.col + 0.5) * GRID.cellWidth,
    y: (cell.row + 0.5) * GRID.cellHeight,
  };
}

export function stepCell(cell: Cell, dc: number, dr: number): Cell | null {
  const next = { col: cell.col + dc, row: cell.row + dr };
  return isInside(next) ? next : null;
}

export function isInside(cell: Cell): boolean {
  return cell.col >= 0 && cell.col < GRID.columns && cell.row >= 0 && cell.row < GRID.rows;
}

/** Distancia de casillas incluyendo diagonales. */
export function cellDistance(a: Cell, b: Cell): number {
  return Math.max(Math.abs(a.col - b.col), Math.abs(a.row - b.row));
}

export function isAdjacent(a: Cell, b: Cell): boolean {
  return cellDistance(a, b) === 1;
}

export function sign(value: number): number {
  return value === 0 ? 0 : value > 0 ? 1 : -1;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
