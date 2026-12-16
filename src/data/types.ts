/**
 * PixelDunk — Contratos de datos (Fase 1).
 *
 * Define Team, Player, Uniform y Court con la bandera original/personalizado
 * y los campos de docs/DATA_MODEL.md. Los atributos usan la escala 1-100.
 *
 * Este archivo NO depende de React, Phaser ni del motor. Es la fuente de
 * verdad de los tipos de datos del juego.
 *
 * Responsable: agente `architect` con soporte de `teams-data`.
 */

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Origen de los datos
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

export type DataOrigin = 'original' | 'custom';

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Equipo
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

export interface Team {
  id: string;
  nombre: string;
  conferencia: 'Este' | 'Oeste';
  division: 'Atlántica' | 'Central' | 'Sureste' | 'Noroeste' | 'Pacífico' | 'Suroeste';
  /** Colores principales del equipo (formato hexadecimal o nombre de paleta). */
  colores: {
    primario: string;
    secundario: string;
    terciario?: string;
  };
  /** Ruta o identificador del emblema del equipo. */
  emblema: string;
  /** Plantilla de jugadores del equipo. */
  plantilla: readonly Player[];
  /** Equipaciones disponibles del equipo. */
  equipaciones: readonly Uniform[];
  /** Si es un equipo original (incluido) o personalizado (creado por el usuario). */
  origen: DataOrigin;
  /** Fecha de creación (para equipos personalizados). */
  createdAt?: number;
  /** Fecha de última modificación. */
  updatedAt?: number;
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Jugador
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

export interface Player {
  id: string;
  nombre: string;
  dorsal: number;
  /** Posición en la pista. */
  posicion: 'Base' | 'Escolta' | 'Alero' | 'Ala-pívot' | 'Pívot';
  /** Atributos del jugador, escala 1-100. */
  atributos: {
    tiro: number;
    velocidad: number;
    pase: number;
    defensa: number;
    mate: number;
    rebote: number;
  };
  /** Ruta o identificador del sprite del jugador. */
  sprite: string;
  /** Origen del jugador. */
  origen: DataOrigin;
  createdAt?: number;
  updatedAt?: number;
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Equipación
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

export interface Uniform {
  id: string;
  /** Plantilla o nombre de la equipación (local, visitante, alternativa, etc.). */
  plantilla: string;
  /** Colores de la equipación. */
  colores: {
    camiseta: string;
    pantalón: string;
    detalles: string;
    números: string;
  };
  nombre: string;
  origen: DataOrigin;
  /** ID del equipo al que pertenece esta equipación. */
  teamId: string;
  createdAt?: number;
  updatedAt?: number;
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Pista
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

export interface Court {
  id: string;
  nombre: string;
  /** Colores por capa de la pista. */
  colores: {
    suelo: string;
    líneas: string;
    exterior: string;
    zonas: string;
    semicírculos: string;
    círculoCentral: string;
    líneaCentral: string;
  };
  origen: DataOrigin;
  /** Ruta o identificador del asset de la pista (imagen o sprite). */
  asset: string;
  createdAt?: number;
  updatedAt?: number;
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Utilidades de tipo
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

export type PlayerRoleData = Player['posicion'];
