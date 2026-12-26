import type { Grade } from '../data/balance.ts';

export const STAT_KEYS = ['power', 'accuracy', 'flexibility', 'stamina', 'technique', 'extraction', 'grip', 'focus', 'recovery', 'luck'] as const;
export type StatKey = (typeof STAT_KEYS)[number];
export type Stats = Record<StatKey, number>;

/** Equipment and temporary bonuses, already summed. All default to 0. */
export interface Mods { speed?: number; accuracy?: number; grip?: number; timing?: number; drag?: number; spin?: number; extraction?: number; fatigue?: number }

export interface AthleteState { stats: Stats; fatigue: number; morale: number; injury: number; mods: Mods }

export interface BoogerProps {
  mass: number;        // 1 = regulation
  diameter: number;    // 1 = regulation
  moisture: number;    // 0..1
  elasticity: number;  // 0..1
  stickiness: number;  // 0..1
  drag: number;        // 1 = regulation
  friction: number;    // 0..1
  integrity: number;   // 0..1
  spin: number;        // 1 = regulation
}

export type SurfaceId = 'tile' | 'grass' | 'track' | 'sand' | 'snow' | 'wood' | 'concrete' | 'water' | 'trampoline' | 'carpet' | 'metal' | 'glue' | 'ice';

export interface Conditions {
  windX: number; windZ: number;      // m/s, +z is downrange
  gust: number;                      // 0..1
  humidity: number;                  // 0..1
  temp: number;                      // Celsius
  gravity: number;                   // multiplier
  surface: SurfaceId;
  indoor?: boolean;
  launchScale?: number; boogerScale?: number; elasticityScale?: number; // sandbox only
}

export type Vec3 = [number, number, number];
export interface Mover { axis: Vec3; amp: number; period: number; phase?: number; spin?: number }
export type Collider =
  | { type: 'box'; pos: Vec3; size: Vec3; yaw?: number; tilt?: number; surface: SurfaceId; move?: Mover; look?: string }
  | { type: 'ball'; pos: Vec3; r: number; surface: SurfaceId; move?: Mover; look?: string }
  | { type: 'fan'; pos: Vec3; size: Vec3; push: Vec3; look?: string };

export type Goal =
  | { type: 'bin'; pos: Vec3; r: number; h: number; move?: Mover; pts?: number }
  | { type: 'disc'; pos: Vec3; r: number; rings: number; move?: Mover; pts?: number }
  | { type: 'hoop'; pos: Vec3; r: number; yaw?: number; move?: Mover; pts?: number }
  | { type: 'stick'; pos: Vec3; size: Vec3; yaw?: number; move?: Mover; pts?: number };

export interface Setup { colliders: Collider[]; goals: Goal[]; stopOnGoal?: boolean }

export interface FlickInput {
  yaw: number; pitch: number;  // degrees
  tension: number;             // 0..1.25
  release: number;             // signed error on the gauge, 0 is dead center, -1..1
  curl: number;                // -1..1 side spin
  seed: number;
  extraction: number;          // 0..1 specimen quality
  t0: number;                  // world clock at launch, for moving obstacles
}

export interface Launch {
  grade: Grade; window: number; err: number; mult: number;
  speed: number; yaw: number; pitch: number;
  vel: Vec3; spin: Vec3;
  slipped: boolean; shattered: boolean; slipChance: number;
}

export type SimEventType = 'bounce' | 'stick' | 'splat' | 'rest' | 'goal' | 'hoop' | 'wall' | 'shatter' | 'splash' | 'out';
export interface SimEvent { t: number; type: SimEventType; pos: Vec3; speed: number; surface: SurfaceId; index?: number }

export interface SimResult {
  track: Float32Array;     // x,y,z per fixed step
  steps: number;
  dt: number;
  events: SimEvent[];
  first: Vec3 | null;      // first legal ground contact
  firstT: number;
  official: number;        // meters to first impact
  total: number;           // meters to where it ended up
  apex: number;
  legal: boolean;          // inside the sector
  goals: { index: number; t: number; accuracy: number }[];
  end: 'stuck' | 'rest' | 'shattered' | 'goal' | 'out';
}
